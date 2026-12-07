// Contas do dashboard e regra única de "o que aparece no radar". Só servidor (usa a tabela de municípios).
import { lerAcompanhamento, lerDescartes, lerHistorico, lerOportunidades, lerPares, lerUltimaColeta } from "@/lib/armazenamento";
import { chavePar, diasAte, duplicadas, mesmoEdital, saiDoRadar, statusDe } from "@/lib/radar";
import { comLugar, foraDoTerritorio, lugarDe } from "@/lib/territorio";
import { ESTADOS_ATUACAO } from "@/lib/estadosAtuacao";
import {
  STATUS,
  type Descarte,
  type MapaAcompanhamento,
  type MapaPares,
  type Oportunidade,
  type Resumo,
  type Status,
} from "@/types/oportunidade";

/** Abertos e no território (antes de tirar as cópias). */
function abertasNoTerritorio(todas: Oportunidade[], acomp: MapaAcompanhamento) {
  return todas.filter((o) => {
    const st = statusDe(acomp, o.id);
    return !saiDoRadar(o, st) && !(st === "Nova" && foraDoTerritorio(o));
  });
}

/** O que aparece hoje na Central de editais: aberto, no território e sem cópias (regras + decisões da equipe). */
export function noRadar(todas: Oportunidade[], acomp: MapaAcompanhamento, pares: MapaPares = {}) {
  const abertas = abertasNoTerritorio(todas, acomp);
  const copias = duplicadas(abertas, acomp, pares);
  return abertas.filter((o) => !copias.has(o.id)).map(comLugar);
}

/** Outra fonte do mesmo edital, mostrada na página dele. */
export type OutraFonte = {
  id: string;
  titulo: string;
  fonte: string;
  link: string;
  /** "equipe" = a equipe confirmou; "regra" = juntado automaticamente (número do edital, link ou título). */
  por: "equipe" | "regra";
};

/**
 * Cópias de um edital: as que ainda estão na lista (juntadas pela regra ou pela equipe) e as confirmadas pela
 * equipe que já saíram da lista (o par guarda título, fonte e link).
 */
export function outrasFontes(o: Oportunidade, todas: Oportunidade[], pares: MapaPares): OutraFonte[] {
  const saida = new Map<string, OutraFonte>();
  for (const x of todas) {
    if (x.id === o.id || !mesmoEdital(o, x, pares)) continue;
    const decidido = pares[chavePar(o.id, x.id)]?.mesmo;
    saida.set(x.id, { id: x.id, titulo: x.titulo, fonte: x.fonte, link: x.link, por: decidido ? "equipe" : "regra" });
  }
  for (const p of Object.values(pares)) {
    if (!p.mesmo || (p.a !== o.id && p.b !== o.id)) continue;
    const outro = p.a === o.id ? { id: p.b, titulo: p.tituloB, fonte: p.fonteB, link: p.linkB } : { id: p.a, titulo: p.tituloA, fonte: p.fonteA, link: p.linkA };
    saida.set(outro.id, { ...outro, por: "equipe" });
  }
  return [...saida.values()];
}

/** Editais diferentes que a equipe marcou como "não é cópia" deste. */
export function marcadosDiferentes(o: Oportunidade, pares: MapaPares) {
  return Object.values(pares)
    .filter((p) => !p.mesmo && (p.a === o.id || p.b === o.id))
    .map((p) => (p.a === o.id ? { id: p.b, titulo: p.tituloB, fonte: p.fonteB } : { id: p.a, titulo: p.tituloA, fonte: p.fonteA }));
}

export type Barra = { rotulo: string; valor: number };

const contar = (itens: string[], ordem?: string[]): Barra[] => {
  const m = new Map<string, number>();
  for (const i of itens) m.set(i, (m.get(i) ?? 0) + 1);
  const lista = [...m].map(([rotulo, valor]) => ({ rotulo, valor }));
  return ordem
    ? ordem.map((r) => ({ rotulo: r, valor: m.get(r) ?? 0 }))
    : lista.sort((a, b) => b.valor - a.valor || a.rotulo.localeCompare(b.rotulo));
};

/** Muitas fontes pequenas: as 7 maiores e "Outras fontes". */
function comOutros(barras: Barra[], max = 7): Barra[] {
  if (barras.length <= max + 1) return barras;
  const resto = barras.slice(max).reduce((s, b) => s + b.valor, 0);
  return [...barras.slice(0, max), { rotulo: "Outras fontes", valor: resto }];
}

const anoDe = (r: Pick<Resumo, "publicado" | "coletadoEm">) => (r.publicado ?? r.coletadoEm).slice(0, 4);

const estadoDe = (r: Resumo) => {
  const l = lugarDe(r);
  const uf = l.ufs.find((u) => ESTADOS_ATUACAO.some((e) => e.uf === u));
  return uf ? ESTADOS_ATUACAO.find((e) => e.uf === uf)!.nome : "Nacional ou sem estado";
};

const FAIXAS_PRAZO = ["Menos de 20 dias", "20 a 29 dias", "30 a 59 dias", "60 dias ou mais", "Contínuo ou sem data"];
function faixaPrazo(o: Oportunidade) {
  const d = diasAte(o.prazo);
  if (d == null) return FAIXAS_PRAZO[4];
  if (d < 20) return FAIXAS_PRAZO[0];
  if (d < 30) return FAIXAS_PRAZO[1];
  if (d < 60) return FAIXAS_PRAZO[2];
  return FAIXAS_PRAZO[3];
}

/** Status que contam como "a equipe enviou a proposta". */
const SUBMETIDOS: Status[] = ["Submetida", "Aprovada", "Não aprovada"];

