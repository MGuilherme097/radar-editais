// Regras do radar usadas no navegador e no servidor (sem acesso a disco aqui).
import type { MapaAcompanhamento, MapaPares, Oportunidade, Status } from "@/types/oportunidade";

/** Propostas que o Instituto já decidiu construir: ficam numa seção própria no topo. */
export const EM_ANDAMENTO: Status[] = ["Em aprovação interna", "Em elaboração", "Submetida", "Aprovada"];

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

/**
 * Edital lido de verdade na fonte original (ficha da equipe ou do Claude), não só coletado de um portal.
 * As notícias e o Transferegov também preenchem fonteResumo ("Página do edital no site…"), mas isso é só
 * a origem do link: não protege a nota nem tira o edital da triagem (bug achado em 23/11/2026).
 */
export function lidoNaFonte(o: Pick<Oportunidade, "fonteResumo" | "origem" | "matrizSugerida">): boolean {
  return o.origem === "equipe" || o.matrizSugerida != null || /^lido na fonte/i.test(o.fonteResumo ?? "");
}

export function statusDe(acomp: MapaAcompanhamento, id: string): Status {
  return acomp[id]?.status ?? "Nova";
}

/** Dias corridos de hoje até a data (negativo = já passou). */
export function diasAte(iso: string | null): number | null {
  if (!iso) return null;
  const [a, m, d] = iso.slice(0, 10).split("-").map(Number);
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  return Math.round((new Date(a, m - 1, d).getTime() - hoje.getTime()) / 86_400_000);
}

/** Entrou no radar pela coleta automática há até 3 dias. */
export function recemColetado(o: { coletadoEm: string }) {
  const dias = diasAte(o.coletadoEm);
  return dias != null && dias >= -3;
}

export const dataBr = (iso: string | null | undefined) =>
  iso ? iso.slice(0, 10).split("-").reverse().join("/") : "";

export const mesCurto = (iso: string) => MESES[Number(iso.slice(5, 7)) - 1];

export const reais = (v: number) =>
  "R$ " + v.toLocaleString("pt-BR", { maximumFractionDigits: 0 });

export function textoValor(o: Oportunidade): string | null {
  if (o.valorPorProjeto && o.valorTotal)
    return `até ${reais(o.valorPorProjeto)} por projeto (total ${reais(o.valorTotal)})`;
  if (o.valorPorProjeto) return `até ${reais(o.valorPorProjeto)} por projeto`;
  if (o.valorTotal) return `${reais(o.valorTotal)} (valor citado)`;
  return null;
}

export type Urgencia = "urgente" | "breve" | "longe" | "encerrado" | "sem-data";

/** Com antecedência mínima de 15 dias na triagem, "urgente" é até 20 dias e "breve" até 30. */
export function urgencia(o: Oportunidade): Urgencia {
  const dias = diasAte(o.prazo);
  if (dias == null) return "sem-data";
  if (dias < 0) return "encerrado";
  if (dias <= 20) return "urgente";
  if (dias <= 30) return "breve";
  return "longe";
}

export function textoFaltam(o: Oportunidade): string {
  const dias = diasAte(o.prazo);
  if (dias == null) return o.inscricoesContinuas ? "Fluxo contínuo" : "Sem data";
  if (dias < 0) return "Encerrado";
  if (dias === 0) return "Encerra hoje";
  if (dias === 1) return "Falta 1 dia";
  return `Faltam ${dias} dias`;
}

export const ehEducacao = (tema: string) => /educa/i.test(tema);

export function proximoPasso(o: Oportunidade): string {
  if (o.proximoPasso) return o.proximoPasso;
  return /prosas/i.test(o.fonte)
    ? "Abrir o edital no Prosas (exige login) e ler o regulamento."
    : "Abrir a publicação e ler o edital completo.";
}

/** Prazo mais próximo primeiro; sem data vai para o fim, em ordem alfabética. */
export function ordenar(a: Oportunidade, b: Oportunidade): number {
  const da = diasAte(a.prazo);
  const db = diasAte(b.prazo);
  if (da == null && db == null) return a.titulo.localeCompare(b.titulo);
  if (da == null) return 1;
  if (db == null) return -1;
  return da - db;
}

/** Menos que isso não dá tempo de montar uma proposta: vai para a seção "Prazo curto". */
export const DIAS_MINIMOS = 20;

export const prazoCurto = (o: Oportunidade) => {
  const dias = diasAte(o.prazo);
  return dias != null && dias < DIAS_MINIMOS;
};

