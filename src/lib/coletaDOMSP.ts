// Diário Oficial da Cidade de São Paulo (diariooficial.prefeitura.sp.gov.br).
// Usa a busca de matérias do próprio site: um GET para pegar o cookie de sessão e um POST por página de
// 10 resultados (sem login nem captcha; o site não publica robots.txt). Verificado em 07/12/2026: ~1 s por
// página. Sem o identificador do robô (user-agent) o site responde 403.
//
// Como no DOE-SP, a maior parte do que cita "chamamento público" é parceria já decidida (despachos,
// extratos, inexigibilidades). Por isso o tipo de documento de cada resultado é olhado primeiro, só os
// avisos/editais/comunicados têm o texto completo lido, e o texto passa pelos mesmos filtros do DOE-SP
// (eSelecaoAberta, prazoDe) e pela régua do perfil (triarTexto).
//
// A página de resultados mistura codificações (modelo em UTF-8, dados em latin-1); a do documento é latin-1.
//
// Este arquivo não importa nada do Next, para também rodar direto no Node (testes e scripts).
import type { Oportunidade } from "../types/oportunidade";
import { eSelecaoAberta, objetoDe, prazoDe, textoDoHtml } from "./coletaDOESP.ts";
import { triarTexto } from "./coletaProsas.ts";
import { anotarRecusa } from "./recusas.ts";

export const FONTE_DOMSP = "Diário Oficial da Cidade de São Paulo";
const SITE = "https://diariooficial.prefeitura.sp.gov.br/";
const BUSCA = `${SITE}md_epubli_controlador.php?acao=materias_pesquisar`;
const AGENTE = "RadarEditais/1.0 (Instituto Anima; uso interno, 1x ao dia)";

/** Janela de publicação lida a cada coleta (o diário sai de terça a sábado; cobre feriado e um dia perdido). */
const DIAS = 5;
/** Páginas de 10 resultados por termo ("chamamento público" dá ~12 páginas em 5 dias). */
const MAX_PAGINAS = 15;
/** Requisições ao mesmo tempo (páginas de busca e textos completos). */
const PARALELO = 4;
/** A coleta inteira tem 60 s na Vercel: passado isso, o que faltou fica para o dia seguinte. */
const ORCAMENTO_MS = 40_000;

/** Busca por frase exata, um termo por vez (achados de 30/11 e 07/12/2026). */
export const TERMOS = [
  "chamamento público",
  "chamada pública",
  "edital de seleção",
  "seleção de projetos",
  "termo de fomento",
  "formação continuada",
  "Edital Temático",
  "Fundo Municipal dos Direitos da Criança",
  "FUMCAD",
  "Fundo Municipal do Idoso",
];

/** Como a Prefeitura de SP anuncia seleção aberta, além dos sinais do DOE-SP ("fará procedimento de chamamento público, objetivando a seleção de OSC"). */
const SINAL_ABERTO_SP =
  /far[áa] (realizar |o |procedimento de )?(chamamento|chamada) p[úu]blic|objetivando a sele[çc][ãa]o de (organiza|osc|entidade|projeto|propostas)|torna p[úu]blico o edital de chamamento/i;

// Tipo do documento (vem no resultado da busca): só estes têm o texto lido.
const DOC_CANDIDATO = /^(edital|aviso|comunicado|outras)\b/i;
const DOC_RUIDO = /licita|homologa|inexigib|extrato|convoca[çc][ãa]o para|licen[çc]as|exame m[ée]dico|per[íi]cia|faltas|acidente|capacidade laborativa/i;
// Tipo do processo SEI: compras e inexigibilidades não são seleção de OSC.
const PROCESSO_RUIDO = /inexigibilidade|concorr[êe]ncia|preg[ãa]o|licita|dispensa|registro de pre[çc]o/i;

type Achado = {
  id: string;
  link: string;
  publicado: string | null;
  orgao: string;
  unidade: string;
  processo: string;
  doc: string;
};

// ---------- Texto ----------

