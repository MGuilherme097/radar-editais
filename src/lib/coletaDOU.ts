// Diário Oficial da União, Seção 3 (avisos, editais e extratos), pelo INLABS da Imprensa Nacional.
// O INLABS exige cadastro (INLABS_EMAIL / INLABS_SENHA) e entrega um ZIP de XML por edição.
// Verificado em 30/11/2026: ~2.000 publicações e ~3 MB por dia, baixadas em menos de 1 s.
//
// Só entram AVISOS DE CHAMAMENTO PÚBLICO abertos a organizações da sociedade civil (MROSC):
// resultados, extratos, homologações, credenciamentos de empresas etc. ficam de fora.
// Depois passam pela mesma régua do perfil (triarTexto) e, na coleta, pela dos territórios.
//
// Este arquivo não importa nada do Next, para também rodar direto no Node (testes e scripts).
import { inflateRawSync } from "node:zlib";
import type { Oportunidade } from "../types/oportunidade";
import { prazoDoTexto } from "./coletaNoticias.ts";
import { triarTexto } from "./coletaProsas.ts";
import { anotarRecusa } from "./recusas.ts";

export const FONTE_DOU = "Diário Oficial da União (INLABS)";
const SITE = "https://inlabs.in.gov.br";
const AGENTE = "RadarEditais/1.0 (Instituto Anima; uso interno, 1x ao dia)";
/** Edições lidas por coleta: as mais recentes publicadas (cobre fim de semana e feriado). */
const EDICOES = 3;
/** Edição mais velha que isso não é lida (o INLABS às vezes atrasa dias). */
const DIAS = 7;

const E_CHAMAMENTO = /chamamento p[uú]blico|chamada p[uú]blica|edital de sele[cç][aã]o/i;
// "\bcitação" (citação judicial): sem o \b, "licitação" também batia e derrubava avisos de abertura.
// "Extrato do edital" é o resumo de um edital aberto; os outros extratos (termo, dispensa) ficam de fora.
const NAO_E_ABERTURA =
  /resultado|homologa|extrato(?! d[oe] edital)|inexigib|dispensa|retifica|revoga|anula|suspens|julgamento|credenciamento|convoca[cç][aã]o|impugna|recurso|cancelamento|agricultura familiar|pnae|\bcita[cç][aã]o/i;
const PARA_OSC =
  /organiza[cç](?:[aã]o|[oõ]es) da sociedade civil|\bOSCs?\b|13\.019|MROSC|termo de (?:fomento|colabora[cç][aã]o)|entidades? (?:privadas? )?sem fins lucrativos/i;

// ---------- INLABS: sessão e download ----------

class Sessao {
  private jar = new Map<string, string>();
  private cookie() {
    return [...this.jar].map(([k, v]) => `${k}=${v}`).join("; ");
  }
  /** Segue redirecionamentos guardando os cookies de cada resposta (o login depende disso). */
  async ir(url: string, init: RequestInit = {}): Promise<Response> {
    for (let i = 0; i < 6; i++) {
      const r = await fetch(url, {
        ...init,
        redirect: "manual",
        cache: "no-store",
        headers: { "user-agent": AGENTE, ...(init.headers as Record<string, string>), cookie: this.cookie() },
        signal: AbortSignal.timeout(30_000),
      });
      for (const c of r.headers.getSetCookie()) {
        const kv = c.split(";")[0];
        const k = kv.slice(0, kv.indexOf("="));
        const v = kv.slice(kv.indexOf("=") + 1);
        if (!v || v === "deleted") this.jar.delete(k);
        else this.jar.set(k, v);
      }
      const loc = r.headers.get("location");
      if (!loc) return r;
      url = new URL(loc.trim(), url).href;
      init = { headers: init.headers };
    }
    throw new Error("redirecionamentos demais");
  }
  logado() {
    return this.jar.has("inlabs_session_cookie");
  }
}

async function entrar(email: string, senha: string) {
  const s = new Sessao();
  await s.ir(`${SITE}/acessar.php`);
  await s.ir(`${SITE}/logar.php`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ email, password: senha }),
  });
  if (!s.logado()) throw new Error("login recusado (conferir INLABS_EMAIL e INLABS_SENHA)");
  return s;
}

async function html(s: Sessao, url: string) {
  const r = await s.ir(url);
  if (!r.ok) throw new Error(`HTTP ${r.status} em ${url.replace(SITE, "")}`);
  return r.text();
}

