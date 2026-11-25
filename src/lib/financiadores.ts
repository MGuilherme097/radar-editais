// Financiadores do Instituto (fase 2, entrega 3, 25/11/2026).
// Regras combinadas com a equipe:
// - só dados de FONTES ABERTAS (sites oficiais, notícias, relatório publicado); cada número cita a fonte;
// - só a organização: nenhum nome de pessoa, nem contato;
// - começa pelos financiadores atuais (Zurich e Caixa); os em prospecção entram depois.
// Roda no navegador e no servidor (sem acesso a disco).
import { semAcento } from "./perfil.ts";

export const TIPOS = {
  empresa: { nome: "Empresas e fundações empresariais", dica: "Investimento social privado, em geral por acordo de parceria plurianual." },
  "banco-publico": { nome: "Bancos e fundos públicos", dica: "Fundos socioambientais de bancos públicos, com chamada e prestação de contas formais." },
  "fundo-municipal": { nome: "Fundos municipais e conselhos", dica: "FIA, fundo do idoso e similares." },
  "orgao-publico": { nome: "Órgãos públicos", dica: "Termos de fomento e colaboração (MROSC)." },
} as const;
export type TipoFinanciador = keyof typeof TIPOS;

export const SITUACOES = {
  atual: { nome: "Financia hoje", dica: "Parceria vigente." },
  anterior: { nome: "Já financiou", dica: "Parceria encerrada: caminho de renovação." },
  prospeccao: { nome: "Em prospecção", dica: "Ainda sem parceria." },
} as const;
export type Situacao = keyof typeof SITUACOES;

export type Fonte = { titulo: string; url?: string };

export type Parceria = {
  programa: string;
  tema: string;
  /** Ano de início. */
  desde: number;
  /** Ano de término divulgado (null quando não foi divulgado). */
  ate: number | null;
  /** Valor em R$ publicado em fonte aberta (null = não divulgado). */
  valor: number | null;
  /** Data de assinatura (AAAA-MM-DD), quando divulgada. */
  assinatura?: string;
  /** Estados citados nas fontes (vazio = não detalhado). */
  estados: string[];
  territorio?: string;
  alcance: string;
  fontes: Fonte[];
};

export type Financiador = {
  id: string;
  nome: string;
  /** Nome completo das organizações envolvidas. */
  organizacoes: string;
  tipo: TipoFinanciador;
  situacao: Situacao;
  /** Palavras que identificam o financiador no campo "financiador" dos editais do radar (sem acento, minúsculas). */
  apelidos: string[];
  /** Organizações parecidas que NÃO são este financiador (ex.: Caixa Seguradora não é a Caixa). */
  naoConfundir?: string[];
  parcerias: Parceria[];
};

const RELATORIO = "Ânima Educação, Relatório de Sustentabilidade 2025, capítulo Instituto Ânima";

export const FINANCIADORES: Financiador[] = [
  {
    id: "zurich",
    nome: "Zurich",
    organizacoes: "Zurich Seguros (Zurich Brasil) e Z Zurich Foundation",
    tipo: "empresa",
    situacao: "atual",
    apelidos: ["zurich"],
    parcerias: [
      {
        programa: "Papo de Cabeça",
        tema: "Competências socioemocionais, saúde mental e projeto de vida",
        desde: 2022,
        ate: 2027,
        valor: null,
        estados: ["SP", "MG", "PA", "BA"],
        territorio: "Estados citados para o alcance de 2025",
        alcance:
          "Mais de 6,3 milhões de pessoas desde 2022, com mais de 32 mil professores em pós-graduação e extensão; mais de 3 milhões só em 2025 (números dos parceiros).",
        fontes: [
          {
            titulo: "Zurich Seguros, via CQCS (13/10/2026): parceria renovada até 2027",
            url: "https://cqcs.com.br/noticia/dia-mundial-da-saude-mental-conheca-projeto-da-zurich-que-ja-impactou-mais-de-6-milhoes-de-pessoas-na-rede-publica-de-ensino/",
          },
          { titulo: `${RELATORIO}, p. 125 e 137` },
        ],
      },
    ],
  },
  {
    id: "caixa",
    nome: "Caixa",
    organizacoes: "Caixa Econômica Federal, pelo Fundo Socioambiental CAIXA (FSA)",
    tipo: "banco-publico",
    situacao: "atual",
    apelidos: ["caixa economica", "fundo socioambiental caixa", "caixa"],
    naoConfundir: ["caixa seguradora", "caixa seguridade", "caixa vida", "caixa residencial", "caixa consorcio"],
    parcerias: [
      {
        programa: "Projeto Carretel",
        tema: "Educação financeira",
        desde: 2024,
        ate: null,
        valor: 15179872.05,
        assinatura: "2024-12-23",
        estados: [],
        territorio: "Redes públicas de vários estados, por acordos de cooperação técnica",
        alcance:
          "185 empregados da Caixa, 873 cursistas de especialização, 795 de extensão, 1.030.584 estudantes e 882 produtores de cacau e açaí.",
        fontes: [
          {
            titulo: "Caixa, Fundo Socioambiental: página do projeto Carretel (valor e assinatura)",
            url: "https://www.caixa.gov.br/sustentabilidade/fundo-socioambiental-caixa/225-2024-carretel/Paginas/default.aspx",
          },
          {
            titulo: "Agência Minas: Concurso Cultural Carretel, com apoio do FSA CAIXA",
            url: "https://www.agenciaminas.mg.gov.br/noticia/professores-e-estudantes-podem-participar-do-concurso-cultural-carretel-sobre-educacao-financeira/",
          },
          { titulo: `${RELATORIO}, p. 126` },
        ],
      },
    ],
  },
];

const palavra = (texto: string, apelido: string) =>
  new RegExp(`(^|[^a-z0-9])${apelido.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z0-9]|$)`).test(texto);

/** Ficha do financiador de um edital, pelo campo "financiador" (palavra inteira, sem acento). */
export function financiadorDe(nomeNoEdital: string | null | undefined): Financiador | null {
  if (!nomeNoEdital) return null;
  const t = semAcento(nomeNoEdital);
  return (
    FINANCIADORES.find(
      (f) => f.apelidos.some((a) => palavra(t, a)) && !(f.naoConfundir ?? []).some((n) => palavra(t, n)),
    ) ?? null
  );
}

/** Parceria que termina no ano que vem ou neste ano: hora de preparar a renovação. */
export function renovacaoProxima(p: Parceria, hoje = new Date()): boolean {
  return p.ate != null && p.ate - hoje.getFullYear() <= 1 && p.ate >= hoje.getFullYear();
}

export const totalDivulgado = (f: Financiador) =>
  f.parcerias.reduce((s, p) => s + (p.valor ?? 0), 0);
