// Persistência do radar. Só pode ser importado por páginas de servidor e rotas /api.
//
// - Com as chaves do Upstash no ambiente (Vercel): grava no Redis pela API REST (fetch, sem pacote extra).
// - Sem as chaves (máquina local): lê e grava os arquivos data/*.json, como antes.
//
// Chaves no Redis (preenchidas pela primeira vez com scripts/migrar-upstash.mjs):
//   radar:oportunidades   string  JSON com a lista de oportunidades
//   radar:acompanhamento  hash    id da oportunidade -> JSON do acompanhamento
//   radar:descartes       lista   JSON de cada descarte, em ordem de registro
//   radar:coleta          string  JSON com o resultado da última coleta automática
//   radar:historico       hash    id -> JSON resumido de todo edital que passou pelo radar (desde 16/11/2026)
//   radar:pares           hash    chavePar(a, b) -> JSON da decisão da equipe: mesmo edital ou diferentes (desde 07/12/2026)
//   radar:recusas         string  JSON com os editais que a régua do perfil recusou nos últimos 30 dias (desde 15/12/2026)
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { lidoNaFonte } from "@/lib/radar";
import { DIAS_RECUSAS, type Recusa, type RecusaGuardada } from "@/lib/recusas";
import type {
  Acompanhamento,
  Descarte,
  MapaAcompanhamento,
  MapaPares,
  Oportunidade,
  ParEdital,
  Resumo,
} from "@/types/oportunidade";

const PASTA = join(process.cwd(), "data");

const CHAVES = {
  oportunidades: "radar:oportunidades",
  acompanhamento: "radar:acompanhamento",
  descartes: "radar:descartes",
  coleta: "radar:coleta",
  historico: "radar:historico",
  pares: "radar:pares",
  recusas: "radar:recusas",
} as const;

/** Só o que o dashboard usa (o histórico cresce sempre: guardar pouco). */
export function resumir(o: Oportunidade): Resumo {
  const { id, titulo, financiador, fonte, link, tema, local, tipo, prazo, publicado, coletadoEm, valorPorProjeto, valorTotal, nota } = o;
  return { id, titulo, financiador, fonte, link, tema, local, tipo, prazo, publicado, coletadoEm, valorPorProjeto, valorTotal, nota };
}

// A integração da Vercel cria KV_REST_API_*; o painel do Upstash mostra UPSTASH_REDIS_REST_*.
const REDIS_URL = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
const REDIS_TOKEN = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
const usandoRedis = Boolean(REDIS_URL && REDIS_TOKEN);

/** Envia comandos ao Upstash numa única requisição e devolve o resultado de cada um. */
async function redis(...comandos: (string | number)[][]): Promise<unknown[]> {
  const r = await fetch(`${REDIS_URL}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${REDIS_TOKEN}` },
    body: JSON.stringify(comandos),
    cache: "no-store",
  });
  if (!r.ok) throw new Error(`Upstash respondeu ${r.status}`);
  const respostas = (await r.json()) as { result?: unknown; error?: string }[];
  const falha = respostas.find((x) => x.error);
  if (falha) throw new Error(`Upstash: ${falha.error}`);
  return respostas.map((x) => x.result);
}

/** HGETALL chega como [campo, valor, campo, valor, ...]. */
function mapaDoHash(plano: unknown): MapaAcompanhamento {
  const lista = Array.isArray(plano) ? (plano as string[]) : [];
  const mapa: MapaAcompanhamento = {};
  for (let i = 0; i + 1 < lista.length; i += 2) mapa[lista[i]] = JSON.parse(lista[i + 1]) as Acompanhamento;
  return mapa;
}

// ---------- Arquivos locais ----------

async function lerJson<T>(arquivo: string, padrao: T): Promise<T> {
  try {
    return JSON.parse(await readFile(join(PASTA, arquivo), "utf8")) as T;
  } catch {
    return padrao;
  }
}

async function gravarJson(arquivo: string, dados: unknown) {
  await writeFile(join(PASTA, arquivo), JSON.stringify(dados, null, 2) + "\n", "utf8");
}

// Gravações locais em fila para dois PATCH simultâneos não se atropelarem.
let fila: Promise<unknown> = Promise.resolve();
function emFila<T>(tarefa: () => Promise<T>): Promise<T> {
  const p = fila.then(tarefa, tarefa);
  fila = p.catch(() => undefined);
  return p;
}

// ---------- Leitura ----------

// oportunidades: hoje é uma cópia do banco do artifact (28/10–03/11/2026); depois virá da coleta.
export async function lerOportunidades(): Promise<Oportunidade[]> {
  if (usandoRedis) {
    const [json] = await redis(["GET", CHAVES.oportunidades]);
    if (typeof json === "string") return JSON.parse(json) as Oportunidade[];
    // Redis ainda sem a lista: usa a do repositório até a migração rodar.
  }
  return lerJson<Oportunidade[]>("oportunidades.json", []);
}

