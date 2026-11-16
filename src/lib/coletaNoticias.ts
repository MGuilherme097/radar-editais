// Coleta de editais noticiados em portais do terceiro setor (feeds RSS públicos).
//
// Todas as fontes foram verificadas em 11/11/2026: feed público, sem login, robots.txt permite.
// Da notícia saem o prazo ("inscrições até 18 de dezembro"), o valor, um resumo e o link da
// fonte original (site do financiador, PDF do regulamento ou formulário). Leitura por regras, sem IA.
//
// Este arquivo não importa nada do Next, para também rodar direto no Node (testes e scripts).
import type { Oportunidade } from "../types/oportunidade";
import { excluido, triarTexto } from "./coletaProsas.ts"; // com extensão: também roda direto no Node

type Portal = {
  nome: string;
  /** Prefixo dos ids no radar (ex.: "obs3-187865"). */
  prefixo: string;
  feeds: string[];
  /** Domínio do próprio portal (links para ele não são "fonte original"). */
  dominio: RegExp;
  /** O feed só traz um resumo: abrir a página da notícia para ler o texto completo. */
  abrirNoticia?: boolean;
  /** A própria página do item já é a fonte original (o portal é do financiador). */
  linkProprio?: boolean;
  /** Filtro extra por categorias/título do item. */
  aceitar?: (titulo: string, categorias: string[]) => boolean;
  /** Fonte de um território só (ex.: "Salvador/BA"). */
  local?: string;
  /** O órgão inteiro é de um tema (ex.: CMDCA = infância): vale quando o título não diz o tema. */
  temaPadrao?: { tema: string; nota: number };
};

/** Feeds de órgãos e fundações trazem notícias de tudo: só entra o que fala de edital. */
const SO_EDITAL = (t: string) => /edita|chamad|chamamento|inscri|selec/i.test(t) && !/resultado|homologa|selecionad|aprovad/i.test(t);

export const PORTAIS: Portal[] = [
  {
    nome: "Observatório do 3º Setor",
    prefixo: "obs3",
    // A tag "edital" é a mais ativa (~6 por mês); a categoria "Editais" quase não é usada.
    feeds: [
      "https://observatorio3setor.org.br/tag/edital/feed/",
      "https://observatorio3setor.org.br/category/editais/feed/",
    ],
    dominio: /observatorio3setor\.org\.br/,
    abrirNoticia: true,
  },
  {
    nome: "ABCR — Captadores de Recursos",
    prefixo: "abcr",
    feeds: ["https://captadores.org.br/category/editais/feed/"],
    dominio: /captadores\.org\.br/,
  },
  {
    nome: "Rede Filantropia",
    prefixo: "filan",
    feeds: ["https://filantropia.ong/?s=edital&feed=rss2"],
    dominio: /filantropia\.ong/,
    // "Notícias Corporativas" é release pago (concursos públicos): ruído.
    aceitar: (_t, cats) => cats.includes("Notícias") && !cats.includes("Notícias Corporativas"),
  },
  {
    nome: "Itaú Social",
    prefixo: "itau",
    feeds: ["https://www.itausocial.org.br/editais/feed/"],
    dominio: /itausocial\.org\.br/,
    linkProprio: true,
  },
  {
    nome: "GIFE",
    prefixo: "gife",
    feeds: ["https://gife.org.br/category/editais/feed/"],
    dominio: /gife\.org\.br/,
    // "Confira editais com inscrições abertas..." junta vários editais num post: não vira um cartão.
    aceitar: (t) => !/^confira (os )?editais/i.test(t),
  },
  // ---- Secretarias e conselhos dos territórios de 2027 (verificados em 16/11/2026) ----
  {
    nome: "CMDCA Salvador",
    prefixo: "cmdcassa",
    feeds: ["https://cmdca.salvador.ba.gov.br/feed/"],
    dominio: /cmdca\.salvador\.ba\.gov\.br/,
    linkProprio: true,
    local: "Salvador/BA",
    temaPadrao: { tema: "Infância e adolescência", nota: 7 },
    aceitar: SO_EDITAL,
  },
  {
    nome: "Prefeitura de Salvador — SEMPRE (Promoção Social)",
    prefixo: "sempre",
    feeds: ["https://sempre.salvador.ba.gov.br/?s=chamamento&feed=rss2&orderby=date"],
    dominio: /sempre\.salvador\.ba\.gov\.br/,
    linkProprio: true,
    local: "Salvador/BA",
    aceitar: SO_EDITAL,
  },
  // ---- Instituições privadas ----
  {
    nome: "Cemig",
    prefixo: "cemig",
    // FIA, Fundo do Idoso e esporte em MG (via incentivo fiscal).
    feeds: ["https://www.cemig.com.br/?s=chamada+p%C3%BAblica&feed=rss2&orderby=date"],
    dominio: /cemig\.com\.br/,
    linkProprio: true,
    local: "Minas Gerais",
    // A Cemig também lança chamadas de inovação/startups: só as sociais.
    aceitar: (t) => SO_EDITAL(t) && /crian|adolesc|idos|fia\b|esport|social|educa/i.test(t),
  },
  {
    nome: "Fundação FEAC",
    prefixo: "feac",
    feeds: ["https://feac.org.br/?s=edital&feed=rss2&orderby=date"],
    dominio: /feac\.org\.br/,
    linkProprio: true,
    local: "Campinas/SP",
    aceitar: SO_EDITAL,
  },
  {
    nome: "Fundação Tide Setubal",
    prefixo: "tide",
    feeds: ["https://fundacaotidesetubal.org.br/?s=edital&feed=rss2&orderby=date"],
    dominio: /fundacaotidesetubal\.org\.br/,
    linkProprio: true,
    temaPadrao: { tema: "Outros", nota: 4 }, // periferias não é linha do perfil (16/11/2026)
    aceitar: SO_EDITAL,
  },
  {
    nome: "Instituto Sabin",
    prefixo: "sabin",
    feeds: ["https://www.institutosabin.org.br/?s=edital&feed=rss2&orderby=date"],
    dominio: /institutosabin\.org\.br/,
    linkProprio: true,
    aceitar: SO_EDITAL,
  },
];