/** Página com modelo em UTF-8 e dados em latin-1: lê em latin-1 e conserta as sequências UTF-8. */
export function decodificarMisto(buf: ArrayBuffer) {
  return Buffer.from(buf)
    .toString("latin1")
    .replace(/[\xC2-\xF4][\x80-\xBF]+/g, (s) => {
      const t = Buffer.from(s, "latin1").toString("utf8");
      return t.includes("�") ? s : t;
    });
}

/** Formulário em latin-1, como o site espera. */
const codificar = (s: string) =>
  [...Buffer.from(s, "latin1")]
    .map((b) => (/[A-Za-z0-9_.~-]/.test(String.fromCharCode(b)) ? String.fromCharCode(b) : `%${b.toString(16).toUpperCase().padStart(2, "0")}`))
    .join("");

const limpa = (s: string) => textoDoHtml(s);
const dataBR = (d: Date) => d.toISOString().slice(0, 10).split("-").reverse().join("/");

/** Blocos de resultado da busca -> achados. */
export function lerResultados(html: string): { total: number; achados: Achado[] } {
  const total = Number(html.match(/de <span class="nroResultados">(\d+)/)?.[1] ?? 0);
  const achados: Achado[] = [];
  for (const b of html.split(/<div class="dadosDocumento">/).slice(1)) {
    const doc = b.match(/Documento: <\/span><a[^>]*href="([^"]*md_epubli_visualizar[^"]*)"[^>]*>(\d+)<\/a>\s*<span>\s*-\s*([^<]*)/);
    if (!doc) continue;
    const [, link, id, tipo] = doc;
    const tips = [...b.matchAll(/class="tooltiptext">([^<]*)/g)].map((m) => limpa(m[1]));
    const data = b.match(/Publicado em (\d\d)\/(\d\d)\/(\d{4})/);
    achados.push({
      id,
      link: link.replace(/^http:/, "https:"),
      publicado: data ? `${data[3]}-${data[2]}-${data[1]}` : null,
      orgao: tips[0] ?? "",
      unidade: tips[1] ?? "",
      processo: limpa(b.match(/class="nroSei">[^<]*<\/a>\s*-\s*([^<]*)/)?.[1] ?? ""),
      doc: limpa(tipo),
    });
  }
  return { total, achados };
}

/** Texto do documento sem o cabeçalho do portal ("ARQUIP | DOSP - ... Publicação: dd/mm/aaaa"). */
export function textoDoDocumento(html: string) {
  const t = textoDoHtml(html);
  const i = t.search(/Publica[çc][ãa]o: \d\d\/\d\d\/\d{4}/);
  return i >= 0 ? t.slice(i).replace(/^Publica[çc][ãa]o: \S+\s*/, "") : t;
}

/**
 * Cronograma no formato da Prefeitura, com a descrição depois das datas:
 * "Das 18/01/2027 (às 00h00) até 05/02/2027 (às 18h00) - Período para entrega dos projetos ...".
 * Vale o fim do primeiro período de entrega/inscrição (não o de adequações e recursos, que vem depois).
 */
const PERIODO = /(?:\b(?:de|das?|dos?)\s+(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s*\([^)]{0,20}\))?\s*(?:até|a)\s+|\baté\s+)(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s*\([^)]{0,20}\))?\s*[-–:]\s*([^;]{0,140})/gi;
const PERIODO_ENTREGA = /(entrega|envio|inscri[çc]|submiss[ãa]o|apresenta[çc][ãa]o|recebimento|cadastr)[^;]{0,40}(projeto|proposta|plano|inscri|document)|per[íi]odo de inscri|inscri[çc][õo]es/i;
const PERIODO_OUTRO = /adequa[çc]|recurso|manifesta[çc]|impugna|divulga[çc][ãa]o do edital|esclarecimento|resultado|an[áa]lise/i;
export function prazoDoCronograma(texto: string, publicado: string) {
  const fins: string[] = [];
  for (const m of texto.matchAll(PERIODO)) {
    if (!PERIODO_ENTREGA.test(m[7]) || PERIODO_OUTRO.test(m[7])) continue;
    const fim = `${m[6]}-${m[5].padStart(2, "0")}-${m[4].padStart(2, "0")}`;
    if (fim >= publicado) fins.push(fim);
  }
  return fins.sort()[0] ?? null;
}

