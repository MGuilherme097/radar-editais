// Matriz de aderência (fase 2, 19/11/2026). Base: guia estratégico de captação da equipe
// (7 critérios de 0 a 5, pesos, cortes 75/60), adaptada ao que o radar já aprendeu:
// - elegibilidade foi o que mais derrubou editais lidos na fonte (registro no conselho local, só IES,
//   só APAE), então pesa tanto quanto o tema e, se for 0, a oportunidade é inelegível;
// - território pesa menos: muitas chamadas são nacionais e as de fora dos 7 estados já saem na coleta.
// Roda no navegador e no servidor (sem acesso a disco).
import { ESTADOS_ATUACAO } from "./estadosAtuacao.ts";
import { lidoNaFonte } from "./radar.ts";
import type { Acompanhamento, Oportunidade } from "../types/oportunidade";

export const CRITERIOS = [
  {
    id: "tematica",
    nome: "Aderência temática",
    peso: 25,
    pergunta: "Encaixa no núcleo (formação de professores com as Secretarias) ou nas linhas do perfil?",
  },
  {
    id: "elegibilidade",
    nome: "Elegibilidade",
    peso: 25,
    pergunta: "O Instituto pode propor? Registro em conselho local, tempo de CNPJ (MROSC), exclusividades (IES, APAE).",
  },
  {
    id: "financeira",
    nome: "Compatibilidade financeira",
    peso: 15,
    pergunta: "O recurso existe de fato e cobre o projeto? Chancela é só autorização para captar.",
  },
  {
    id: "territorial",
    nome: "Aderência territorial",
    peso: 10,
    pergunta: "O território do edital bate com os 7 estados prioritários de 2027?",
  },
  {
    id: "despesas",
    nome: "Despesas e contrapartidas",
    peso: 10,
    pergunta: "As despesas autorizadas cobrem equipe e formação? Há contrapartida que pese?",
  },
  {
    id: "prazo",
    nome: "Prazo e capacidade",
    peso: 10,
    pergunta: "Dá tempo de elaborar e submeter? Temos equipe para executar?",
  },
  {
    id: "relacionamento",
    nome: "Relacionamento",
    peso: 5,
    pergunta: "Já existe relação ou histórico com o financiador?",
  },
] as const;

export type Criterio = (typeof CRITERIOS)[number]["id"];
export type Notas = Partial<Record<Criterio, number>>;

export const MODALIDADES = {
  edital: { nome: "Edital de seleção", dica: "Seleção de projetos com recurso definido." },
  "parceria-publica": {
    nome: "Parceria pública",
    dica: "Termo de fomento ou colaboração, chamamento de órgão público (MROSC).",
  },
  "fundo-conselho": {
    nome: "Fundo de conselho",
    dica: "FIA, fundo do idoso e similares: quase sempre exige registro no conselho local e execução no município.",
  },
  chancela: {
    nome: "Chancela / captação",
    dica: "Só autoriza captar (FIA, fundo do idoso, leis de incentivo): o dinheiro depende de achar doadores.",
  },
  premio: { nome: "Prêmio", dica: "Reconhece solução já em operação; costuma pedir tração e resultados." },
  "via-ies": {
    nome: "Via IES",
    dica: "Só universidade ou instituição de pesquisa propõe: entra por uma IES do Ecossistema Ânima. O ACT impede articular o Ecossistema com escola pública.",
  },
  outro: { nome: "Outra", dica: "Modalidade não identificada." },
} as const;

export type Modalidade = keyof typeof MODALIDADES;

const sem = (t: string) =>
  t
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