// ---------- ZIP (só o necessário: arquivos .xml, sem compressão ou "deflate") ----------

function lerZip(buf: Buffer): string[] {
  // Fim do diretório central: assinatura 0x06054b50 nos últimos ~64 KB.
  let fim = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65_557); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) { fim = i; break; }
  }
  if (fim < 0) throw new Error("ZIP do INLABS ilegível");
  const total = buf.readUInt16LE(fim + 10);
  let p = buf.readUInt32LE(fim + 16);
  const xmls: string[] = [];
  for (let n = 0; n < total; n++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) break;
    const metodo = buf.readUInt16LE(p + 10);
    const tamanho = buf.readUInt32LE(p + 20);
    const lenNome = buf.readUInt16LE(p + 28);
    const lenExtra = buf.readUInt16LE(p + 30);
    const lenComent = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const nome = buf.toString("utf8", p + 46, p + 46 + lenNome);
    p += 46 + lenNome + lenExtra + lenComent;
    if (!/\.xml$/i.test(nome)) continue;
    const ini = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    const dados = buf.subarray(ini, ini + tamanho);
    if (metodo === 0) xmls.push(dados.toString("utf8"));
    else if (metodo === 8) xmls.push(inflateRawSync(dados).toString("utf8"));
  }
  return xmls;
}

// ---------- XML de cada publicação ----------

type Materia = {
  id: string;
  tipo: string;
  orgao: string;
  publicado: string;
  link: string;
  identifica: string;
  texto: string;
};

const attr = (x: string, nome: string) =>
  x.match(new RegExp(`\\s${nome}="([^"]*)"`))?.[1]?.replace(/&amp;/g, "&").replace(/&quot;/g, '"') ?? "";
const cdata = (x: string, tag: string) =>
  x.match(new RegExp(`<${tag}>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?</${tag}>`))?.[1] ?? "";
const limpo = (h: string) =>
  h.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&[a-z]+;|&#\d+;/g, " ").replace(/\s+/g, " ").trim();

function materia(xml: string): Materia | null {
  const id = attr(xml, "idMateria");
  if (!id) return null;
  const [d, m, a] = attr(xml, "pubDate").split("/");
  return {
    id,
    tipo: attr(xml, "artType"),
    orgao: attr(xml, "artCategory"),
    publicado: a ? `${a}-${m}-${d}` : "",
    link: attr(xml, "pdfPage"),
    identifica: limpo(cdata(xml, "Identifica")),
    texto: limpo(cdata(xml, "Texto")),
  };
}

/** "Prefeituras/Estado de Goiás/Prefeitura Municipal de Formoso" -> "Prefeitura Municipal de Formoso (Goiás)". */
function financiador(orgao: string) {
  const partes = orgao.split("/").map((p) => p.trim()).filter(Boolean);
  if (partes[0] === "Prefeituras" && partes.length >= 3) {
    return `${partes[partes.length - 1]} (${partes[1].replace(/^Estado (?:de|do|da) /, "")})`;
  }
  // Órgão federal: o ministério e a unidade que publicou, sem a hierarquia toda.
  return partes.length > 2 ? `${partes[0]} — ${partes[partes.length - 1]}` : partes.join(" — ");
}

/** O objeto do chamamento; sem "Objeto:", o texto do aviso sem o título repetido. */
function objetoDe(t: string, identifica: string) {
  const m = t.match(/\bobjet(?:o|ivo)\s*(?:[:\-–]|é|consiste em)?\s*(.{20,400}?)(?:\.\s|;|$)/i);
  if (m) return m[1].trim();
  const semTitulo = identifica && t.startsWith(identifica) ? t.slice(identifica.length) : t;
  return semTitulo.trim().slice(0, 300);
}

/** Aviso de chamamento aberto a OSC? (exportada para testar com XML salvo). */
export function eChamamentoOSC(m: Pick<Materia, "tipo" | "identifica" | "texto">) {
  // O começo do texto também conta: "Aviso de Chamada Pública" às vezes é resultado ou agricultura familiar.
  const cabeca = `${m.tipo} ${m.identifica} ${m.texto.slice(0, 250)}`;
  return E_CHAMAMENTO.test(cabeca) && !NAO_E_ABERTURA.test(cabeca) && PARA_OSC.test(m.texto);
}