// ---------- Site ----------

async function pegar(url: string, init: RequestInit = {}) {
  const r = await fetch(url, {
    ...init,
    cache: "no-store",
    headers: { "user-agent": AGENTE, ...(init.headers ?? {}) },
    signal: AbortSignal.timeout(15_000),
  });
  if (!r.ok) throw new Error(`DOM-SP respondeu ${r.status}`);
  return r;
}

async function sessao() {
  const r = await pegar(BUSCA);
  await r.arrayBuffer();
  return (r.headers.getSetCookie?.() ?? []).map((c) => c.split(";")[0]).join("; ");
}

async function pagina(cookie: string, termo: string, desde: string, ate: string, n: number) {
  const campos: Record<string, string> = {
    hdnTermoPesquisa: termo, hdnTipoPesquisa: "E", hdnVersaoDiario: "A", hdnOndePesquisa: "C",
    hdnTipoDataPesquisa: "P", hdnDataInicioPesquisa: desde, hdnDataFimPesquisa: ate,
    hdnTipoDocumentoPesquisa: "null", hdnInicio: String(n * 10), hdnVisualizacao: "L", hdnModoPesquisa: "AVANCADA",
  };
  const r = await pegar(BUSCA, {
    method: "POST",
    headers: { cookie, "content-type": "application/x-www-form-urlencoded" },
    body: Object.entries(campos).map(([k, v]) => `${k}=${codificar(v)}`).join("&"),
  });
  return lerResultados(decodificarMisto(await r.arrayBuffer()));
}

/** Roda as tarefas com no máximo `n` ao mesmo tempo, sem começar nenhuma depois do prazo. */
async function emLotes<T, R>(itens: T[], n: number, prazo: number, f: (x: T) => Promise<R>) {
  const saida: (R | undefined)[] = new Array(itens.length);
  let i = 0;
  await Promise.all(
    Array.from({ length: n }, async () => {
      while (i < itens.length && Date.now() < prazo) {
        const k = i++;
        saida[k] = await f(itens[k]).catch(() => undefined); // uma página que não abre não derruba a fonte
      }
    }),
  );
  return saida;
}

// ---------- Conversão para o formato do radar ----------

export function candidato(h: Achado) {
  return DOC_CANDIDATO.test(h.doc) && !DOC_RUIDO.test(h.doc) && !PROCESSO_RUIDO.test(h.processo);
}