/** Modalidade provável pelo título, financiador e fonte. A equipe confirma na matriz. */
export function modalidadeProvavel(o: Pick<Oportunidade, "id" | "titulo" | "financiador">): Modalidade {
  const t = sem(`${o.titulo} ${o.financiador}`);
  if (/chancela|autoriza\w* (para |de )?capta|banco de projetos|certificado de autoriza|projetos incentivados|\bpronas\b|\bpronon\b|lei de incentivo/.test(t))
    return "chancela";
  if (/\b(cnpq|capes|finep|fapesp|fapemig|fapesb|fapespa|facepe|fapeg|fundacao araucaria)\b|\bbolsas?\b/.test(t)) return "via-ies";
  if (/\bpremi(o|os|acao)\b/.test(t)) return "premio";
  if (
    /\b(fia|fmdca|cmdca|cedca|comdica|cmdpi|cedpi|cmi|fumdai|fmpi|fmdi)\b|fundo (municipal|estadual) (da|do|dos|de)|fundo (do|da|dos|para a?) ?(idoso|pessoa idosa|crianca|infancia)/.test(
      t,
    )
  )
    return "fundo-conselho";
  if (o.id.startsWith("tgov-") || /termo de (fomento|colaboracao)|chamamento publico|secretaria|prefeitura|ministerio|governo/.test(t))
    return "parceria-publica";
  return "edital";
}

/** Modalidade em vigor: a da equipe; senão a da leitura na fonte; senão a provável. */
export function modalidadeDe(o: Oportunidade, a?: Acompanhamento): Modalidade {
  return a?.matriz?.modalidade ?? o.modalidade ?? modalidadeProvavel(o);
}

/** Modalidades em que a regra costuma exigir registro no conselho do município (7 de 20 lidos até 18/11/2026). */
export const exigeConselhoLocal = (m: Modalidade) => m === "fundo-conselho" || m === "chancela";

/**
 * ACT (19/11/2026): o Ecossistema Ânima não pode ser articulado com as escolas públicas das localidades.
 * Chamada via IES que fala em escola ou rede pública: a IES do Ecossistema teria de fazer exatamente isso.
 */
export function barradoPeloACT(o: Oportunidade, modalidade: Modalidade): boolean {
  if (modalidade !== "via-ies") return false;
  const t = sem([o.titulo, o.objetivo, o.quemPode, ...(o.pontosAtencao ?? [])].join(" "));
  return /escolas? (publicas?|estaduais|municipais)|redes? (publicas?|estaduais|municipais) de ensino|educacao basica publica|ensino medio public/.test(t);
}

/** Sugestões automáticas (antes de a equipe preencher). Só o que dá para estimar sem ler o edital. */
export function sugestoes(o: Oportunidade, modalidade: Modalidade, hoje = new Date()): Notas {
  const s: Notas = { ...(o.matrizSugerida ?? {}) };
  if (s.tematica == null && o.nota != null)
    s.tematica = lidoNaFonte(o) ? Math.round(o.nota / 2) : o.nota >= 8 ? 4 : o.nota >= 6 ? 3 : o.nota >= 4 ? 2 : 1;
  if (s.territorial == null) {
    const ufs = o.ufs ?? [];
    const nossos = ESTADOS_ATUACAO.map((e) => e.uf as string);
    s.territorial = ufs.length === 0 ? 4 : ufs.some((u) => nossos.includes(u)) ? 5 : 1;
  }
  if (s.prazo == null) {
    if (!o.prazo) s.prazo = o.inscricoesContinuas ? 4 : 3;
    else {
      const [a, m, d] = o.prazo.slice(0, 10).split("-").map(Number);
      const zero = new Date(hoje);
      zero.setHours(0, 0, 0, 0);
      const dias = Math.round((new Date(a, m - 1, d).getTime() - zero.getTime()) / 86_400_000);
      s.prazo = dias >= 45 ? 5 : dias >= 30 ? 4 : dias >= 20 ? 3 : dias >= 10 ? 1 : 0;
    }
  }
  if (s.financeira == null) {
    if (modalidade === "chancela") s.financeira = 1;
    else if (modalidade === "premio") s.financeira = 2;
  }
  if (s.elegibilidade == null) {
    if (exigeConselhoLocal(modalidade)) s.elegibilidade = 1;
    else if (modalidade === "via-ies") s.elegibilidade = 3;
  }
  // Restrição institucional vale mais que a leitura: o ACT barra, então a sugestão é inelegível.
  if (barradoPeloACT(o, modalidade)) s.elegibilidade = 0;
  return s;
}

