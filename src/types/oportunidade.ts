// Formato vindo da coleta do bot (mesmo do banco do artifact "Radar de Editais Ânima").
import type { Etapa } from "../lib/cronograma";
import type { Modalidade, Notas } from "../lib/matriz";

export type Oportunidade = {
  id: string;
  titulo: string;
  financiador: string;
  fonte: string;
  link: string;
  tema: string;
  local: string;
  tipo: string;
  /** Data-limite de inscrição (AAAA-MM-DD); null quando não há data. */
  prazo: string | null;
  inscricoesContinuas: boolean;
  publicado: string | null;
  coletadoEm: string;
  valorPorProjeto: number | null;
  valorTotal: number | null;
  objetivo: string;
  quemPode: string;
  contrapartida: string;
  pontosAtencao: string[];
  proximoPasso: string;
  fonteResumo: string;
  motivoTriagem: string;
  /** Nota de aderência dada na triagem (0 a 10). */
  nota: number | null;
  /** Texto explicando por que entra mesmo abaixo do porte mínimo (Plano 2026–2030). */
  excecaoPorte: string | null;
  /** "equipe" quando foi cadastrada à mão, não pelo bot. */
  origem?: string;
  /** Prazo conferido no edital oficial: a coleta não troca pelo da plataforma (o Prosas às vezes erra). */
  prazoConfirmado?: boolean;
  /** Modalidade conferida na leitura do edital (senão, a provável pelo título: lib/matriz.ts). */
  modalidade?: Modalidade;
  /** Notas da matriz sugeridas pela leitura na fonte; a equipe confirma na página do edital. */
  matrizSugerida?: Notas;
  /** Estados identificados no edital (calculado ao exibir; vazio = nacional ou não identificado). */
  ufs?: string[];
};

export const STATUS = [
  "Nova",
  "Em análise",
  "Em aprovação interna",
  "Em elaboração",
  "Submetida",
  "Aprovada",
  "Não aprovada",
  "Descartada",
] as const;

export type Status = (typeof STATUS)[number];

export type Acompanhamento = {
  status: Status;
  em: string;
  por?: string | null;
  nota?: string;
  motivoDescarte?: string;
  /** Valor aprovado pelo financiador (R$), informado pela equipe quando o status é "Aprovada". */
  valorCaptado?: number;
  /** Status de antes do descarte, para o "Desfazer descarte" devolver. */
  statusAnterior?: Status;
  /** Matriz de aderência preenchida pela equipe (fica aqui para a coleta nunca sobrescrever). */
  matriz?: { notas: Notas; modalidade?: Modalidade; em: string };
  /** Cronograma da proposta (etapas com data, tipo e esforço). Também é da equipe: a troca de status não apaga. */
  etapas?: Etapa[];
};

/** Edital guardado no histórico do radar (fica mesmo depois de encerrar), para o dashboard. */
export type Resumo = Pick<
  Oportunidade,
  | "id" | "titulo" | "financiador" | "fonte" | "link" | "tema" | "local" | "tipo"
  | "prazo" | "publicado" | "coletadoEm" | "valorPorProjeto" | "valorTotal" | "nota"
>;

/** Chave = id da oportunidade. */
export type MapaAcompanhamento = Record<string, Acompanhamento>;

/** Decisão da equipe sobre dois editais: são o mesmo (cópia de outra fonte) ou são diferentes. */
export type ParEdital = {
  a: string;
  b: string;
  mesmo: boolean;
  em: string;
  /** Cópia dos dados de cada lado: o que sai do radar por ser cópia some da lista, mas o par continua legível. */
  tituloA: string;
  fonteA: string;
  linkA: string;
  tituloB: string;
  fonteB: string;
  linkB: string;
};

/** Chave = chavePar(a, b) (lib/radar.ts). */
export type MapaPares = Record<string, ParEdital>;

/** Cópia da oportunidade no momento do descarte: ela some do portal quando encerra. */
export type Descarte = {
  oportunidadeId: string;
  motivo: string;
  em: string;
  titulo: string;
  financiador: string;
  fonte: string;
  link: string;
  tema: string;
  local: string;
  prazo: string | null;
  valorPorProjeto: number | null;
  valorTotal: number | null;
  nota: number | null;
  motivoTriagem: string;
  objetivo: string;
};
