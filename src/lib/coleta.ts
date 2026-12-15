// Coleta diária: busca em todas as fontes, tria e grava só o que é novo.
// Cada fonte roda separada: se uma falhar, as outras seguem e a falha aparece no topo do app.
import {
  gravarColeta,
  gravarRecusas,
  lerAcompanhamento,
  lerOportunidades,
  lerPares,
  lerUltimaColeta,
  registrarFalhaColeta,
  type ContagemFonte,
  type InfoColeta,
} from "@/lib/armazenamento";
import { coletarBH, FONTE_BH } from "@/lib/coletaBH";
import { coletarDOESP, FONTE_DOESP } from "@/lib/coletaDOESP";
import { coletarDOMSP, FONTE_DOMSP } from "@/lib/coletaDOMSP";
import { coletarDOU, FONTE_DOU } from "@/lib/coletaDOU";
import { coletarPortal, PORTAIS } from "@/lib/coletaNoticias";
import { excluido, listarAbertosProsas, paraOportunidade, triar, triarTexto } from "@/lib/coletaProsas";
import { coletarTransferegov, FONTE_TRANSFEREGOV } from "@/lib/coletaTransferegov";
import { anotarRecusa, recolherRecusas } from "@/lib/recusas";
import { duplicadas, lidoNaFonte, saiDoRadar, statusDe } from "@/lib/radar";
import { comLugar, foraDoTerritorio } from "@/lib/territorio";
import type { Oportunidade } from "@/types/oportunidade";

export type ResultadoColeta = InfoColeta & { titulosNovos: string[]; prazosAtualizados: number };

type Prazos = Record<string, Pick<Oportunidade, "prazo" | "inscricoesContinuas">>;
type Colhido = { fonte: string; vistos: number; candidatas: Oportunidade[]; prazos: Prazos };

async function doProsas(porId: Map<string, Oportunidade>, em: string): Promise<Colhido> {
  const clientId = process.env.PROSAS_CLIENT_ID;
  if (!clientId) throw new Error("PROSAS_CLIENT_ID não configurado.");
  const abertos = await listarAbertosProsas(clientId);
  const candidatas: Oportunidade[] = [];
  const prazos: Prazos = {};
  for (const e of abertos) {
    const id = `prosas-${e.id}`;
    const existente = porId.get(id);
    if (existente) {
      // Prorrogações: o prazo do Prosas vale mais que o guardado.
      if (e.prazo && e.prazo !== existente.prazo && !existente.prazoConfirmado) prazos[id] = { prazo: e.prazo, inscricoesContinuas: false };
      continue;
    }
    // O Prosas às vezes ainda lista edital com prazo vencido: entraria e sairia no dia seguinte.
    if (e.prazo && e.prazo < em.slice(0, 10)) continue;
    const t = triar(e);
    if (t) candidatas.push(paraOportunidade(e, t, em));
    else anotarRecusa("Prosas", e.titulo, e.titulo, `https://produtos.prosas.com.br/editais/edital?edital_id=${e.id}`);
  }
  return { fonte: "Prosas", vistos: abertos.length, candidatas, prazos };
}

async function doTransferegov(porId: Map<string, Oportunidade>, em: string): Promise<Colhido> {
  const r = await coletarTransferegov(new Set(porId.keys()), em);
  return { fonte: FONTE_TRANSFEREGOV, vistos: r.lidos, candidatas: r.candidatas, prazos: {} };
}

async function doBH(porId: Map<string, Oportunidade>, em: string): Promise<Colhido> {
  const r = await coletarBH(new Set(porId.keys()), em);
  return { fonte: FONTE_BH, vistos: r.lidos, candidatas: r.candidatas, prazos: {} };
}

async function doDOU(porId: Map<string, Oportunidade>, em: string): Promise<Colhido> {
  const r = await coletarDOU(new Set(porId.keys()), em);
  return { fonte: FONTE_DOU, vistos: r.lidos, candidatas: r.candidatas, prazos: {} };
}

async function doDOESP(porId: Map<string, Oportunidade>, em: string): Promise<Colhido> {
  const r = await coletarDOESP(new Set(porId.keys()), em);
  return { fonte: FONTE_DOESP, vistos: r.lidos, candidatas: r.candidatas, prazos: {} };
}