export async function lerAcompanhamento(): Promise<MapaAcompanhamento> {
  if (!usandoRedis) return lerJson<MapaAcompanhamento>("acompanhamento.json", {});
  const [plano] = await redis(["HGETALL", CHAVES.acompanhamento]);
  return mapaDoHash(plano);
}

export async function lerDescartes(): Promise<Descarte[]> {
  if (!usandoRedis) return lerJson<Descarte[]>("descartes.json", []);
  const [lista] = await redis(["LRANGE", CHAVES.descartes, 0, -1]);
  return (Array.isArray(lista) ? (lista as string[]) : []).map((x) => JSON.parse(x) as Descarte);
}

/** Decisões da equipe sobre pares de editais (mesmo edital ou diferentes). */
export async function lerPares(): Promise<MapaPares> {
  if (!usandoRedis) return lerJson<MapaPares>("pares.json", {});
  const [plano] = await redis(["HGETALL", CHAVES.pares]);
  const lista = Array.isArray(plano) ? (plano as string[]) : [];
  const mapa: MapaPares = {};
  for (let i = 0; i + 1 < lista.length; i += 2) mapa[lista[i]] = JSON.parse(lista[i + 1]) as ParEdital;
  return mapa;
}

export async function gravarPar(chave: string, par: ParEdital): Promise<void> {
  if (usandoRedis) {
    await redis(["HSET", CHAVES.pares, chave, JSON.stringify(par)]);
    return;
  }
  await emFila(async () => gravarJson("pares.json", { ...(await lerJson<MapaPares>("pares.json", {})), [chave]: par }));
}

export async function removerPar(chave: string): Promise<void> {
  if (usandoRedis) {
    await redis(["HDEL", CHAVES.pares, chave]);
    return;
  }
  await emFila(async () => {
    const mapa = await lerJson<MapaPares>("pares.json", {});
    delete mapa[chave];
    await gravarJson("pares.json", mapa);
  });
}

// ---------- Gravação ----------

/** Grava só as linhas enviadas, para uma aba aberta não sobrescrever o trabalho de outra. Devolve o mapa completo. */
export async function mesclarAcompanhamento(alteracoes: MapaAcompanhamento): Promise<MapaAcompanhamento> {
  if (usandoRedis) {
    const pares = Object.entries(alteracoes).flatMap(([id, a]) => [id, JSON.stringify(a)]);
    const [, plano] = await redis(["HSET", CHAVES.acompanhamento, ...pares], ["HGETALL", CHAVES.acompanhamento]);
    return mapaDoHash(plano);
  }
  return emFila(async () => {
    const novo = { ...(await lerJson<MapaAcompanhamento>("acompanhamento.json", {})), ...alteracoes };
    await gravarJson("acompanhamento.json", novo);
    return novo;
  });
}

/** Resultado da última coleta automática, para mostrar no app. */
export type InfoColeta = {
  em: string;
  abertos: number;
  aprovados: number;
  novos: number;
  removidos?: number;
  /** Fontes que falharam numa busca que, no geral, deu certo. */
  falhas?: string[];
  /** Contagem de cada fonte nesta coleta (desde 07/12/2026). */
  porFonte?: ContagemFonte[];
  erro?: string;
};

export type ContagemFonte = {
  fonte: string;
  /** Editais abertos lidos na fonte. */
  lidos: number;
  /** Passaram na triagem do perfil e do território. */
  aprovados: number;
  /** Entraram no radar (sem as cópias de outra fonte). */
  novos: number;
  falhou?: boolean;
  /** Coletas seguidas, contando esta, em que a fonte falhou ou não leu nada (0 = leu algo). */
  semLeitura: number;
};

/**
 * Acrescenta oportunidades novas, atualiza prazos e tira as encerradas.
 * Só a coleta grava a lista (uma vez por dia), então ler-alterar-gravar é suficiente.
 */
export async function gravarColeta(
  novas: Oportunidade[],
  ajustes: Record<string, Partial<Oportunidade>>, // prazo prorrogado, tema refeito pela triagem
  info: InfoColeta,
  remover: Set<string> = new Set(),
): Promise<void> {
  const atuais = await lerOportunidades();
  const jaTem = new Set(atuais.map((o) => o.id)); // evita duplicar se duas buscas rodarem juntas
  // Os ajustes foram calculados sobre uma leitura anterior. Se nesse meio-tempo o edital foi analisado na fonte
  // original, a análise vale mais que a triagem pelo título: só o prazo pode mudar (aconteceu em 16/11/2026).
  const aplicar = (o: Oportunidade) => {
    const a = ajustes[o.id];
    if (!a) return o;
    if (!lidoNaFonte(o)) return { ...o, ...a };
    const p: Partial<Oportunidade> = {};
    if (a.prazo !== undefined && !o.prazoConfirmado) p.prazo = a.prazo;
    if (a.inscricoesContinuas !== undefined) p.inscricoesContinuas = a.inscricoesContinuas;
    return { ...o, ...p };
  };
  const lista = [
    ...atuais.filter((o) => !remover.has(o.id)).map(aplicar),
    ...novas.filter((o) => !jaTem.has(o.id)),
  ];
  // Histórico: tudo que estava e o que entrou (inclusive o que sai agora). O dashboard filtra
  // depois território e cópias, como no radar.
  const historico = [...atuais, ...novas].map(resumir);
  if (usandoRedis) {
    await redis(
      ["SET", CHAVES.oportunidades, JSON.stringify(lista)],
      ["SET", CHAVES.coleta, JSON.stringify(info)],
      ...(historico.length ? [["HSET", CHAVES.historico, ...historico.flatMap((r) => [r.id, JSON.stringify(r)])]] : []),
    );
    return;
  }
  await gravarJson("oportunidades.json", lista);
  await gravarJson("coleta.json", info);
  const antigo = await lerJson<Record<string, Resumo>>("historico.json", {});
  await gravarJson("historico.json", { ...antigo, ...Object.fromEntries(historico.map((r) => [r.id, r])) });
}