/** Ids das notícias de portais (prefixos de PORTAIS em lib/coletaNoticias.ts: manter iguais). */
const ID_NOTICIA = /^(obs3|abcr|filan|itau|gife|cmdcassa|sempre|cemig|feac|tide|sabin|pbh)-/;
/** Ids de fontes estruturadas oficiais (Transferegov e Diários Oficiais da União, do Estado e da Cidade de SP). */
const ID_OFICIAL = /^(tgov|dou|doesp|domsp)-/;

/** Notícia (ou aviso de diário oficial) sem prazo identificado sai depois disso (quase sempre já encerrou). */
const DIAS_NOTICIA_SEM_PRAZO = 45;

/** Encerrado sai do radar; só fica o que a equipe submeteu (aguardando resultado) ou aprovou. */
export function saiDoRadar(o: Oportunidade, status: Status) {
  if (status === "Submetida" || status === "Aprovada") return false;
  if (urgencia(o) === "encerrado") return true;
  // Notícia sem prazo e sem ninguém acompanhando: sai depois de 45 dias.
  const dias = diasAte(o.publicado);
  return (ID_NOTICIA.test(o.id) || /^(dou|doesp|domsp)-/.test(o.id)) && !o.prazo && status === "Nova" && dias != null && dias < -DIAS_NOTICIA_SEM_PRAZO;
}

// ---------- Duplicatas (o mesmo edital vindo de fontes diferentes) ----------

/** Palavras que não ajudam a distinguir editais ("BRASIL - CHAMADA - ..."). */
const GENERICAS = new Set([
  "brasil", "nacional", "chamada", "chamamento", "publica", "publico", "edital", "editais", "ciclo", "selecao",
  "programa", "premio", "premiacao", "fomento", "para", "com", "dos", "das", "del", "nos", "nas",
]);

function palavras(titulo: string) {
  const txt = titulo.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/(\d+)\s*[ºo°]/g, "$1");
  const todas = txt.match(/[a-z0-9]+/g) ?? [];
  const numeros = new Set(todas.filter((p) => /^\d+$/.test(p) && !/^(19|20)\d\d$/.test(p))); // sem anos
  const termos = new Set(todas.filter((p) => !/^\d+$/.test(p) && p.length >= 3 && !GENERICAS.has(p)));
  return { numeros, termos };
}

// ---------- Identidade do edital (camada 2) ----------
// O número oficial vale mais que o título: o mesmo edital tem títulos bem diferentes em cada fonte
// ("Edital de Chamamento Público nº 001/CMDCA-SP/2026" no diário, "Edital Temático FUMCAD 2026" no Prosas).

/** "001/CMDCA-SP/2026", "7/SME/2026", "02/2026/SMC/ALDIRBLANC/CICLO2": número + partes separadas por barra. */
const NUMERO_EDITAL = /\b(\d{1,4})((?:\s?\/\s?[A-Za-zÀ-ú0-9][\w.\-À-ú]*){2,5})/g;
/** "nº 2/2026", "02/2026": só número e ano, sem sigla do órgão. */
const NUMERO_EDITAL_CURTO = /\b(\d{1,4})\s?\/\s?((?:19|20)\d\d)\b(?!\s?\/)/g;
/** Logo antes do número tem de falar do edital (e não de um termo de colaboração ou contrato citado). */
const CONTEXTO_EDITAL = /(edital|chamamento|chamada|sele[çc][ãa]o)[^.;]{0,45}$/i;
const CONTEXTO_OUTRO = /(termo de (colabora|fomento)|\bTC\b|\bTF\b|contrato|conv[êe]nio|portaria|lei|decreto|resolu[çc][ãa]o)[^.;]{0,15}$/i;
/** Processo SEI da Prefeitura de SP: "6074.2025/0005115-0". */
const PROCESSO_SEI = /\b(\d{4}\.\d{4}\/\d{7}-\d)\b/g;

const semAcento = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Chaves que identificam o edital ("ed:1/cmdcasp/2026", "sei:6074.2025/0005115-0"). Só título e começo do texto. */
export function identidades(o: Pick<Oportunidade, "titulo" | "objetivo">): string[] {
  const texto = `${o.titulo} · ${(o.objetivo ?? "").slice(0, 400)}`;
  const chaves = new Set<string>();
  for (const m of texto.matchAll(NUMERO_EDITAL)) {
    const antes = texto.slice(Math.max(0, m.index - 60), m.index);
    if (!CONTEXTO_EDITAL.test(antes) || CONTEXTO_OUTRO.test(antes)) continue;
    const partes = m[2].split("/").map((p) => semAcento(p).replace(/[^a-z0-9]/g, "")).filter(Boolean);
    const ano = partes.find((p) => /^(19|20)\d\d$/.test(p));
    const siglas = partes.filter((p) => p !== ano && /[a-z]/.test(p));
    // Sem ano ou sem sigla do órgão ("nº 002/2026") há muitos iguais em municípios diferentes: não identifica.
    if (!ano || !siglas.length) continue;
    chaves.add(`ed:${Number(m[1])}/${siglas.join("")}/${ano}`);
  }
  for (const m of texto.matchAll(PROCESSO_SEI)) chaves.add(`sei:${m[1]}`);
  return [...chaves];
}

