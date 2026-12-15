// Chamamentos públicos da Prefeitura de Belo Horizonte (Portal das Parcerias, todas as secretarias).
// Página HTML pública; robots.txt permite (bloqueia só /search/ e /core/). Verificado em 16/11/2026.
//
// A lista mistura chamamentos com dispensas, inexigibilidades e atas de comissão: só entram chamamentos.
// A situação "Em Andamento" continua mesmo depois do resultado; por isso, se o histórico já tem
// resultado, homologação ou convocação, o chamamento é tratado como encerrado.
//
// Este arquivo não importa nada do Next, para também rodar direto no Node (testes e scripts).
import type { Oportunidade } from "../types/oportunidade";
import { prazoDoTexto } from "./coletaNoticias.ts";
import { triarTexto } from "./coletaProsas.ts";
import { anotarRecusa } from "./recusas.ts";

export const FONTE_BH = "Prefeitura de Belo Horizonte — Portal das Parcerias";
const SITE = "https://prefeitura.pbh.gov.br";
const LISTA = `${SITE}/portaldasparcerias/chamamentos-publicos?field_origem_parcerias_value=Chamamento%20p%C3%BAblico`;
const AGENTE = "RadarEditais/1.0 (Instituto Anima; uso interno, 1x ao dia)";
const PAGINAS = 2;
const MAX_LEITURAS = 10;
const DIAS = 60;

const NAO_E_CHAMAMENTO = /dispensa|inexigib|\bata\b|ata da reuni|comunicado de credenciamento|errata|resultado/i;
const ENCERRADO = /resultado|homologa|convoca[cç][aã]o|termo de colabora[cç][aã]o assinado|extrato/i;

function texto(html: string) {
  return html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;|&#8220;|&#8221;/g, '"')
    .replace(/&#\d+;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function baixar(url: string) {
  const r = await fetch(url, { headers: { "user-agent": AGENTE }, cache: "no-store" });
  if (!r.ok) throw new Error(`HTTP ${r.status} em ${new URL(url).pathname}`);
  return r.text();
}

type Linha = { id: string; url: string; objeto: string };

async function listar(): Promise<Linha[]> {
  const linhas = new Map<string, Linha>();
  for (let p = 0; p < PAGINAS; p++) {
    const html = await baixar(`${LISTA}&page=${p}`);
    const ini = html.indexOf("view-content-wrap");
    const corpo = html.slice(ini >= 0 ? ini : 0);
    // Cada linha: vários links para a mesma página de detalhe, depois "Objeto: ...".
    for (const bloco of corpo.split(/(?=<a [^>]*href="\/[^"]*\/chamamentos-publicos\/[^"]+"[^>]*>\s*Chamamento p)/).slice(1)) {
      const href = bloco.match(/href="(\/[^"]*\/chamamentos-publicos\/[^"]+)"/)?.[1];
      if (!href) continue;
      const objeto = texto(bloco).match(/Objeto:\s*(.*?)(?:Informa[cç][oõ]es Complementares|$)/i)?.[1]?.trim() ?? "";
      const id = `pbh-${href.split("/").filter(Boolean).slice(-2).join("-")}`;
      if (!linhas.has(id)) linhas.set(id, { id, url: SITE + href, objeto });
    }
  }
  return [...linhas.values()];
}

export async function coletarBH(conhecidos: Set<string>, agora: string) {
  const hoje = agora.slice(0, 10);
  const limite = new Date(Date.parse(agora) - DIAS * 86_400_000).toISOString().slice(0, 10);
  const ano = Number(hoje.slice(0, 4));
  // O endereço traz o ano ("...-01-2026"): chamamento de ano anterior nem é aberto (exceto em janeiro).
  const recente = (l: Linha) => {
    const anos = [...l.id.matchAll(/(?:^|-)(20\d\d)(?=-|$)/g)].map((m) => Number(m[1]));
    return !anos.length || Math.max(...anos) >= ano - (hoje.slice(5, 7) === "01" ? 1 : 0);
  };
  const linhas = (await listar()).filter(
    (l) => !conhecidos.has(l.id) && l.objeto && !NAO_E_CHAMAMENTO.test(l.objeto) && recente(l),
  );

  const candidatas: Oportunidade[] = [];
  let lidos = 0;
  for (const l of linhas) {
    // Triagem pelo objeto antes de abrir a página (economiza acessos).
    const t = triarTexto(l.objeto);
    if (!t) anotarRecusa(FONTE_BH, l.objeto, l.objeto, l.url);
    if (!t || lidos >= MAX_LEITURAS) continue;
    lidos++;
    const html = await baixar(l.url);
    const pagina = texto(html.slice(html.indexOf("<body")));
    const titulo = texto(html.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? "").replace(/\s*\|\s*Prefeitura de Belo Horizonte$/, "");
    const pub = pagina.match(/DATA DA PUBLICA[CÇ][AÃ]O:\s*(\d{2})\/(\d{2})\/(\d{4})/i);
    const publicado = pub ? `${pub[3]}-${pub[2]}-${pub[1]}` : null;
    if (!publicado || publicado < limite) continue; // antigo: quase sempre já encerrou
    const historico = pagina.split(/HIST[OÓ]RICO:/i)[1] ?? "";
    if (ENCERRADO.test(historico.split(/Imprimir esta p/i)[0])) continue;
    const prazo = prazoDoTexto(pagina, publicado);
    if (prazo && prazo < hoje) continue;
    const pdf = html.match(/href="(https?:\/\/prefeitura\.pbh\.gov\.br\/sites\/default\/files\/[^"]+\.pdf)"/i)?.[1] ?? null;
    const orgao = titulo.split(/\s+-\s+/)[0] || "Prefeitura de Belo Horizonte";

    candidatas.push({
      id: l.id,
      titulo: `${titulo || "Chamamento público"}: ${l.objeto.slice(0, 110)}${l.objeto.length > 110 ? "…" : ""}`,
      financiador: `Prefeitura de Belo Horizonte (${orgao})`,
      fonte: FONTE_BH,
      link: pdf ?? l.url,
      tema: t.tema,
      local: "Belo Horizonte/MG",
      tipo: "Chamamento público",
      prazo,
      inscricoesContinuas: false,
      publicado,
      coletadoEm: agora,
      valorPorProjeto: null,
      valorTotal: null,
      objetivo: l.objeto.slice(0, 600),
      quemPode: "Organizações da sociedade civil (MROSC), conforme o edital.",
      contrapartida: "",
      pontosAtencao: [prazo ? "" : "Prazo de inscrição só no edital (PDF): conferir."].filter(Boolean),
      proximoPasso: "Abrir o edital (PDF) e conferir prazo, valor e documentos exigidos.",
      fonteResumo: `Portal das Parcerias da PBH: ${l.url}`,
      motivoTriagem: t.motivo,
      nota: t.nota,
      excecaoPorte: null,
    });
  }
  return { lidos, candidatas };
}