export type Classe = "alta" | "potencial" | "baixa" | "inelegivel";

export const CLASSES: Record<Classe, { nome: string; encaminhamento: string }> = {
  alta: { nome: "Alta prioridade", encaminhamento: "Preparar proposta." },
  potencial: { nome: "Oportunidade potencial", encaminhamento: "Verificar adequações e pendências." },
  baixa: { nome: "Baixa prioridade", encaminhamento: "Não priorizar a submissão." },
  inelegivel: { nome: "Inelegível", encaminhamento: "O Instituto não pode propor: não priorizar." },
};

export type Resultado = { pontos: number; preenchidos: number; completa: boolean; classe: Classe | null };

/** Soma ponderada (0 a 100). Só classifica com os 7 critérios preenchidos, ou com elegibilidade 0. */
export function pontuar(notas: Notas): Resultado {
  let pontos = 0;
  let preenchidos = 0;
  for (const c of CRITERIOS) {
    const n = notas[c.id];
    if (n == null) continue;
    preenchidos++;
    pontos += (n / 5) * c.peso;
  }
  pontos = Math.round(pontos);
  const completa = preenchidos === CRITERIOS.length;
  const classe: Classe | null =
    notas.elegibilidade === 0 ? "inelegivel" : !completa ? null : pontos >= 75 ? "alta" : pontos >= 60 ? "potencial" : "baixa";
  return { pontos, preenchidos, completa, classe };
}

export type Faixa = "alta" | "media" | "baixa";

/** Aderência pelo título (antes de ler o edital): só tema, e cai um nível se a modalidade costuma travar. */
export function faixaPeloTitulo(o: Oportunidade, modalidade: Modalidade): Faixa | null {
  if (o.nota == null) return null;
  let nivel = o.nota >= 8 ? 2 : o.nota >= 6 ? 1 : 0;
  if (exigeConselhoLocal(modalidade)) nivel = Math.max(0, nivel - 1);
  return (["baixa", "media", "alta"] as const)[nivel];
}

export const FAIXAS: Record<Faixa, string> = { alta: "alta", media: "média", baixa: "baixa" };

export type Avaliacao =
  | { tipo: "matriz"; resultado: Resultado }
  | { tipo: "fonte"; nota: number }
  | { tipo: "titulo"; faixa: Faixa }
  | { tipo: "nenhuma" };

/** O que mostrar sobre a aderência, do mais confiável ao menos: matriz da equipe, leitura na fonte, título. */
export function avaliacao(o: Oportunidade, a?: Acompanhamento): Avaliacao {
  const notas = a?.matriz?.notas;
  if (notas) {
    const r = pontuar(notas);
    if (r.classe) return { tipo: "matriz", resultado: r };
  }
  if (lidoNaFonte(o) && o.nota != null) return { tipo: "fonte", nota: o.nota };
  const f = faixaPeloTitulo(o, modalidadeDe(o, a));
  return f ? { tipo: "titulo", faixa: f } : { tipo: "nenhuma" };
}

/**
 * Chave para ordenar por prioridade (maior primeiro), tudo numa escala de 0 a 100: a pontuação da matriz,
 * a nota da leitura × 10, e a faixa do título abaixo dos cortes da matriz (alta pelo título ainda precisa
 * ser lida). Inelegível vai para o fim.
 */
export function chavePrioridade(o: Oportunidade, a?: Acompanhamento): number {
  const av = avaliacao(o, a);
  if (av.tipo === "matriz") return av.resultado.classe === "inelegivel" ? -1 : av.resultado.pontos;
  if (av.tipo === "fonte") return av.nota * 10;
  if (av.tipo === "titulo") return { alta: 65, media: 45, baixa: 25 }[av.faixa];
  return 0;
}