/**
 * Números de edital sem sigla ("2/2026"). Não identificam o edital sozinhos (vários municípios têm o seu
 * "Chamamento 2/2026"), mas com o mesmo local são indício para "Possíveis cópias".
 */
function numerosCurtos(o: Pick<Oportunidade, "titulo" | "objetivo">): Set<string> {
  const texto = `${o.titulo} · ${(o.objetivo ?? "").slice(0, 400)}`;
  const curtos = new Set<string>();
  for (const m of texto.matchAll(NUMERO_EDITAL_CURTO)) {
    const antes = texto.slice(Math.max(0, m.index - 60), m.index);
    if (CONTEXTO_EDITAL.test(antes) && !CONTEXTO_OUTRO.test(antes)) curtos.add(`${Number(m[1])}/${m[2]}`);
  }
  return curtos;
}

// Cache por objeto: duplicadas() compara todos os pares (o dashboard passa centenas de editais).
const cacheIdent = new WeakMap<object, string[]>();
const cachePalavras = new WeakMap<object, ReturnType<typeof palavras>>();
const identDe = (o: Oportunidade) => cacheIdent.get(o) ?? (cacheIdent.set(o, identidades(o)), cacheIdent.get(o)!);
const cacheCurtos = new WeakMap<object, Set<string>>();
const curtosDe = (o: Oportunidade) =>
  cacheCurtos.get(o) ?? (cacheCurtos.set(o, numerosCurtos(o)), cacheCurtos.get(o)!);
const palavrasDe = (o: Oportunidade) =>
  cachePalavras.get(o) ?? (cachePalavras.set(o, palavras(o.titulo)), cachePalavras.get(o)!);

// ---------- Decisões da equipe (camada 4) ----------

/** Chave do par, igual nos dois sentidos. */
export const chavePar = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);

/** Semelhança dos títulos (0 a 1) e quantas palavras em comum. */
function semelhanca(a: Oportunidade, b: Oportunidade, zerosIguais = false) {
  const pa = palavrasDe(a);
  const pb = palavrasDe(b);
  const comuns = [...pa.termos].filter((p) => pb.termos.has(p)).length;
  const menor = Math.min(pa.termos.size, pb.termos.size);
  // Nos avisos, "02" e "2" são o mesmo número; na junção automática a comparação segue literal.
  const num = (s: Set<string>) => (zerosIguais ? new Set([...s].map((n) => String(Number(n)))) : s);
  const na = num(pa.numeros);
  const nb = num(pb.numeros);
  const numerosBatem = !(na.size && nb.size && ![...na].every((n) => nb.has(n)));
  return { comuns, razao: menor ? comuns / menor : 0, numerosBatem };
}

/**
 * Mesmo edital? Em ordem: decisão da equipe > identidade (número do edital ou processo) > mesmo link >
 * mesmo prazo e títulos quase iguais (ex.: "BNDES Periferias em Rede (6º ciclo)" no radar e no Prosas).
 */
export function mesmoEdital(a: Oportunidade, b: Oportunidade, pares: MapaPares = {}): boolean {
  if (a.id === b.id) return false;
  const decisao = pares[chavePar(a.id, b.id)];
  if (decisao) return decisao.mesmo;
  const ia = identDe(a);
  const ib = identDe(b);
  if (ia.some((k) => ib.includes(k))) return true;
  // Os dois têm número de edital e nenhum bate: são editais diferentes, por mais parecido que seja o título.
  const editaisA = ia.filter((k) => k.startsWith("ed:"));
  const editaisB = ib.filter((k) => k.startsWith("ed:"));
  if (editaisA.length && editaisB.length) return false;
  // Duas notícias (ou notícia e cadastro) apontando para a mesma página de edital.
  if (a.link && a.link === b.link && !/^https?:\/\/[^/]+\/?$/.test(a.link) && !/transferegov/.test(a.link)) return true;
  if ((a.prazo ?? "").slice(0, 10) !== (b.prazo ?? "").slice(0, 10)) return false;
  // Duas entradas da mesma fonte são editais distintos para ela (ex.: dois fomentos com o mesmo nome).
  if (/prosas/i.test(a.fonte) && /prosas/i.test(b.fonte)) return false;
  // "Lote 1" x "Lote 2", "6º ciclo" x "7º ciclo": números diferentes = editais diferentes.
  const s = semelhanca(a, b);
  if (!s.numerosBatem) return false;
  return s.comuns >= 3 && s.razao >= 0.8 && (a.prazo != null || s.razao === 1);
}

