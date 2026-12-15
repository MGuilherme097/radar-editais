// Diário Oficial do Estado de São Paulo (doe.sp.gov.br): cadernos Executivo e Municípios.
// Usa a API pública que a própria busca avançada do site consulta (sem login nem token; o site não tem
// robots.txt). Verificado em 02/12/2026: ~0,5 s por busca e ~0,05 s por texto completo.
//
// O DOE-SP publica muito mais avisos sobre parcerias já decididas (extratos, aditamentos, dispensas,
// projetos financiados pelo FEDCA) do que editais abertos, e os títulos costumam ser genéricos
// ("EDITAL, DE 10 DE NOVEMBRO DE 2026"). Por isso o texto completo de cada candidato é lido e só fica o
// que tem sinal de inscrição aberta para OSC/projetos. Depois vale a régua do perfil (triarTexto) e,
// na coleta, a dos territórios.
//
// Filtros adaptados do teste feito em 02/12/2026 numa cópia antiga do radar (18 chamamentos abertos em
// 30 dias, nenhum extrato), com dois ajustes: resoluções e deliberações também são lidas (a Educação
// aprova editais assim) e prazo anterior à publicação é ignorado (era data antiga citada no texto).
//
// Este arquivo não importa nada do Next, para também rodar direto no Node (testes e scripts).
import type { Oportunidade } from "../types/oportunidade";
import { prazoDoTexto } from "./coletaNoticias.ts";
import { triarTexto } from "./coletaProsas.ts";
import { anotarRecusa } from "./recusas.ts";

export const FONTE_DOESP = "Diário Oficial do Estado de São Paulo";
const API = "https://do-api-web-search.doe.sp.gov.br/v2";
const SITE = "https://www.doe.sp.gov.br";
const AGENTE = "RadarEditais/1.0 (Instituto Anima; uso interno, 1x ao dia)";

/** Janela de publicação lida a cada coleta (cobre fim de semana, feriado e um dia de coleta perdido). */
const DIAS = 5;
/** Páginas de 100 resultados por termo (numa janela de 5 dias, os termos mais comuns dão ~1 página). */
const MAX_PAGINAS = 3;
/** Textos completos baixados ao mesmo tempo. */
const PARALELO = 6;
/** A coleta inteira tem 60 s na Vercel: passado isso, o que faltou fica para o dia seguinte. */
const ORCAMENTO_MS = 40_000;

/** Uma consulta por termo: dois termos na mesma consulta viram "ou" e um termo com espaços é buscado como frase. */
export const TERMOS = [
  "chamamento público",
  "chamada pública",
  "edital de seleção",
  "seleção de projetos",
  "organizações da sociedade civil",
  "termo de fomento",
  "formação continuada",
  "Fundo Estadual dos Direitos da Criança",
  "CONDECA",
  "Fundo Estadual da Pessoa Idosa",
  "Conselho Estadual do Idoso",
  "Fundo Municipal dos Direitos da Criança",
  "Fundo Municipal do Idoso",
];

// Cadernos que não interessam: balanços de empresas, Junta Comercial e pauta da Assembleia.
const CADERNO_IGNORADO = /^(Empresarial|Jucesp|Atos Legislativos|Legislativo)\b/i;
// Só baixa o texto de publicações cujo título parece edital/aviso (despachos, portarias, ordens do dia ficam de fora).
const TITULO_CANDIDATO =
  /edital|chamamento|chamada|sele[çc][ãa]o|aviso|comunicado|inscri[çc]|programa|pr[êe]mio|resolu[çc][ãa]o|delibera[çc][ãa]o/i;
// Descarta já pelo título, sem baixar o texto.
const TITULO_RUIDO =
  /concurso|livre[- ]doc[êe]ncia|processo seletivo|nomea[çc]|exonera|homologa|resultado|\bata\b|extrato|aditamento|termo aditivo|apostila|dispensa|inexigibilidade|convoca[çc][ãa]o para (posse|assinatura)|projeto selecionado|requisi[çc][õo]es|credenciamento|licita[çc][ãa]o|preg[ãa]o/i;