export function paraOportunidade(h: Achado, texto: string, agora: string): Oportunidade | null {
  if (!texto || !eSelecaoAberta(texto, SINAL_ABERTO_SP)) return null;

  const orgao = [h.orgao, h.unidade && !h.unidade.startsWith(h.orgao) ? h.unidade : ""].filter(Boolean).join(" — ");
  // O número do edital, quando o começo do texto traz ("Edital de Chamamento Público nº 001/CMDCA-SP/2026").
  const numero = texto
    .slice(0, 600)
    .match(/(edital|chamamento p[úu]blico|chamada p[úu]blica)[^.;:]{0,60}?n[º°o.]\s*[\w./-]+/i)?.[0]
    .replace(/\s+/g, " ");
  const objeto = objetoDe(texto);
  const cabeca = numero ?? h.doc;
  const titulo = objeto
    ? `${cabeca}: ${objeto.slice(0, 110)}${objeto.length > 110 ? "…" : ""}`
    : `${cabeca} — ${h.orgao}`;
  const t = triarTexto(`${cabeca}: ${objeto ?? ""}`, `${orgao} ${texto.slice(0, 800)}`);
  if (!t) {
    anotarRecusa(FONTE_DOMSP, titulo, `${cabeca}: ${objeto ?? ""}`, h.link);
    return null;
  }

  const hoje = agora.slice(0, 10);
  const prazo = h.publicado ? (prazoDoCronograma(texto, h.publicado) ?? prazoDe(texto, h.publicado)) : null;
  if (prazo && prazo < hoje) return null;

  return {
    id: `domsp-${h.id}`,
    titulo,
    financiador: orgao || "Prefeitura de São Paulo",
    fonte: FONTE_DOMSP,
    link: h.link,
    tema: t.tema,
    local: "São Paulo/SP",
    tipo: /chamad/i.test(texto.slice(0, 400)) ? "Chamada pública" : "Chamamento público",
    prazo,
    inscricoesContinuas: false,
    publicado: h.publicado,
    coletadoEm: agora,
    valorPorProjeto: null,
    valorTotal: null,
    objetivo: (objeto ?? texto).slice(0, 600),
    quemPode: "Organizações da sociedade civil, conforme o edital.",
    contrapartida: "",
    pontosAtencao: [
      "O Diário Oficial traz o edital ou o aviso; anexos e formulários costumam ficar no site da secretaria ou no processo SEI.",
      prazo ? "" : "Prazo de inscrição não identificado no texto: conferir no edital.",
    ].filter(Boolean),
    proximoPasso: "Abrir a publicação no Diário Oficial da Cidade, conferir prazo, valor e documentos e achar os anexos no site da secretaria.",
    fonteResumo: `Diário Oficial da Cidade de SP, ${h.publicado ? h.publicado.split("-").reverse().join("/") : "s/d"} (${orgao}; ${h.doc}; documento ${h.id}): ${h.link}`,
    motivoTriagem: t.motivo,
    nota: t.nota,
    excecaoPorte: null,
  };
}

export async function coletarDOMSP(conhecidos: Set<string>, agora: string, dias = DIAS) {
  const inicio = Date.now();
  const prazo = inicio + ORCAMENTO_MS;
  const ate = dataBR(new Date(agora));
  const desde = dataBR(new Date(Date.parse(agora) - dias * 86_400_000));
  const cookie = await sessao();

  // 1. Primeira página de cada termo (dá o total), depois as demais, todas com o mesmo cookie.
  const primeiras = await emLotes(TERMOS, PARALELO, prazo, (termo) => pagina(cookie, termo, desde, ate, 0));
  if (primeiras.every((p) => !p)) throw new Error("DOM-SP: nenhuma busca respondeu.");
  const resto = TERMOS.flatMap((termo, k) => {
    const paginas = Math.min(Math.ceil((primeiras[k]?.total ?? 0) / 10), MAX_PAGINAS);
    return Array.from({ length: Math.max(0, paginas - 1) }, (_, i) => ({ termo, n: i + 1 }));
  });
  const demais = await emLotes(resto, PARALELO, prazo, ({ termo, n }) => pagina(cookie, termo, desde, ate, n));

  // 2. Junta por número do documento (o mesmo documento aparece em vários termos e com links diferentes).
  const porId = new Map<string, Achado>();
  for (const p of [...primeiras, ...demais]) for (const h of p?.achados ?? []) if (!porId.has(h.id)) porId.set(h.id, h);
  const lidos = porId.size;
  const fila = [...porId.values()]
    .filter((h) => !conhecidos.has(`domsp-${h.id}`) && candidato(h))
    .sort((a, b) => (b.publicado ?? "").localeCompare(a.publicado ?? ""));

  // 3. Lê o texto completo dos candidatos (os mais recentes primeiro, se o tempo apertar).
  const textos = await emLotes(fila, PARALELO, prazo, async (h) =>
    textoDoDocumento(Buffer.from(await (await pegar(h.link)).arrayBuffer()).toString("latin1")),
  );

  const candidatas: Oportunidade[] = [];
  fila.forEach((h, k) => {
    const o = textos[k] && paraOportunidade(h, textos[k]!, agora);
    if (o) candidatas.push(o);
  });
  return { lidos, candidatas, textosLidos: textos.filter(Boolean).length, candidatos: fila.length, ms: Date.now() - inicio };
}