export function analisarXml(xmls: string[], conhecidos: Set<string>, agora: string) {
  const hoje = agora.slice(0, 10);
  const candidatas: Oportunidade[] = [];
  for (const xml of xmls) {
    const m = materia(xml);
    if (!m || conhecidos.has(`dou-${m.id}`) || !eChamamentoOSC(m)) continue;
    const objeto = objetoDe(m.texto, m.identifica);
    const quem = financiador(m.orgao);
    const t = triarTexto(`${m.identifica}: ${objeto}`, quem);
    if (!t) {
      anotarRecusa(FONTE_DOU, `${m.identifica || m.tipo}: ${objeto}`, `${m.identifica}: ${objeto}`, m.link || null);
      continue;
    }
    const prazo = m.publicado ? prazoDoTexto(m.texto, m.publicado) : null;
    if (prazo && prazo < hoje) continue;
    const federal = !m.orgao.startsWith("Prefeituras");
    candidatas.push({
      id: `dou-${m.id}`,
      titulo: `${m.identifica || m.tipo}: ${objeto.slice(0, 110)}${objeto.length > 110 ? "…" : ""}`,
      financiador: quem,
      fonte: FONTE_DOU,
      link: m.link,
      tema: t.tema,
      // Órgão federal: vale para o país todo, salvo se o texto disser o estado (a coleta confere).
      local: federal && !/Governo do Estado|Estado d[eoa] /.test(m.orgao) ? "Nacional" : "",
      tipo: "Chamamento público",
      prazo,
      inscricoesContinuas: false,
      publicado: m.publicado || null,
      coletadoEm: agora,
      valorPorProjeto: null,
      valorTotal: null,
      objetivo: m.texto.slice(0, 600),
      quemPode: "Organizações da sociedade civil (MROSC), conforme o edital.",
      contrapartida: "",
      pontosAtencao: [
        "O DOU traz só o aviso: o edital completo fica no site do órgão (endereço no texto do aviso).",
        prazo ? "" : "Prazo de inscrição não identificado no aviso: conferir no edital.",
      ].filter(Boolean),
      proximoPasso: "Abrir o aviso no DOU, achar o edital completo no site do órgão e conferir prazo, valor e documentos.",
      fonteResumo: `DOU, Seção 3, ${m.publicado.split("-").reverse().join("/")} (${m.tipo}): ${m.link}`,
      motivoTriagem: t.motivo,
      nota: t.nota,
      excecaoPorte: null,
    });
  }
  return candidatas;
}

export async function coletarDOU(conhecidos: Set<string>, agora: string) {
  const email = process.env.INLABS_EMAIL;
  const senha = process.env.INLABS_SENHA;
  if (!email || !senha) throw new Error("INLABS_EMAIL / INLABS_SENHA não configurados.");
  const s = await entrar(email, senha);

  const limite = new Date(Date.parse(agora) - DIAS * 86_400_000).toISOString().slice(0, 10);
  const datas = [...new Set((await html(s, `${SITE}/index.php`)).match(/\?p=\d{4}-\d{2}-\d{2}/g) ?? [])]
    .map((p) => p.slice(3))
    .filter((d) => d >= limite)
    .sort()
    .slice(-EDICOES);

  let lidos = 0;
  const candidatas: Oportunidade[] = [];
  const vistos = new Set(conhecidos);
  for (const d of datas) {
    // Seção 3 normal e as edições extras do dia (DO3E...), conforme a página do dia lista.
    const pagina = await html(s, `${SITE}/index.php?p=${d}`);
    const zips = [...new Set(pagina.match(new RegExp(`dl=${d}-DO3[A-Z]*\\.zip`, "g")) ?? [])].map((x) => x.slice(3));
    for (const z of zips) {
      const r = await s.ir(`${SITE}/index.php?p=${d}&dl=${z}`, { headers: { origem: "736372697074" } });
      const buf = Buffer.from(await r.arrayBuffer());
      if (buf.readUInt16LE(0) !== 0x4b50) throw new Error(`${z} não veio como ZIP`);
      const xmls = lerZip(buf);
      lidos += xmls.length;
      for (const o of analisarXml(xmls, vistos, agora)) {
        vistos.add(o.id);
        candidatas.push(o);
      }
    }
  }
  return { lidos, candidatas, edicoes: datas };
}
