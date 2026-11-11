// Coleta de editais noticiados pelo Observatório do 3º Setor (observatorio3setor.org.br).
//
// Fonte pública e permitida: feeds RSS do próprio site (robots.txt só bloqueia /dlm_uploads/).
// O feed traz um resumo; a notícia completa é lida para achar o prazo ("inscrições até 18 de dezembro")
// e o link da fonte original (site do financiador ou PDF do regulamento). Leitura por regras, sem IA.
//
// Este arquivo não importa nada do Next, para também rodar direto no Node (testes e scripts).
import type { Oportunidade } from "../types/oportunidade";
import { triarTexto } from "./coletaProsas.ts"; // com extensão: também roda direto no Node

export const FONTE_OBSERVATORIO = "Observatório do 3º Setor";

/** A tag "edital" é a mais ativa (~6 por mês); a categoria "Editais" quase não é usada, mas entra também. */
const FEEDS = [
  "https://observatorio3setor.org.br/tag/edital/feed/",
  "https://observatorio3setor.org.br/category/editais/feed/",
];
const AGENTE = "RadarEditais/1.0 (Instituto Anima; uso interno, 1x ao dia)";
/** Notícia mais velha que isso não é lida (edital antigo quase sempre já encerrou). */
const DIAS_NOTICIA = 60;
/** Teto de notícias lidas por busca, para ser gentil com o site e caber nos 60s da Vercel. */
const MAX_LEITURAS = 15;

const MESES: Record<string, number> = {
  janeiro: 1, fevereiro: 2, marco: 3, abril: 4, maio: 5, junho: 6,
  julho: 7, agosto: 8, setembro: 9, outubro: 10, novembro: 11, dezembro: 12,
};

/** Links que não são a fonte do edital: redes sociais e créditos do rodapé do site. */
const NAO_E_FONTE =
  /observatorio3setor|facebook|instagram|twitter|\/\/x\.com|linkedin|youtube|youtu\.be|whatsapp|wa\.me|t\.me|tiktok|conjunta\.org|primaestudio|wp-content\/uploads\/.*\.(jpe?g|png|webp)$/i;

type ItemFeed = { id: string; titulo: string; url: string; publicado: string; resumo: string };

const semAcento = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