/** Prefixos de id das fontes de notícia (usado no radar para decidir duplicatas e validade). */
export const PREFIXOS_NOTICIA = PORTAIS.map((p) => p.prefixo);

const AGENTE = "RadarEditais/1.0 (Instituto Anima; uso interno, 1x ao dia)";
/** Notícia mais velha que isso não é lida (edital antigo quase sempre já encerrou). */
const DIAS_NOTICIA = 60;
/** Teto de páginas abertas por portal e por busca, para ser gentil e caber nos 60s da Vercel. */
const MAX_LEITURAS = 12;

const MESES: Record<string, number> = {
  janeiro: 1, fevereiro: 2, marco: 3, abril: 4, maio: 5, junho: 6,
  julho: 7, agosto: 8, setembro: 9, outubro: 10, novembro: 11, dezembro: 12,
};

/** Links que não são a fonte do edital: redes sociais, encurtadores de compartilhamento e créditos de rodapé. */
const NAO_E_FONTE =
  /facebook|instagram|twitter|\/\/x\.com|linkedin|youtube|youtu\.be|whatsapp|wa\.me|t\.me|tiktok|conjunta\.org|primaestudio|\.(jpe?g|png|webp|gif)(\?|$)/i;

type ItemFeed = {
  id: string;
  titulo: string;
  url: string;
  publicado: string;
  resumo: string;
  conteudo: string;
  categorias: string[];
};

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

const CDATA = (nome: string) => new RegExp(`<${nome}>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?</${nome}>`);
const tag = (xml: string, nome: string) => xml.match(CDATA(nome))?.[1].trim() ?? "";

async function baixar(url: string) {
  const r = await fetch(url, { headers: { "user-agent": AGENTE }, cache: "no-store" });
  if (!r.ok) throw new Error(`HTTP ${r.status} em ${new URL(url).hostname}`);
  return r.text();
}

