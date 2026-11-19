// Cronograma das propostas (fase 2, entrega 2, 19/11/2026). Cada proposta em preparação ganha etapas com
// data, contadas para trás a partir do prazo (com folga), marcadas como eliminatórias (se faltar, a proposta
// cai) ou de nota (aumentam a chance). O esforço (leve/média/pesada) serve para achar semanas em que várias
// frentes disputam a equipe. Sem nomes de pessoas e sem chance de aprovação chutada (decisão da equipe).
// Roda no navegador e no servidor (sem acesso a disco).
import type { Modalidade } from "./matriz.ts";

export type TipoEtapa = "eliminatoria" | "nota";
export type Esforco = "leve" | "media" | "pesada";

export type Etapa = {
  id: string;
  nome: string;
  tipo: TipoEtapa;
  esforco: Esforco;
  /** AAAA-MM-DD */
  ate: string;
  feita?: boolean;
};

export const TIPOS: Record<TipoEtapa, { nome: string; curto: string; dica: string }> = {
  eliminatoria: {
    nome: "Eliminatória",
    curto: "⛔",
    dica: "Se faltar, a proposta é desclassificada: documentos, ofícios, anexos, elegibilidade.",
  },
  nota: { nome: "Melhora a nota", curto: "⭐", dica: "Aumenta a chance de aprovação: qualidade do texto, parcerias, revisão." },
};

export const ESFORCOS: Record<Esforco, { nome: string; peso: number }> = {
  leve: { nome: "Leve", peso: 1 },
  media: { nome: "Média", peso: 2 },
  pesada: { nome: "Pesada", peso: 3 },
};

/** Dias entre a submissão interna e o prazo oficial: não deixar para o último dia. */
export const FOLGA_DIAS = 2;

/** Sem prazo (fluxo contínuo), o cronograma-modelo mira daqui a tantos dias. */
const ALVO_SEM_PRAZO = 30;