async function doDOMSP(porId: Map<string, Oportunidade>, em: string): Promise<Colhido> {
  const r = await coletarDOMSP(new Set(porId.keys()), em);
  return { fonte: FONTE_DOMSP, vistos: r.lidos, candidatas: r.candidatas, prazos: {} };
}

type Fonte = { nome: string; rodar: (porId: Map<string, Oportunidade>, em: string) => Promise<Colhido> };

/**
 * Todas as fontes, verificadas em 11/11/2026 e 16/11/2026 (acesso público e permitido); o DOU, em 30/11/2026;
 * o DOE-SP, em 02/12/2026; o Diário Oficial da Cidade de SP, em 07/12/2026.
 */
const FONTES: Fonte[] = [
  { nome: "Prosas", rodar: doProsas },
  { nome: FONTE_TRANSFEREGOV, rodar: doTransferegov },
  { nome: FONTE_BH, rodar: doBH },
  { nome: FONTE_DOU, rodar: doDOU },
  { nome: FONTE_DOESP, rodar: doDOESP },
  { nome: FONTE_DOMSP, rodar: doDOMSP },
  ...PORTAIS.map((p) => ({
    nome: p.nome,
    rodar: async (porId: Map<string, Oportunidade>, em: string): Promise<Colhido> => {
      const r = await coletarPortal(p, new Set(porId.keys()), em);
      return { fonte: p.nome, vistos: r.lidos, candidatas: r.candidatas, prazos: {} };
    },
  })),
];

/**
 * Tempo-limite de cada fonte. A rota tem 60 s (maxDuration): uma fonte lenta não pode segurar as outras.
 * Em 14/12/2026 o Portal de BH levou 306 s e o Transferegov 160 s, e a coleta inteira caía sem gravar nada.
 * A fonte que estoura conta como falha (aparece em "semLeitura") e as demais entram normalmente.
 */
const LIMITE_POR_FONTE_MS = 40_000;

function comLimite<T>(p: Promise<T>, ms: number, nome: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const estouro = new Promise<never>((_, rejeitar) => {
    timer = setTimeout(() => rejeitar(new Error(`${nome}: sem resposta em ${ms / 1000} s`)), ms);
  });
  return Promise.race([p, estouro]).finally(() => clearTimeout(timer));
}