// Começo do texto (~700 caracteres) que indica parceria já decidida ou algo que não é financiamento.
const ABERTURA_FECHADA =
  /extrato|termos? (de )?aditiv|aditamento|torna p[úu]blic[oa] (o|os) (resultado|extrato)|resultado (final|definitivo|preliminar)|homologa|(conv[êe]nios|parcerias|termos) celebrad|desist[êe]ncia|dispensa de chamamento|inexigibilidade|ser[áa] financiado|capta[çc][ãa]o integral|concurso|livre[- ]doc[êe]ncia|processo seletivo|propostas de doa[çc][ãa]o|recebimento de doa[çc]|classifica[çc][ãa]o (final|preliminar)|recursos? interpostos?|composi[çc][ãa]o do conselho|representantes da sociedade civil|elei[çc][ãa]o (de|dos|das) (membros|conselheir|representantes)|amostras|g[êe]neros aliment|agricultura familiar|aquisi[çc][ãa]o de|\bcompra de/i;
// Sinal de seleção aberta em qualquer parte do texto.
const SINAL_ABERTO =
  /inscri[çc][õo]es (estar[ãa]o abertas|abertas|ser[ãa]o (realizadas|feitas|recebidas)|poder[ãa]o|de propostas)|per[íi]odo de inscri|prazo (para|de) (o )?(envio|inscri|apresenta|submiss|entrega)|recebimento (das|de) propostas|apresenta[çc][ãa]o (das|de) propostas|(abertura|lan[çc]amento) (de|do|das|da) (inscri|chamamento|edital|processo de sele|chamada|sele[çc][ãa]o)|torna p[úu]blic[oa] (a abertura|o edital de chamamento|o presente (edital|chamamento)|o chamamento|a chamada)/i;
// Quem pode concorrer: OSC/entidades ou projetos (não empresas, servidores, doadores).
const PUBLICO_OSC =
  /organiza[çc][õo]es da sociedade civil|\bOSCs?\b|entidades (sem fins|privadas sem|da sociedade|sociais)|institui[çc][õo]es (sem fins|privadas sem)|associa[çc][õo]es|funda[çc][õo]es|sele[çc][ãa]o de (projetos|propostas)|termo de fomento|termo de colabora/i;

// ---------- Texto ----------

const ENTIDADES: Record<string, string> = {
  nbsp: " ", amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", ordm: "º", ordf: "ª", deg: "°", sect: "§",
  ndash: "–", mdash: "—", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", hellip: "…", bull: "•", middot: "·",
  ccedil: "ç", Ccedil: "Ç", ntilde: "ñ", Ntilde: "Ñ",
};
for (const [v, acentos] of Object.entries({ a: "áàâãä", e: "éèêẽë", i: "íìîĩï", o: "óòôõö", u: "úùûũü" })) {
  ["acute", "grave", "circ", "tilde", "uml"].forEach((nome, k) => {
    ENTIDADES[`${v}${nome}`] = acentos[k];
    ENTIDADES[`${v.toUpperCase()}${nome}`] = acentos[k].toUpperCase();
  });
}