export type PossivelCopia = { a: Oportunidade; b: Oportunidade; motivo: string };

/**
 * Pares parecidos que a regra automática não juntou, para a equipe decidir com um clique.
 * Ficam de fora os já decididos e os que têm números de edital diferentes.
 * Princípio: na dúvida, avisa (quem decide é a equipe); só a junção automática é rígida.
 */
export function possiveisCopias(lista: Oportunidade[], pares: MapaPares = {}, max = 12): PossivelCopia[] {
  const achados: (PossivelCopia & { peso: number })[] = [];
  for (let i = 0; i < lista.length; i++) {
    for (let j = i + 1; j < lista.length; j++) {
      const a = lista[i];
      const b = lista[j];
      if (pares[chavePar(a.id, b.id)] || mesmoEdital(a, b, pares)) continue;
      // Mesmo número de edital sem sigla ("2/2026") e mesmo local: indício forte, vale até dentro da mesma fonte.
      const local = semAcento(a.local ?? "").trim();
      const mesmoLocal = local !== "" && local === semAcento(b.local ?? "").trim();
      const numero = mesmoLocal ? [...curtosDe(a)].find((n) => curtosDe(b).has(n)) : undefined;
      if (numero) {
        achados.push({ a, b, motivo: `mesmo nº de edital (${numero}) e mesmo local`, peso: 2 });
        continue;
      }
      // Mesma fonte: títulos padronizados que só mudam a cidade ("Chancela de Projetos - CMDPI Barrocas" x
      // "... Teofilândia") não são cópia; repetição dentro de uma fonte é defeito da fonte, corrigido no coletor.
      if (a.fonte === b.fonte) continue;
      const editaisA = identDe(a).filter((k) => k.startsWith("ed:"));
      const editaisB = identDe(b).filter((k) => k.startsWith("ed:"));
      if (editaisA.length && editaisB.length) continue;
      const s = semelhanca(a, b, true);
      if (!s.numerosBatem) continue;
      const mesmoPrazo = a.prazo != null && a.prazo.slice(0, 10) === (b.prazo ?? "").slice(0, 10);
      const mesmoFinanciador = a.financiador && semAcento(a.financiador) === semAcento(b.financiador ?? "");
      let motivo = "";
      if (mesmoPrazo && s.comuns >= 3 && s.razao >= 0.6) motivo = "títulos parecidos e mesmo prazo";
      // Prazo diferente (ou ausente numa das fontes): só com título bem parecido.
      else if (!mesmoPrazo && s.comuns >= 3 && s.razao >= 0.75) motivo = "títulos bem parecidos, prazos diferentes";
      else if (mesmoPrazo && s.comuns >= 2 && s.razao >= 0.4) motivo = "mesmo prazo e títulos com palavras em comum";
      else if (mesmoPrazo && mesmoFinanciador) motivo = "mesmo financiador e mesmo prazo";
      if (motivo) achados.push({ a, b, motivo, peso: s.razao + (mesmoPrazo ? 0.5 : 0) + (mesmoFinanciador ? 0.3 : 0) });
    }
  }
  return achados
    .sort((x, y) => y.peso - x.peso)
    .slice(0, max)
    .map(({ a, b, motivo }) => ({ a, b, motivo }));
}

/** Qual das duas cópias fica: a que a equipe já acompanha, depois a cadastrada à mão, depois a mais antiga. */
function peso(o: Oportunidade, acomp: MapaAcompanhamento) {
  // Cadastrada à mão > fonte oficial (Transferegov) > notícia (traz link da fonte e resumo) > Prosas.
  const fonte = o.id.startsWith("prosas-") ? 0 : ID_NOTICIA.test(o.id) ? 1 : ID_OFICIAL.test(o.id) ? 1.5 : 2;
  return (acomp[o.id] ? 4 : 0) + fonte;
}