export async function executarColeta({ simular = false } = {}): Promise<ResultadoColeta> {
  const em = new Date().toISOString();
  try {
    const [atuais, acompanhamento, anterior, pares] = await Promise.all([
      lerOportunidades(),
      lerAcompanhamento(),
      lerUltimaColeta().catch(() => null),
      lerPares().catch(() => ({})),
    ]);
    const porId = new Map(atuais.map((o) => [o.id, o]));

    recolherRecusas(); // descarta sobra de uma coleta anterior que caiu no meio
    const resultados = await Promise.allSettled(FONTES.map((f) => comLimite(f.rodar(porId, em), LIMITE_POR_FONTE_MS, f.nome)));
    const colhidos = resultados.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
    const falhas = resultados.flatMap((r, i) =>
      r.status === "rejected"
        ? [`${FONTES[i].nome}: ${r.reason instanceof Error ? r.reason.message : String(r.reason)}`]
        : [],
    );
    if (!colhidos.length) throw new Error(falhas.join(" · "));

    const prazos: Prazos = Object.assign({}, ...colhidos.map((c) => c.prazos));
    // Só os estados onde o Instituto atua (ESTADOS_ATUACAO), nacionais e os de local não identificado.
    // Trava geral: o mesmo id duas vezes na mesma coleta (página repetida de uma API) entra uma vez só.
    const idsDaColeta = new Set<string>();
    const novas = colhidos
      .flatMap((c) => c.candidatas)
      .filter((o) => !idsDaColeta.has(o.id) && !!idsDaColeta.add(o.id))
      .filter((o) => !foraDoTerritorio(o))
      .map((o) => ({ ...o, local: comLugar(o).local })); // preenche o Local quando a fonte não traz

    // A régua do perfil (src/lib/perfil.ts) vale também para o que já está no radar e ninguém mexeu:
    // título fora do perfil sai; os do Prosas são triados de novo e ganham o tema novo.
    const ajustes: Record<string, Partial<Oportunidade>> = {};
    const foraDoPerfil = new Set<string>();
    for (const o of atuais) {
      if (statusDe(acompanhamento, o.id) !== "Nova") continue;
      if (lidoNaFonte(o)) continue; // já analisado na fonte original: a análise vale mais que o título
      if (excluido(o.titulo)) {
        foraDoPerfil.add(o.id);
      } else if (o.id.startsWith("prosas-")) {
        const t = triarTexto(o.titulo, o.financiador);
        if (!t) foraDoPerfil.add(o.id);
        else if (t.tema !== o.tema) ajustes[o.id] = { tema: t.tema, nota: t.nota, motivoTriagem: t.motivo };
      }
    }
    for (const [id, p] of Object.entries(prazos)) ajustes[id] = { ...ajustes[id], ...p };

    // Encerrados saem (prorrogados já ganharam prazo novo acima e ficam), e também os de fora do
    // território ou do perfil que ninguém da equipe mexeu.
    const remover = new Set(
      atuais
        .filter((o) => {
          const st = statusDe(acompanhamento, o.id);
          return (!prazos[o.id] && saiDoRadar(o, st)) || (st === "Nova" && foraDoTerritorio(o)) || foraDoPerfil.has(o.id);
        })
        .map((o) => o.id),
    );

    // O mesmo edital por duas fontes: fica uma cópia só (número do edital, link, título e decisões da equipe).
    const ficam = atuais.filter((o) => !remover.has(o.id)).map((o) => (ajustes[o.id] ? { ...o, ...ajustes[o.id] } : o));
    const copias = duplicadas([...ficam, ...novas], acompanhamento, pares);
    for (const id of copias) if (porId.has(id)) remover.add(id);
    const entram = novas.filter((o) => !copias.has(o.id));

    // Contagem por fonte, para notar quando uma fonte para de trazer editais (ex.: atraso do INLABS).
    const idsAprovados = new Set(novas.map((o) => o.id));
    const idsEntram = new Set(entram.map((o) => o.id));
    const contar = (ids: Set<string>, c: Colhido) => c.candidatas.filter((o) => ids.has(o.id)).length;
    const semLeituraAntes = new Map((anterior?.porFonte ?? []).map((f) => [f.fonte, f.semLeitura]));
    const porFonte: ContagemFonte[] = FONTES.map((f, i) => {
      const r = resultados[i];
      const c = r.status === "fulfilled" ? r.value : null;
      const lidos = c?.vistos ?? 0;
      return {
        fonte: f.nome,
        lidos,
        aprovados: c ? contar(idsAprovados, c) : 0,
        novos: c ? contar(idsEntram, c) : 0,
        ...(c ? {} : { falhou: true }),
        semLeitura: c && lidos > 0 ? 0 : (semLeituraAntes.get(f.nome) ?? 0) + 1,
      };
    });

    const info: InfoColeta = {
      em,
      abertos: colhidos.reduce((s, c) => s + c.vistos, 0),
      aprovados: novas.length,
      novos: entram.length,
      removidos: remover.size,
      ...(falhas.length ? { falhas } : {}),
      porFonte,
    };
    // Recusados pela régua do perfil (camada "Ficou de fora" do Mapa de temas). Uma fonte que estourou o
    // tempo-limite pode ter anotado parte: vale assim mesmo, são só títulos.
    const recusas = recolherRecusas();
    if (!simular) {
      await gravarColeta(entram, ajustes, info, remover);
      await gravarRecusas(recusas, em).catch(() => undefined); // não derruba a coleta
    }
    return { ...info, titulosNovos: entram.map((o) => o.titulo), prazosAtualizados: Object.keys(prazos).length };
  } catch (e) {
    const info: InfoColeta = {
      em, abertos: 0, aprovados: 0, novos: 0, erro: e instanceof Error ? e.message : String(e),
    };
    if (!simular) await registrarFalhaColeta(info).catch(() => undefined);
    return { ...info, titulosNovos: [], prazosAtualizados: 0 };
  }
}
