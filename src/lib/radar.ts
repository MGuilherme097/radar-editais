// Regras do radar usadas no navegador e no servidor (sem acesso a disco aqui).
import type { MapaAcompanhamento, Oportunidade, Status } from "@/types/oportunidade";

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
/** Ids de fontes estruturadas oficiais (Transferegov e Diários Oficiais da União e de SP). */
const ID_OFICIAL = /^(tgov|dou|doesp)-/;

/** Notícia (ou aviso de diário oficial) sem prazo identificado sai depois disso (quase sempre já encerrou). */
const DIAS_NOTICIA_SEM_PRAZO = 45;

/** Encerrado sai do radar; só fica o que a equipe submeteu (aguardando resultado) ou aprovou. */
export function saiDoRadar(o: Oportunidade, status: Status) {
  if (status === "Submetida" || status === "Aprovada") return false;
  if (urgencia(o) === "encerrado") return true;
  // Notícia sem prazo e sem ninguém acompanhando: sai depois de 45 dias.
  const dias = diasAte(o.publicado);
  return (ID_NOTICIA.test(o.id) || /^(dou|doesp)-/.test(o.id)) && !o.prazo && status === "Nova" && dias != null && dias < -DIAS_NOTICIA_SEM_PRAZO;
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

/** Mesmo prazo e títulos quase iguais (ex.: "BNDES Periferias em Rede (6º ciclo)" no radar e no Prosas). */
export function mesmoEdital(a: Oportunidade, b: Oportunidade): boolean {
  if (a.id === b.id) return false;
  // Duas notícias (ou notícia e cadastro) apontando para a mesma página de edital.
  if (a.link && a.link === b.link && !/^https?:\/\/[^/]+\/?$/.test(a.link) && !/transferegov/.test(a.link)) return true;
  if ((a.prazo ?? "").slice(0, 10) !== (b.prazo ?? "").slice(0, 10)) return false;
  // Duas entradas da mesma fonte são editais distintos para ela (ex.: dois fomentos com o mesmo nome).
  if (/prosas/i.test(a.fonte) && /prosas/i.test(b.fonte)) return false;
  const pa = palavras(a.titulo);
  const pb = palavras(b.titulo);
  // "Lote 1" x "Lote 2", "6º ciclo" x "7º ciclo": números diferentes = editais diferentes.
  if (pa.numeros.size && pb.numeros.size && ![...pa.numeros].every((n) => pb.numeros.has(n))) return false;
  const comuns = [...pa.termos].filter((p) => pb.termos.has(p)).length;
  const menor = Math.min(pa.termos.size, pb.termos.size);
  return comuns >= 3 && comuns / menor >= 0.8 && (a.prazo != null || comuns / menor === 1);
}

/** Qual das duas cópias fica: a que a equipe já acompanha, depois a cadastrada à mão, depois a mais antiga. */
function peso(o: Oportunidade, acomp: MapaAcompanhamento) {
  // Cadastrada à mão > fonte oficial (Transferegov) > notícia (traz link da fonte e resumo) > Prosas.
  const fonte = o.id.startsWith("prosas-") ? 0 : ID_NOTICIA.test(o.id) ? 1 : ID_OFICIAL.test(o.id) ? 1.5 : 2;
  return (acomp[o.id] ? 4 : 0) + fonte;
}

/** Ids que são cópia de outra oportunidade da lista (e podem sair). */
export function duplicadas(lista: Oportunidade[], acomp: MapaAcompanhamento): Set<string> {
  const sair = new Set<string>();
  for (let i = 0; i < lista.length; i++) {
    for (let j = i + 1; j < lista.length; j++) {
      const a = lista[i];
      const b = lista[j];
      if (sair.has(a.id) || sair.has(b.id) || (acomp[a.id] && acomp[b.id]) || !mesmoEdital(a, b)) continue;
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