async function lerFeeds(portal: Portal): Promise<ItemFeed[]> {
  const porId = new Map<string, ItemFeed>();
  for (const feed of portal.feeds) {
    const xml = await baixar(feed);
    for (const bloco of xml.split("<item>").slice(1)) {
      const guid = tag(bloco, "guid");
      const url = tag(bloco, "link");
      const id = `${portal.prefixo}-${guid.match(/[?&]p=(\d+)/)?.[1] ?? url.replace(/\/$/, "").split("/").pop()}`;
      const descricao = tag(bloco, "description");
      const conteudo = tag(bloco, "content:encoded");
      // Resumo: o primeiro parágrafo com texto (o "olho" da notícia).
      const resumo =
        [...`${descricao} ${conteudo}`.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)]
          .map((m) => texto(m[1]))
          .find((p) => p.length > 40 && !/POSTLINK/.test(p)) ?? texto(descricao).replace(/%%.*?%%/g, "");
      porId.set(id, {
        id,
        titulo: texto(tag(bloco, "title")),
        url,
        publicado: new Date(tag(bloco, "pubDate")).toISOString().slice(0, 10),
        resumo: resumo.slice(0, 600),
        conteudo,
        categorias: [...bloco.matchAll(new RegExp(CDATA("category").source, "g"))].map((m) => texto(m[1])),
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
  const contexto = (i: number) =>
    /inscri|submiss|propostas|candidatur|cadastr|envio|prazo/.test(base.slice(Math.max(0, i - 90), i));
  for (const m of base.matchAll(/\bate\s+(?:o\s+dia\s+)?(\d{1,2})(?:o|º|°)?\s+de\s+([a-z]+)(?:\s+de\s+(\d{4}))?/g)) {
    const mes = MESES[m[2]];
    if (mes) datas.push({ data: comAno(mes, Number(m[1]), m[3] ? Number(m[3]) : undefined), deInscricao: contexto(m.index) });
  }
  for (const m of base.matchAll(/\bate\s+(?:o\s+dia\s+)?(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?/g)) {
    datas.push({ data: comAno(Number(m[2]), Number(m[1]), m[3] ? Number(m[3]) : undefined), deInscricao: contexto(m.index) });
  }
  const validas = datas.filter((d) => {
    const [a, m, dia] = d.data.split("-").map(Number);
    return m >= 1 && m <= 12 && dia >= 1 && dia <= 31 && a >= 2000;
  });
  const preferidas = validas.some((d) => d.deInscricao) ? validas.filter((d) => d.deInscricao) : validas;
  return preferidas.length ? preferidas.map((d) => d.data).sort().at(-1)! : null;
}

/** "até R$ 30 mil" -> 30000; "R$ 1,4 milhão" -> 1400000. */
function reais(m: RegExpMatchArray | null): number | null {
  if (!m) return null;
  const n = Number(m[1].replace(/\./g, "").replace(",", "."));
  const mult = /milh/.test(m[2] ?? "") ? 1_000_000 : /mil/.test(m[2] ?? "") ? 1000 : 1;
  return Number.isFinite(n) && n > 0 ? Math.round(n * mult) : null;
}
const VALOR = /R\$\s*([\d.,]+)\s*(mil(?:h(?:ao|ão|oes|ões))?)?/i;

/** "Plan International Brasil abre edital de..." -> "Plan International Brasil". */
function financiadorDoTitulo(titulo: string) {
  const m = titulo.match(
    /^(.+?)\s+(abre|abrem|lanca|lança|lancam|lançam|oferece|seleciona|selecionam|investe|reabre|anuncia|recebe|promove|divulga|apoia|disponibiliza|prorroga)\b/i,
  );
  const nome = m?.[1].trim() ?? "";
  // "Programa oferece...", "Edital fornece...": o sujeito não é o financiador.
  return nome.length <= 80 && !/[:]/.test(nome) && !/^(edital|inscri|programa|iniciativa|projeto|chamada|fundo|premio|prêmio)$/i.test(nome)
    ? nome
    : "";
}

/** Sem tema nosso, mas aberto a qualquer OSC (ex.: "conectar organizações da sociedade civil"): entra com nota baixa. */
const OSC = /\b(organizac\w* da sociedade civil|oscs?|ongs?|sem fins lucrativos|organizac\w* sociais|terceiro setor|projetos sociais)\b/;
const OUTRO_FOCO =
  /\b(saude|moradia|habitac\w*|artistas?|cultura\w*|fotografi\w*|prefeituras?|municipios|mulheres negras|lgbt\w*|meio ambiente|clima\w*|concursos? publicos?)\b/;
function paraOscEmGeral(bruto: string) {
  const t = semAcento(bruto);
  if (!OSC.test(t) || OUTRO_FOCO.test(t) || excluido(bruto)) return null;
  return { tema: "Outros", nota: 4, motivo: "aberto a OSCs em geral, sem tema específico (sem IA)" };
}

/** Corpo da notícia: do feed (content:encoded) ou, se o feed só tem resumo, da página. */
async function corpoDaNoticia(portal: Portal, i: ItemFeed) {
  if (i.conteudo && !portal.abrirNoticia) return i.conteudo;
  const html = await baixar(i.url);
  const ini = html.search(/class="[^"]*\bentry-content\b/);
  const corpo = ini >= 0 ? html.slice(ini, ini + 80_000) : html;
  const fim = corpo.search(/class="[^"]*(sharedaddy|jp-relatedposts|post-tags|tags-links|entry-footer|related)/);
  return fim > 0 ? corpo.slice(0, fim) : corpo;
}

function fonteOriginal(portal: Portal, corpoHtml: string) {
  return (
    [...corpoHtml.matchAll(/href="(https?:[^"]+)"/g)]
      .map((m) => m[1].replace(/&amp;/g, "&"))
      .find((u) => !NAO_E_FONTE.test(u) && !portal.dominio.test(u)) ?? null
  );
}

export type ResultadoPortal = { fonte: string; lidos: number; candidatas: Oportunidade[] };

/** Notícias de edital ainda abertas e dentro do perfil. `conhecidos` = ids já no radar (não relê). */
export async function coletarPortal(portal: Portal, conhecidos: Set<string>, agora: string): Promise<ResultadoPortal> {
  const hoje = agora.slice(0, 10);
  const limite = new Date(Date.parse(agora) - DIAS_NOTICIA * 86_400_000).toISOString().slice(0, 10);
  const itens = (await lerFeeds(portal))
    .filter((i) => !conhecidos.has(i.id) && i.publicado >= limite)
    .filter((i) => !portal.aceitar || portal.aceitar(i.titulo, i.categorias))
    .sort((a, b) => b.publicado.localeCompare(a.publicado))
    .slice(0, MAX_LEITURAS);

  const candidatas: Oportunidade[] = [];
  for (const i of itens) {
    const financiador = portal.linkProprio ? portal.nome : financiadorDoTitulo(i.titulo);
    const padrao =
      portal.temaPadrao && !excluido(i.titulo)
        ? { ...portal.temaPadrao, motivo: `fonte dedicada ao tema (${portal.nome}, sem IA)` }
        : null;
    const t =
      triarTexto(i.titulo, `${financiador} ${i.resumo}`) ?? padrao ?? paraOscEmGeral(`${i.titulo} ${i.resumo}`);
    if (!t) continue; // fora do perfil: nem abre a notícia
    let corpoHtml: string;
    try {
      corpoHtml = await corpoDaNoticia(portal, i);
    } catch {
      corpoHtml = i.conteudo;
    }
    const corpo = texto(corpoHtml) || i.resumo;
    const fonte = portal.linkProprio ? i.url : fonteOriginal(portal, corpoHtml);
    // O edital está no Prosas: a coleta do Prosas já traz (com título e prazo oficiais).
    if (fonte && /prosas\.com\.br/.test(fonte)) continue;

    const prazo = prazoDoTexto(`${i.titulo}. ${i.resumo} ${corpo}`, i.publicado);
    if (prazo && prazo < hoje) continue; // já encerrou

    const porProjeto = reais(semAcento(corpo).match(new RegExp(`ate\\s+${VALOR.source}`, "i")));
    const total = reais(i.titulo.match(VALOR));
    const dataBr = i.publicado.split("-").reverse().join("/");
    candidatas.push({
      id: i.id,
      titulo: i.titulo,
      financiador,
      fonte: portal.nome,
      link: fonte ?? i.url,
      tema: t.tema,
      local: portal.local ?? "",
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
        fonte ? "" : "A notícia não traz o link da fonte original: procurar o edital no site do financiador.",
        prazo ? "" : "Prazo não encontrado na notícia: confirmar no edital.",
      ].filter(Boolean),
      proximoPasso: "",
      fonteResumo: portal.linkProprio
        ? `Página do edital no site do ${portal.nome} (${dataBr})`
        : `Notícia de ${portal.nome} (${dataBr}): ${i.url}`,
      motivoTriagem: t.motivo.replace("triagem", "triagem da notícia"),
      nota: t.nota,
      excecaoPorte: null,
    });
  }
  return { fonte: portal.nome, lidos: itens.length, candidatas };
}