/** Ids que são cópia de outra oportunidade da lista (e podem sair). */
export function duplicadas(lista: Oportunidade[], acomp: MapaAcompanhamento, pares: MapaPares = {}): Set<string> {
  const sair = new Set<string>();
  for (let i = 0; i < lista.length; i++) {
    for (let j = i + 1; j < lista.length; j++) {
      const a = lista[i];
      const b = lista[j];
      // Os dois já acompanhados pela equipe: nenhum some sozinho (perderia status, matriz ou cronograma).
      if (sair.has(a.id) || sair.has(b.id) || (acomp[a.id] && acomp[b.id]) || !mesmoEdital(a, b, pares)) continue;
      const pa = peso(a, acomp);
      const pb = peso(b, acomp);
      sair.add(pb > pa ? a.id : b.id); // empate: fica a que entrou primeiro
    }
  }
  return sair;
}

// ---------- Fonte (de onde o edital veio), agrupada para o filtro ----------

/** Grupos de fonte, na ordem em que aparecem no filtro. */
export const GRUPOS_FONTE = [
  "DOU",
  "DOE (diário estadual)",
  "DOM e prefeituras",
  "Transferegov",
  "Prosas",
  "Portais e financiadores",
  "Cadastro da equipe",
] as const;
export type GrupoFonte = (typeof GRUPOS_FONTE)[number];

export function grupoFonte(o: Pick<Oportunidade, "id" | "fonte" | "origem">): GrupoFonte {
  const f = o.fonte ?? "";
  if (o.origem === "equipe") return "Cadastro da equipe";
  if (o.id.startsWith("dou-") || /Diário Oficial da União/i.test(f)) return "DOU";
  if (o.id.startsWith("doesp-") || /Diário Oficial do Estado|\bDOE\b/i.test(f)) return "DOE (diário estadual)";
  if (/^(dom|pbh|cmdcassa|sempre)-/.test(o.id) || /Diário Oficial (do Município|da Cidade)|\bDOM\b|Prefeitura|CMDCA/i.test(f))
    return "DOM e prefeituras";
  if (o.id.startsWith("tgov-") || /transferegov/i.test(f)) return "Transferegov";
  if (o.id.startsWith("prosas-") || /prosas/i.test(f)) return "Prosas";
  return "Portais e financiadores";
}

export type Filtros = {
  busca: string;
  /** Grupo de fonte (GRUPOS_FONTE); vazio = todas. */
  fonte: "" | GrupoFonte;
  tema: string;
  /** "20" = de 20 a 29 dias (logo cruza os 20); "30" = de 30 a 39 dias (logo cruza os 30). */
  prazo: "" | "20" | "30" | "continuo";
  /** Sigla do estado, ou "nacional" = nacional ou sem estado identificado. */
  estado: string;
  status: "" | Status;
  mostrarDescartadas: boolean;
};

export const FILTROS_INICIAIS: Filtros = {
  busca: "",
  fonte: "",
  tema: "",
  prazo: "",
  estado: "",
  status: "",
  mostrarDescartadas: false,
};

export function filtrar(lista: Oportunidade[], acomp: MapaAcompanhamento, f: Filtros) {
  const busca = f.busca.trim().toLowerCase();
  return lista.filter((o) => {
    const st = statusDe(acomp, o.id);
    if (!f.mostrarDescartadas && st === "Descartada" && f.status !== "Descartada") return false;
    if (f.status && st !== f.status) return false;
    if (f.tema && o.tema !== f.tema) return false;
    if (f.fonte && grupoFonte(o) !== f.fonte) return false;
    const ufs = o.ufs ?? [];
    if (f.estado === "nacional" ? ufs.length > 0 : f.estado && !ufs.includes(f.estado)) return false;
    const dias = diasAte(o.prazo);
    if (f.prazo === "continuo" && dias != null) return false;
    if (f.prazo && f.prazo !== "continuo") {
      const de = Number(f.prazo);
      if (dias == null || dias < de || dias >= de + 10) return false;
    }
    if (busca && ![o.titulo, o.financiador, o.local, o.objetivo, o.fonte].join(" ").toLowerCase().includes(busca))
      return false;
    return true;
  });
}

/** Iniciais do financiador para o "selo" no lugar do logo (não temos logos na coleta). */
export function iniciais(nome: string): string {
  const palavras = nome
    .split(/[\s/—-]+/)
    .filter((p) => p.length > 2 && !/^(de|da|do|das|dos|para)$/i.test(p));
  return (palavras[0]?.[0] ?? "?").toUpperCase() + (palavras[1]?.[0] ?? "").toUpperCase();
}