const iso = (x: Date) =>
  `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;

export function somarDias(data: string, dias: number): string {
  const [a, m, d] = data.slice(0, 10).split("-").map(Number);
  return iso(new Date(a, m - 1, d + dias));
}

/** Hoje em AAAA-MM-DD, no fuso de quem está usando. */
export const hojeIso = (hoje = new Date()) => iso(hoje);

/** Data em que a proposta deve estar submetida: prazo menos a folga (ou daqui a 30 dias, sem prazo). */
export function dataSubmissao(prazo: string | null, hoje = new Date()): string {
  return prazo ? somarDias(prazo, -FOLGA_DIAS) : somarDias(hojeIso(hoje), ALVO_SEM_PRAZO);
}

type Modelo = { nome: string; tipo: TipoEtapa; esforco: Esforco; diasAntes: number };

const FINAL: Modelo[] = [
  { nome: "Revisão final e conferência do checklist do edital", tipo: "nota", esforco: "media", diasAntes: 1 },
  { nome: "Submeter", tipo: "eliminatoria", esforco: "leve", diasAntes: 0 },
];

const EDITAL: Modelo[] = [
  { nome: "Ler o edital inteiro e confirmar a elegibilidade", tipo: "eliminatoria", esforco: "leve", diasAntes: 18 },
  { nome: "Definir escopo, metas e território da proposta", tipo: "nota", esforco: "media", diasAntes: 14 },
  { nome: "Reunir documentos institucionais e certidões", tipo: "eliminatoria", esforco: "media", diasAntes: 10 },
  { nome: "Montar orçamento e contrapartida", tipo: "eliminatoria", esforco: "pesada", diasAntes: 8 },
  { nome: "Escrever a proposta nos critérios de maior peso", tipo: "nota", esforco: "pesada", diasAntes: 4 },
  ...FINAL,
];

/** Etapas-modelo por modalidade: ponto de partida; a equipe edita, apaga e acrescenta. */
export const MODELOS: Record<Modalidade, Modelo[]> = {
  edital: EDITAL,
  outro: EDITAL,
  "parceria-publica": [
    { nome: "Ler o edital e confirmar a elegibilidade (MROSC: tempo de CNPJ, experiência)", tipo: "eliminatoria", esforco: "leve", diasAntes: 18 },
    { nome: "Conferir cadastro e regularidade (certidões, plataforma do órgão)", tipo: "eliminatoria", esforco: "media", diasAntes: 14 },
    { nome: "Articular com a Secretaria ou o órgão parceiro", tipo: "nota", esforco: "media", diasAntes: 12 },
    { nome: "Plano de trabalho no modelo do órgão", tipo: "eliminatoria", esforco: "pesada", diasAntes: 6 },
    { nome: "Orçamento e cronograma de desembolso", tipo: "eliminatoria", esforco: "media", diasAntes: 4 },
    ...FINAL,
  ],
  "via-ies": [
    { nome: "Confirmar que a proposta não articula o Ecossistema com escola pública (vedado pelo ACT)", tipo: "eliminatoria", esforco: "leve", diasAntes: 16 },
    { nome: "Definir a IES do Ecossistema Ânima que propõe", tipo: "eliminatoria", esforco: "media", diasAntes: 14 },
    { nome: "Ofício ou indicação do representante institucional da IES", tipo: "eliminatoria", esforco: "leve", diasAntes: 11 },
    { nome: "Fechar parcerias exigidas (sem escola pública via Ecossistema) e cartas de anuência", tipo: "eliminatoria", esforco: "pesada", diasAntes: 9 },
    { nome: "Escrever a proposta nos critérios de maior peso", tipo: "nota", esforco: "pesada", diasAntes: 4 },
    { nome: "Anexos e formulários do órgão, no formato exigido", tipo: "eliminatoria", esforco: "media", diasAntes: 3 },
    ...FINAL.map((m) => (m.nome === "Submeter" ? { ...m, nome: "Submeter pela IES" } : m)),
  ],
  "fundo-conselho": [
    { nome: "Confirmar registro no conselho local (ou se dá para obter a tempo)", tipo: "eliminatoria", esforco: "media", diasAntes: 20 },
    { nome: "Documentos e certidões exigidos pelo conselho e pelo município", tipo: "eliminatoria", esforco: "media", diasAntes: 10 },
    { nome: "Plano de trabalho no modelo do conselho", tipo: "eliminatoria", esforco: "pesada", diasAntes: 6 },
    { nome: "Articular a execução no município (rede local, Secretaria)", tipo: "nota", esforco: "media", diasAntes: 4 },
    ...FINAL,
  ],
  chancela: [
    { nome: "Confirmar registro no conselho local (ou se dá para obter a tempo)", tipo: "eliminatoria", esforco: "media", diasAntes: 20 },
    { nome: "Achar doador âncora disposto a destinar o recurso", tipo: "nota", esforco: "pesada", diasAntes: 15 },
    { nome: "Plano de trabalho no modelo do conselho", tipo: "eliminatoria", esforco: "pesada", diasAntes: 6 },
    { nome: "Documentos e certidões exigidos pelo conselho", tipo: "eliminatoria", esforco: "media", diasAntes: 4 },
    ...FINAL,
  ],
  premio: [
    { nome: "Confirmar requisitos (tempo de operação, resultados mínimos)", tipo: "eliminatoria", esforco: "leve", diasAntes: 14 },
    { nome: "Reunir evidências de resultados e impacto", tipo: "nota", esforco: "pesada", diasAntes: 9 },
    { nome: "Vídeo ou pitch, se pedido", tipo: "nota", esforco: "pesada", diasAntes: 5 },
    { nome: "Preencher o formulário de inscrição", tipo: "eliminatoria", esforco: "media", diasAntes: 2 },
    { nome: "Submeter", tipo: "eliminatoria", esforco: "leve", diasAntes: 0 },
  ],
};

export const novoId = () => Math.random().toString(36).slice(2, 10);

/**
 * Etapas-modelo com datas contadas para trás da submissão. Quando o tempo é curto, as datas que já
 * passaram vão para hoje (e o cronograma mostra o aperto, em vez de esconder).
 */
export function etapasModelo(prazo: string | null, modalidade: Modalidade, hoje = new Date()): Etapa[] {
  const alvo = dataSubmissao(prazo, hoje);
  const h = hojeIso(hoje);
  return MODELOS[modalidade].map((m) => {
    const ate = somarDias(alvo, -m.diasAntes);
    return { id: novoId(), nome: m.nome, tipo: m.tipo, esforco: m.esforco, ate: ate < h ? h : ate };
  });
}

export type Situacao = "feita" | "atrasada" | "semana" | "futura";

/** Segunda-feira da semana da data (as semanas do cronograma começam na segunda). */
export function inicioSemana(data: string): string {
  const [a, m, d] = data.slice(0, 10).split("-").map(Number);
  const dia = new Date(a, m - 1, d).getDay(); // 0 = domingo
  return somarDias(data, -((dia + 6) % 7));
}

export function situacao(e: Etapa, hoje = new Date()): Situacao {
  if (e.feita) return "feita";
  const h = hojeIso(hoje);
  if (e.ate < h) return "atrasada";
  return e.ate < somarDias(inicioSemana(h), 7) ? "semana" : "futura";
}

/** Uma proposta com cronograma, do jeito que a tela de cronograma precisa. */
export type Frente = { id: string; titulo: string; prazo: string | null; etapas: Etapa[] };

export type Semana = {
  inicio: string;
  /** Soma dos pesos de esforço das etapas pendentes na semana (leve 1, média 2, pesada 3). */
  carga: number;
  /** Quantas propostas diferentes têm etapa pesada pendente na semana. */
  frentesPesadas: number;
  congestionada: boolean;
};

/** Mais que isso numa semana (ou 2 etapas pesadas de propostas diferentes) = semana congestionada. */
export const CARGA_LIMITE = 6;

/** Semanas da atual até a do último prazo/etapa, com a carga de cada uma. Atrasadas contam na semana atual. */
export function semanas(frentes: Frente[], hoje = new Date()): Semana[] {
  const h = hojeIso(hoje);
  const primeira = inicioSemana(h);
  const datas = frentes.flatMap((f) => [...f.etapas.map((e) => e.ate), ...(f.prazo ? [f.prazo.slice(0, 10)] : [])]);
  const ultima = inicioSemana(datas.reduce((a, b) => (b > a ? b : a), h));
  const lista: Semana[] = [];
  for (let s = primeira; s <= ultima && lista.length < 26; s = somarDias(s, 7)) {
    let carga = 0;
    const pesadas = new Set<string>();
    for (const f of frentes)
      for (const e of f.etapas) {
        if (e.feita) continue;
        const semana = e.ate < primeira ? primeira : inicioSemana(e.ate);
        if (semana !== s) continue;
        carga += ESFORCOS[e.esforco].peso;
        if (e.esforco === "pesada") pesadas.add(f.id);
      }
    lista.push({ inicio: s, carga, frentesPesadas: pesadas.size, congestionada: carga > CARGA_LIMITE || pesadas.size >= 2 });
  }
  return lista;
}

/** Valida etapas vindas do navegador. Devolve a mensagem de erro ou a lista limpa. */
export function validarEtapas(bruto: unknown): string | Etapa[] {
  if (!Array.isArray(bruto) || bruto.length > 40) return "Lista de etapas inválida";
  const limpas: Etapa[] = [];
  for (const x of bruto as Record<string, unknown>[]) {
    const nome = typeof x?.nome === "string" ? x.nome.trim().slice(0, 200) : "";
    if (!nome) return "Toda etapa precisa de um nome";
    if (x.tipo !== "eliminatoria" && x.tipo !== "nota") return `Tipo inválido em "${nome}"`;
    if (x.esforco !== "leve" && x.esforco !== "media" && x.esforco !== "pesada") return `Esforço inválido em "${nome}"`;
    if (typeof x.ate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(x.ate)) return `Data inválida em "${nome}"`;
    const id = typeof x.id === "string" && /^[a-z0-9]{1,16}$/.test(x.id) ? x.id : novoId();
    limpas.push({ id, nome, tipo: x.tipo, esforco: x.esforco, ate: x.ate, ...(x.feita === true ? { feita: true } : {}) });
  }
  return limpas.sort((a, b) => a.ate.localeCompare(b.ate));
}