/** Todo edital que já passou pelo radar (inclui encerrados e removidos). */
export async function lerHistorico(): Promise<Resumo[]> {
  if (!usandoRedis) return Object.values(await lerJson<Record<string, Resumo>>("historico.json", {}));
  const [plano] = await redis(["HGETALL", CHAVES.historico]);
  const lista = Array.isArray(plano) ? (plano as string[]) : [];
  const saida: Resumo[] = [];
  for (let i = 1; i < lista.length; i += 2) saida.push(JSON.parse(lista[i]) as Resumo);
  return saida;
}

/** Editais recusados pela régua do perfil, para a camada "Ficou de fora" do Mapa de temas. */
export async function lerRecusas(): Promise<RecusaGuardada[]> {
  if (!usandoRedis) return lerJson<RecusaGuardada[]>("recusas.json", []);
  const [json] = await redis(["GET", CHAVES.recusas]);
  return typeof json === "string" ? (JSON.parse(json) as RecusaGuardada[]) : [];
}

/**
 * Junta as recusas desta coleta às guardadas: a mesma (fonte + título) atualiza a última vez em que foi vista;
 * some quem não aparece há mais de DIAS_RECUSAS dias. Só a coleta grava (uma vez por dia).
 */
export async function gravarRecusas(novas: Recusa[], em: string): Promise<void> {
  const chave = (r: Recusa) => `${r.fonte}|${r.titulo.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()}`;
  const limite = new Date(Date.parse(em) - DIAS_RECUSAS * 86_400_000).toISOString();
  const mapa = new Map((await lerRecusas()).filter((r) => r.ultimaVez >= limite).map((r) => [chave(r), r]));
  for (const r of novas) {
    const antes = mapa.get(chave(r));
    mapa.set(chave(r), { ...r, primeiraVez: antes?.primeiraVez ?? em, ultimaVez: em });
  }
  // Trava de tamanho: as vistas mais recentemente ficam.
  const lista = [...mapa.values()].sort((a, b) => b.ultimaVez.localeCompare(a.ultimaVez)).slice(0, 4000);
  if (usandoRedis) {
    await redis(["SET", CHAVES.recusas, JSON.stringify(lista)]);
    return;
  }
  await gravarJson("recusas.json", lista);
}

export async function registrarFalhaColeta(info: InfoColeta): Promise<void> {
  if (usandoRedis) await redis(["SET", CHAVES.coleta, JSON.stringify(info)]);
  else await gravarJson("coleta.json", info);
}

export async function lerUltimaColeta(): Promise<InfoColeta | null> {
  if (!usandoRedis) return lerJson<InfoColeta | null>("coleta.json", null);
  const [json] = await redis(["GET", CHAVES.coleta]);
  return typeof json === "string" ? (JSON.parse(json) as InfoColeta) : null;
}

/** Tira do histórico o descarte mais recente da oportunidade (descarte desfeito). */
export async function removerDescarte(oportunidadeId: string): Promise<void> {
  if (usandoRedis) {
    const [lista] = await redis(["LRANGE", CHAVES.descartes, 0, -1]);
    const brutos = Array.isArray(lista) ? (lista as string[]) : [];
    const alvo = brutos.findLast((x) => (JSON.parse(x) as Descarte).oportunidadeId === oportunidadeId);
    if (alvo) await redis(["LREM", CHAVES.descartes, -1, alvo]);
    return;
  }
  await emFila(async () => {
    const lista = await lerJson<Descarte[]>("descartes.json", []);
    const i = lista.findLastIndex((d) => d.oportunidadeId === oportunidadeId);
    if (i < 0) return;
    lista.splice(i, 1);
    await gravarJson("descartes.json", lista);
  });
}

export async function registrarDescarte(d: Descarte): Promise<void> {
  if (usandoRedis) {
    await redis(["RPUSH", CHAVES.descartes, JSON.stringify(d)]);
    return;
  }
  await emFila(async () => {
    const lista = await lerJson<Descarte[]>("descartes.json", []);
    lista.push(d);
    await gravarJson("descartes.json", lista);
  });
}