function texto(html: string) {
  return html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&#8211;|&#8212;/g, "-")
    .replace(/&#822[01];|&quot;/g, '"')
    .replace(/&#8217;|&#039;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&#\d+;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tag(xml: string, nome: string) {
  const m = xml.match(new RegExp(`<${nome}>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?</${nome}>`));
  return m?.[1].trim() ?? "";
}

async function baixar(url: string) {
  const r = await fetch(url, { headers: { "user-agent": AGENTE }, cache: "no-store" });
  if (!r.ok) throw new Error(`Observatório respondeu ${r.status} em ${url}`);
  return r.text();
}

async function lerFeeds(): Promise<ItemFeed[]> {
  const porId = new Map<string, ItemFeed>();
  for (const feed of FEEDS) {
    const xml = await baixar(feed);
    for (const bloco of xml.split("<item>").slice(1)) {
      const guid = tag(bloco, "guid");
      const url = tag(bloco, "link");
      const id = `obs3-${guid.match(/[?&]p=(\d+)/)?.[1] ?? url.replace(/\/$/, "").split("/").pop()}`;
      const resumoHtml = tag(bloco, "description").match(/<p>([\s\S]*?)<\/p>/)?.[1] ?? "";
      porId.set(id, {
        id,
        titulo: texto(tag(bloco, "title")),
        url,
        publicado: new Date(tag(bloco, "pubDate")).toISOString().slice(0, 10),
        resumo: texto(resumoHtml),
      });
    }
  }
  return [...porId.values()];
}

/** Maior data citada como "até 18 de dezembro (de 2026)" ou "até 18/12/2026"; ano ausente = o da notícia (ou o seguinte). */
export function prazoDoTexto(t: string, publicado: string): string | null {
  const pub = new Date(`${publicado}T12:00:00Z`);
  const datas: { data: string; deInscricao: boolean }[] = [];
  const iso = (a: number, m: number, d: number) =>
    `${a}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  const comAno = (m: number, d: number, ano?: number) => {
    if (ano) return iso(ano < 100 ? 2000 + ano : ano, m, d);
    let a = pub.getUTCFullYear();
    if (new Date(`${iso(a, m, d)}T12:00:00Z`) < pub) a++; // "até 10 de janeiro" numa notícia de dezembro
    return iso(a, m, d);
  };
  const base = semAcento(t);
  // "inscrições até...", "propostas podem ser enviadas até..." valem mais que "resultado até...".
  const contexto = (i: number) => /inscri|submiss|propostas|candidatur|cadastr|envio/.test(base.slice(Math.max(0, i - 90), i));
  for (const m of base.matchAll(/\bate\s+(?:o\s+dia\s+)?(\d{1,2})(?:o|º)?\s+de\s+([a-z]+)(?:\s+de\s+(\d{4}))?/g)) {
    const mes = MESES[m[2]];
    if (mes) datas.push({ data: comAno(mes, Number(m[1]), m[3] ? Number(m[3]) : undefined), deInscricao: contexto(m.index) });
  }
  for (const m of base.matchAll(/\bate\s+(?:o\s+dia\s+)?(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?/g)) {
    datas.push({ data: comAno(Number(m[2]), Number(m[1]), m[3] ? Number(m[3]) : undefined), deInscricao: contexto(m.index) });
  }
  const validas = datas.filter((d) => !Number.isNaN(new Date(d.data).getTime()));
  const preferidas = validas.some((d) => d.deInscricao) ? validas.filter((d) => d.deInscricao) : validas;
  return preferidas.length ? preferidas.map((d) => d.data).sort().at(-1)! : null;
}

/** "até R$ 30 mil" -> 30000 (valor por projeto); "R$ 1,4 milhão" no título -> valor total. */
function reais(m: RegExpMatchArray | null): number | null {
  if (!m) return null;
  const n = Number(m[1].replace(/\./g, "").replace(",", "."));
  const mult = /milh/.test(m[2] ?? "") ? 1_000_000 : /mil/.test(m[2] ?? "") ? 1000 : 1;
  return Number.isFinite(n) ? Math.round(n * mult) : null;
}
const VALOR = /R\$\s*([\d.,]+)\s*(mil(?:h(?:ao|ão|oes|ões))?)?/i;

/** "Plan International Brasil abre edital de..." -> "Plan International Brasil". */
function financiadorDoTitulo(titulo: string) {
  const m = titulo.match(
    /^(.+?)\s+(abre|abrem|lanca|lança|lancam|lançam|oferece|seleciona|selecionam|investe|reabre|anuncia|recebe|promove|divulga|apoia|disponibiliza|prorroga)\b/i,
  );
  return m && m[1].length <= 80 ? m[1].trim() : "";
}

/** Lê a notícia: corpo do texto e primeiro link externo (fonte original). */
async function lerNoticia(url: string) {
  const html = await baixar(url);
  const ini = html.search(/class="[^"]*\bentry-content\b/);
  const corpoHtml = ini >= 0 ? html.slice(ini, ini + 80_000) : html;
  const fim = corpoHtml.search(/class="[^"]*(sharedaddy|jp-relatedposts|post-tags|tags-links|entry-footer|related)/);
  const corpo = fim > 0 ? corpoHtml.slice(0, fim) : corpoHtml;
  const fonte =
    [...corpo.matchAll(/href="(https?:[^"]+)"/g)].map((m) => m[1].replace(/&amp;/g, "&")).find((u) => !NAO_E_FONTE.test(u)) ??
    null;
  return { texto: texto(corpo), fonte };
}

/** Sem tema nosso, mas aberto a qualquer OSC (ex.: "conectar organizações da sociedade civil"): entra com nota baixa. */
const OSC = /\b(organizac\w* da sociedade civil|oscs?|ongs?|sem fins lucrativos|organizac\w* sociais|terceiro setor)\b/;
const OUTRO_FOCO = /\b(saude|moradia|habitac\w*|artistas?|cultura\w*|fotografi\w*|prefeituras?|municipios|mulheres negras|lgbt\w*|meio ambiente|clima\w*)\b/;
function paraOscEmGeral(bruto: string) {
  const t = semAcento(bruto);
  if (!OSC.test(t) || OUTRO_FOCO.test(t)) return null;
  return { tema: "Outros", nota: 4, motivo: `aberto a OSCs em geral, sem tema específico (sem IA)` };
}

export type ResultadoObservatorio ={ lidos: number; candidatas: Oportunidade[] };

/**
 * Notícias de edital ainda abertas e dentro do perfil. `conhecidos` = ids já no radar (não relê a notícia).
 */
export async function coletarObservatorio(conhecidos: Set<string>, agora: string): Promise<ResultadoObservatorio> {
  const hoje = agora.slice(0, 10);
  const limite = new Date(Date.parse(agora) - DIAS_NOTICIA * 86_400_000).toISOString().slice(0, 10);
  const itens = (await lerFeeds())
    .filter((i) => !conhecidos.has(i.id) && i.publicado >= limite)
    .sort((a, b) => b.publicado.localeCompare(a.publicado))
    .slice(0, MAX_LEITURAS);

  const candidatas: Oportunidade[] = [];
  for (const i of itens) {
    const financiador = financiadorDoTitulo(i.titulo);
    const t = triarTexto(`${i.titulo} ${financiador} ${i.resumo}`) ?? paraOscEmGeral(`${i.titulo} ${i.resumo}`);
    if (!t) continue; // fora do perfil: nem abre a notícia
    let noticia: { texto: string; fonte: string | null };
    try {
      noticia = await lerNoticia(i.url);
    } catch {
      noticia = { texto: i.resumo, fonte: null };
    }
    const prazo = prazoDoTexto(`${i.resumo} ${noticia.texto}`, i.publicado);
    if (prazo && prazo < hoje) continue; // já encerrou

    const porProjeto = reais(semAcento(noticia.texto).match(new RegExp(`ate\\s+${VALOR.source}`, "i")));
    const total = reais(i.titulo.match(VALOR));
    candidatas.push({
      id: i.id,
      titulo: i.titulo,
      financiador,
      fonte: FONTE_OBSERVATORIO,
      link: noticia.fonte ?? i.url,
      tema: t.tema,
      local: "",
      tipo: "Edital",
      prazo,
      inscricoesContinuas: false,
      publicado: i.publicado,
      coletadoEm: agora,
      valorPorProjeto: porProjeto && porProjeto !== total ? porProjeto : null,
      valorTotal: total,
      objetivo: i.resumo,
      quemPode: "",
      contrapartida: "",
      pontosAtencao: [
        noticia.fonte ? "" : "A notícia não traz o link da fonte original: procurar o edital no site do financiador.",
        prazo ? "" : "Prazo não encontrado na notícia: confirmar no edital.",
      ].filter(Boolean),
      proximoPasso: "",
      fonteResumo: `Notícia do Observatório do 3º Setor (${i.publicado.split("-").reverse().join("/")}): ${i.url}`,
      motivoTriagem: t.motivo.replace("triagem", "triagem da notícia"),
      nota: t.nota,
      excecaoPorte: null,
    });
  }
  return { lidos: itens.length, candidatas };
}