export type Aprovado = { id: string; titulo: string; financiador: string; valor: number | null; em: string; noRadar: boolean };
export type LinhaAno = { ano: string; prospectados: number; submetidos: number; aprovados: number; captado: number };

export function dadosDashboard(
  todas: Oportunidade[],
  historico: Resumo[],
  descartes: Descarte[],
  acomp: MapaAcompanhamento,
  pares: MapaPares = {},
) {
  const abertas = noRadar(todas, acomp, pares);

  // Universo de prospectados: histórico + lista atual + cópias guardadas nos descartes.
  const porId = new Map<string, Resumo>();
  for (const d of descartes) {
    porId.set(d.oportunidadeId, {
      id: d.oportunidadeId, titulo: d.titulo, financiador: d.financiador, fonte: d.fonte, link: d.link,
      tema: d.tema, local: d.local, tipo: "", prazo: d.prazo, publicado: null, coletadoEm: d.em,
      valorPorProjeto: d.valorPorProjeto, valorTotal: d.valorTotal, nota: d.nota,
    });
  }
  for (const r of historico) porId.set(r.id, r);
  for (const o of todas) porId.set(o.id, o);
  // Mesmas regras do radar: fora do território (sem ninguém mexer) e cópias de outra fonte não contam.
  const comoOportunidade = (r: Resumo) =>
    ({ ...r, inscricoesContinuas: false, objetivo: "", quemPode: "", contrapartida: "", pontosAtencao: [],
      proximoPasso: "", fonteResumo: "", motivoTriagem: "", excecaoPorte: null }) as Oportunidade;
  const candidatos = [...porId.values()].filter((r) => statusDe(acomp, r.id) !== "Nova" || !foraDoTerritorio(r));
  const copias = duplicadas(candidatos.map(comoOportunidade), acomp, pares);
  const prospectados = candidatos.filter((r) => !copias.has(r.id));

  // Status: vale o acompanhamento da equipe, mesmo de editais que já não estão em lista nenhuma.
  const statusDosProspectados = prospectados.map((r) => statusDe(acomp, r.id));
  const semCadastro = Object.entries(acomp).filter(([id]) => !porId.has(id));
  const todosStatus = [...statusDosProspectados, ...semCadastro.map(([, a]) => a.status)];
  const porStatus = contar(todosStatus, [...STATUS]);
  const n = (s: Status) => porStatus.find((b) => b.rotulo === s)?.valor ?? 0;

  const aprovados: Aprovado[] = Object.entries(acomp)
    .filter(([, a]) => a.status === "Aprovada")
    .map(([id, a]) => ({
      id,
      titulo: porId.get(id)?.titulo ?? id,
      financiador: porId.get(id)?.financiador ?? "",
      valor: a.valorCaptado ?? null,
      em: a.em,
      noRadar: todas.some((o) => o.id === id),
    }))
    .sort((a, b) => b.em.localeCompare(a.em));

  const captado = aprovados.reduce((s, a) => s + (a.valor ?? 0), 0);
  const submetidos = SUBMETIDOS.reduce((s, st) => s + n(st), 0);
  const comResultado = n("Aprovada") + n("Não aprovada");

  // Por ano do edital (publicação; sem data, ano em que entrou no radar).
  const anos = new Map<string, LinhaAno>();
  const linha = (ano: string) => {
    if (!anos.has(ano)) anos.set(ano, { ano, prospectados: 0, submetidos: 0, aprovados: 0, captado: 0 });
    return anos.get(ano)!;
  };
  for (const r of prospectados) {
    const l = linha(anoDe(r));
    l.prospectados++;
    const a = acomp[r.id];
    if (a && SUBMETIDOS.includes(a.status)) l.submetidos++;
    if (a?.status === "Aprovada") {
      l.aprovados++;
      l.captado += a.valorCaptado ?? 0;
    }
  }
  const porAno = [...anos.values()].sort((a, b) => a.ano.localeCompare(b.ano));

  const semana = abertas.filter((o) => (diasAte(o.coletadoEm) ?? -99) >= -7).length;

  return {
    radar: {
      abertas: abertas.length,
      novasSemana: semana,
      prazoCurto: abertas.filter((o) => { const d = diasAte(o.prazo); return d != null && d < 20; }).length,
      comValor: abertas.filter((o) => o.valorPorProjeto || o.valorTotal).length,
      porTema: contar(abertas.map((o) => o.tema || "Sem tema")),
      porEstado: contar(abertas.map(estadoDe), [...ESTADOS_ATUACAO.map((e) => e.nome), "Nacional ou sem estado"]),
      porPrazo: contar(abertas.map(faixaPrazo), FAIXAS_PRAZO),
      porFonte: comOutros(contar(abertas.map((o) => o.fonte.split(" — ")[0]))),
    },
    porAno,
    gestao: {
      prospectados: prospectados.length + semCadastro.length,
      trabalhados: todosStatus.filter((s) => s !== "Nova").length,
      descartados: n("Descartada"),
      submetidos,
      aprovados: n("Aprovada"),
      naoAprovados: n("Não aprovada"),
      taxa: comResultado ? n("Aprovada") / comResultado : null,
      captado,
      aprovadosSemValor: aprovados.filter((a) => a.valor == null).length,
      porStatus,
      listaAprovados: aprovados,
    },
  };
}

/** Lê tudo do armazenamento e calcula o dashboard (usado pelas três telas do Dashboard). */
export async function carregarDashboard() {
  const [todas, historico, descartes, acomp, coleta, pares] = await Promise.all([
    lerOportunidades(),
    lerHistorico(),
    lerDescartes(),
    lerAcompanhamento(),
    lerUltimaColeta(),
    lerPares(),
  ]);
  return { ...dadosDashboard(todas, historico, descartes, acomp, pares), coleta };
}