/** HTML do DOE-SP -> texto corrido, com as entidades (&ccedil;, &#xE9;) traduzidas: sem isso os filtros com acento não casam. */
export function textoDoHtml(h: string) {
  return h
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x([0-9a-f]+);/gi, (_, n: string) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&([a-z]+);/gi, (e, n: string) => ENTIDADES[n] ?? " ")
    // Textos colados do Word trazem lixo de estilo ("Normal 0 false 21 false false false PT-BR X-NONE X-NONE").
    .replace(/(Normal \d+ false \d+ false false false [A-Z-]+ X-NONE X-NONE\s*)+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** "Municípios > Atos Municipais > Nipoã > Prefeitura Municipal de Nipoã" -> "Nipoã/SP"; caderno do Executivo -> estado. */
const CADERNO_MUNICIPAL = /^(Atos Municipais|Munic[íi]pios)$/i;
export function localDe(hierarquia: string) {
  const niveis = hierarquia.split(">").map((s) => s.trim()).filter(Boolean);
  const cidade = niveis.find((n) => !CADERNO_MUNICIPAL.test(n));
  return CADERNO_MUNICIPAL.test(niveis[0] ?? "") && cidade ? `${cidade}/SP` : "São Paulo (estado)";
}

/** O órgão que publicou, sem o nome do caderno nem as seções genéricas. */
function orgaoDe(hierarquia: string) {
  const niveis = hierarquia
    .split(">")
    .map((s) => s.trim())
    .filter((s) => s && !/^(Executivo|Atos Municipais|Munic[íi]pios|Atos de Gest[ãa]o e Despesas|Atos Normativos|Gabinete d[oa] .+)$/i.test(s));
  return niveis.slice(-2).join(" — ") || "Governo do Estado de São Paulo";
}

/**
 * O objeto do edital: "Objeto: ...", "cujo objeto é ...". Sem pontuação depois de "objeto" não vale:
 * costuma ser título de seção ("DO OBJETO DO TERMO DE COLABORAÇÃO 2.1"). Sem objeto, o começo do texto.
 */
export function objetoDe(t: string) {
  const m = t.match(/\bobjet(?:o|ivo)(?:\s*[:–-]|\s+(?:é|será|consiste em))\s*[.:]?\s*(.{20,400}?)(?:\.\s|;|$)/i);
  return m ? m[1].trim() : null;
}

const DATA = String.raw`(\d{1,2})[/.](\d{1,2})[/.](\d{4})`;
/** "Envio de Propostas pelas OSCs 12/11/2026 a 12/12/2026", "inscrições ... encerrando dia 22/12/2026". */
const FIM_DE_PERIODO = new RegExp(String.raw`(?:${DATA}\s*(?:a|até|à)\s*|encerra\S*\s+(?:em\s+|no\s+dia\s+|dia\s+)?)${DATA}`, "gi");
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
/** "até às 9h do dia 30 de novembro de 2026", "até as 09:00 horas do dia 11/12/2026" (a regra geral não aceita a hora no meio). */
const ATE_COM_HORA = new RegExp(
  String.raw`\baté\s+(?:[àa]s?\s+)?\d{1,2}\s*(?:h|:)\s*\d{0,2}\s*(?:h|horas|min)?\s*(?:do\s+dia\s+|de\s+|,\s*)?(?:(\d{1,2})º?\s+de\s+(${MESES.join("|")})\s+de\s+(\d{4})|${DATA})`,
  "gi",
);
/** O que vem logo antes da data tem de falar de inscrição/envio (não de avaliação ou resultado). */
const CONTEXTO_INSCRICAO = /inscri|envio|recebimento|entreg|apresenta[çc][ãa]o d|submiss|cadastr|protocol/i;

const iso = (a: number, m: number, d: number) =>
  m >= 1 && m <= 12 && d >= 1 && d <= 31 ? `${a}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}` : null;

/** Prazo de inscrição: os formatos do DOE-SP e, na falta, o "até ..." da regra geral; nunca antes da publicação. */
export function prazoDe(texto: string, publicado: string) {
  const datas: string[] = [];
  const contexto = (i: number, fim: number) => CONTEXTO_INSCRICAO.test(texto.slice(Math.max(0, i - 70), fim));
  for (const m of texto.matchAll(FIM_DE_PERIODO)) {
    if (!contexto(m.index, m.index + 12)) continue;
    const [d, mes, a] = m.slice(4, 7).map(Number);
    const x = iso(a, mes, d);
    if (x) datas.push(x);
  }
  for (const m of texto.matchAll(ATE_COM_HORA)) {
    // "até às 9h do dia ..." já é forte: o contexto pode estar mais longe (endereço de entrega no meio).
    if (!CONTEXTO_INSCRICAO.test(texto.slice(Math.max(0, m.index - 250), m.index))) continue;
    const x = m[1]
      ? iso(Number(m[3]), MESES.indexOf(m[2].toLowerCase()) + 1, Number(m[1]))
      : iso(Number(m[6]), Number(m[5]), Number(m[4]));
    if (x) datas.push(x);
  }
  const geral = prazoDoTexto(texto, publicado);
  if (geral) datas.push(geral);
  // Data anterior à publicação é citação antiga no texto (lei, edital anterior), não o prazo.
  return datas.filter((d) => d >= publicado).sort().at(-1) ?? null;
}

/** Publicação com seleção aberta para OSC/projetos? (exportada para testar com textos salvos). */
export function eSelecaoAberta(texto: string, sinalExtra?: RegExp) {
  const aberto = SINAL_ABERTO.test(texto) || (sinalExtra?.test(texto) ?? false);
  return !ABERTURA_FECHADA.test(texto.slice(0, 700)) && aberto && PUBLICO_OSC.test(texto);
}

// ---------- API ----------

type Achado = { id: string; title?: string; slug?: string; date?: string; hierarchy?: string };
type Publicacao = { title?: string; slug?: string; date?: string; content?: string };

async function json<T>(url: string): Promise<T> {
  const r = await fetch(url, {
    cache: "no-store",
    headers: { "user-agent": AGENTE, accept: "application/json" },
    signal: AbortSignal.timeout(15_000),
  });
  if (!r.ok) throw new Error(`HTTP ${r.status} em ${url.replace(API, "")}`);
  return r.json() as Promise<T>;
}

async function pesquisar(termo: string, desde: string, ate: string) {
  const achados: Achado[] = [];
  for (let pagina = 1; pagina <= MAX_PAGINAS; pagina++) {
    const p = new URLSearchParams({ Terms: termo, FromDate: desde, ToDate: ate, PageNumber: String(pagina), PageSize: "100" });
    const r = await json<{ items?: Achado[]; hasNextPage?: boolean }>(`${API}/advanced-search/publications?${p}`);
    achados.push(...(r.items ?? []));
    if (!r.hasNextPage) break;
  }
  return achados;
}

/** Roda as tarefas com no máximo `n` ao mesmo tempo, sem começar nenhuma depois do prazo. */
async function emLotes<T, R>(itens: T[], n: number, prazo: number, f: (x: T) => Promise<R>) {
  const saida: (R | undefined)[] = new Array(itens.length);
  let i = 0;
  await Promise.all(
    Array.from({ length: n }, async () => {
      while (i < itens.length && Date.now() < prazo) {
        const k = i++;
        saida[k] = await f(itens[k]).catch(() => undefined); // uma publicação que não abre não derruba a fonte
      }
    }),
  );
  return saida;
}

// ---------- Conversão para o formato do radar ----------

export function paraOportunidade(h: Achado, pub: Publicacao, agora: string): Oportunidade | null {
  const texto = textoDoHtml(pub.content ?? "");
  if (!texto || !eSelecaoAberta(texto)) return null;

  const hierarquia = h.hierarchy ?? "";
  const tituloOriginal = (h.title || pub.title || "").trim();
  const orgao = orgaoDe(hierarquia);
  // "EDITAL, DE 10 DE NOVEMBRO DE 2026" não diz nada: o título vira "<título>: <objeto>" ou, sem objeto,
  // "<título> — <órgão>".
  const objeto = objetoDe(texto);
  const titulo = objeto
    ? `${tituloOriginal}: ${objeto.slice(0, 110)}${objeto.length > 110 ? "…" : ""}`
    : `${tituloOriginal} — ${orgao.split(" — ").at(-1)}`;
  // O título do DOE-SP é genérico e o objeto às vezes não aparece com esse nome: a régua lê também o
  // começo do texto (o filtro da fonte já garantiu que é seleção aberta para OSC).
  const t = triarTexto(`${tituloOriginal}: ${objeto ?? ""}`, `${orgao} ${texto.slice(0, 800)}`);
  if (!t) {
    anotarRecusa(FONTE_DOESP, titulo, `${tituloOriginal}: ${objeto ?? ""}`, `${SITE}/${h.slug || pub.slug}`);
    return null;
  }

  const publicado = (pub.date || h.date || "").slice(0, 10) || null;
  const hoje = agora.slice(0, 10);
  const prazo = publicado ? prazoDe(texto, publicado) : null;
  if (prazo && prazo < hoje) return null;

  const link = `${SITE}/${h.slug || pub.slug}`;
  return {
    id: `doesp-${h.id}`,
    titulo,
    financiador: orgao,
    fonte: FONTE_DOESP,
    link,
    tema: t.tema,
    local: localDe(hierarquia),
    tipo: /chamad/i.test(texto.slice(0, 400)) ? "Chamada pública" : "Chamamento público",
    prazo,
    inscricoesContinuas: false,
    publicado,
    coletadoEm: agora,
    valorPorProjeto: null,
    valorTotal: null,
    objetivo: texto.slice(0, 600),
    quemPode: "Organizações da sociedade civil, conforme o edital.",
    contrapartida: "",
    pontosAtencao: [
      "O DOE-SP traz o edital ou o aviso; anexos e formulários costumam ficar no site do órgão.",
      prazo ? "" : "Prazo de inscrição não identificado no texto: conferir no edital.",
    ].filter(Boolean),
    proximoPasso: "Abrir a publicação no DOE-SP, conferir prazo, valor e documentos e achar os anexos no site do órgão.",
    fonteResumo: `DOE-SP, ${publicado ? publicado.split("-").reverse().join("/") : "s/d"} (${hierarquia}): ${link}`,
    motivoTriagem: t.motivo,
    nota: t.nota,
    excecaoPorte: null,
  };
}

export async function coletarDOESP(conhecidos: Set<string>, agora: string, dias = DIAS) {
  const inicio = Date.now();
  const ate = agora.slice(0, 10);
  const desde = new Date(Date.parse(agora) - dias * 86_400_000).toISOString().slice(0, 10);

  // 1. Busca cada termo e junta os candidatos (a mesma publicação aparece em vários termos).
  const porTermo = await Promise.all(TERMOS.map((termo) => pesquisar(termo, desde, ate)));
  const lidos = new Set(porTermo.flat().map((h) => h.id)).size;
  const candidatos = new Map<string, Achado>();
  for (const h of porTermo.flat()) {
    if (candidatos.has(h.id) || conhecidos.has(`doesp-${h.id}`)) continue;
    if (CADERNO_IGNORADO.test(h.hierarchy ?? "")) continue;
    if (!TITULO_CANDIDATO.test(h.title ?? "") || TITULO_RUIDO.test(h.title ?? "")) continue;
    candidatos.set(h.id, h);
  }

  // 2. Lê o texto completo de cada candidato (os mais recentes primeiro, se o tempo apertar).
  const fila = [...candidatos.values()].sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""));
  const pubs = await emLotes(fila, PARALELO, inicio + ORCAMENTO_MS, (h) => json<Publicacao>(`${API}/publications/${h.id}`));

  const candidatas: Oportunidade[] = [];
  fila.forEach((h, k) => {
    const pub = pubs[k];
    const o = pub && paraOportunidade(h, pub, agora);
    if (o) candidatas.push(o);
  });
  return { lidos, candidatas, textosLidos: pubs.filter(Boolean).length, candidatos: fila.length };
}
