// Financiadores do Instituto (fase 2, entrega 3, 25/11/2026).
// Regras combinadas com a equipe:
// - VALORES só de FONTES ABERTAS (sites oficiais, portais de transparência, notícias, relatório publicado),
//   citadas em cada número; os valores dos contratos internos NÃO entram;
// - a lista de contratos enviada pela equipe (25/11/2026) entra só como descrição e como prova da relação;
// - só a organização: nenhum nome de pessoa, nem contato.
// Roda no navegador e no servidor (sem acesso a disco).
import { semAcento } from "./perfil.ts";

export const TIPOS = {
  empresa: {
    nome: "Empresas e fundações empresariais",
    dica: "Investimento social privado: doação, apoio ou acordo de parceria.",
  },
  "banco-publico": {
    nome: "Bancos e fundos públicos",
    dica: "Fundos socioambientais de bancos públicos, com chamada e prestação de contas formais.",
  },
  "fundo-municipal": {
    nome: "Prefeituras e fundos municipais",
    dica: "Termos de fomento (MROSC) com recursos de fundos como o do idoso e o da criança e do adolescente.",
  },
  contratante: {
    nome: "Contratantes de serviços",
    dica: "Pagam pela oferta de cursos: é receita de serviço, não doação.",
  },
} as const;
export type TipoFinanciador = keyof typeof TIPOS;

export const SITUACOES = {
  atual: { nome: "Financia hoje", dica: "Parceria vigente." },
  confirmar: { nome: "Situação a confirmar", dica: "Há contrato, mas a vigência não está em fonte aberta." },
  anterior: { nome: "Já financiou", dica: "Parcerias encerradas: caminho de renovação." },
  prospeccao: { nome: "Em prospecção", dica: "Ainda sem parceria." },
} as const;
export type Situacao = keyof typeof SITUACOES;

/** `interna`: lista de contratos enviada pela equipe (prova a relação, mas não é fonte aberta). */
export type Fonte = { titulo: string; url?: string; interna?: boolean };

export type Parceria = {
  programa: string;
  tema: string;
  /** Resumo do objeto (do contrato ou da fonte aberta). */
  descricao?: string;
  /** Ano de início (null quando não há fonte). */
  desde: number | null;
  /** Ano de término divulgado (null quando não foi divulgado). */
  ate: number | null;
  /** Valor em R$ publicado em fonte aberta (null = não divulgado). */
  valor: number | null;
  /** Data de assinatura (AAAA-MM-DD), quando divulgada. */
  assinatura?: string;
  vigencia?: string;
  /** Estados citados nas fontes (vazio = não detalhado). */
  estados: string[];
  territorio?: string;
  alcance?: string;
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
const CONTRATOS: Fonte = { titulo: "Lista de contratos do Instituto (enviada pela equipe em 25/11/2026)", interna: true };
const PBH = "https://prefeitura.pbh.gov.br/portaldasparcerias/parceria/";
const SMDHC = "https://prefeitura.sp.gov.br/web/direitos_humanos/w/acesso_a_informacao/";
const UAPI = "Pessoa idosa (Universidade Aberta à Pessoa Idosa)";

export const FINANCIADORES: Financiador[] = [
  {
    id: "zurich",
    nome: "Zurich",
    organizacoes: "Z Zurich Foundation e Zurich Seguros (Zurich Brasil)",
    tipo: "empresa",
    situacao: "atual",
    apelidos: ["zurich"],
    parcerias: [
      {
        programa: "Papo de Cabeça",
        tema: "Competências socioemocionais, saúde mental e projeto de vida",
        descricao:
          "Promoção da saúde mental no Brasil pelo desenvolvimento de educadores, alunos e de todo o sistema educacional (contrato Z Zurich Foundation 1.3, LAB).",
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
          CONTRATOS,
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
        descricao:
          "Programa multicanal de formação em habilidades essenciais para a vida, com ênfase em educação financeira, para fortalecer uma rede de referência de apoio à tomada de decisões.",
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
          CONTRATOS,
        ],
      },
    ],
  },
  {
    id: "b3-social",
    nome: "B3 Social",
    organizacoes: "B3 Social, braço de investimento social da B3",
    tipo: "empresa",
    situacao: "confirmar",
    apelidos: ["b3 social", "b3"],
    parcerias: [
      {
        programa: "Programa de Educação Financeira (LIPPE)",
        tema: "Educação financeira",
        descricao: "Doação para o Programa de Educação Financeira do LIPPE, apresentado previamente à B3.",
        desde: 2023,
        ate: null,
        valor: null,
        estados: [],
        fontes: [CONTRATOS],
      },
      {
        programa: "LAB Educação Financeira",
        tema: "Educação financeira",
        descricao:
          "Impactar atitude e comportamento de jovens do ensino médio e do fundamental em relação à cidadania financeira.",
        desde: null,
        ate: null,
        valor: null,
        estados: [],
        fontes: [CONTRATOS],
      },
    ],
  },
  {
    id: "santander",
    nome: "Santander",
    organizacoes: "Banco Santander (Brasil)",
    tipo: "empresa",
    situacao: "confirmar",
    apelidos: ["santander"],
    parcerias: [
      {
        programa: "Programa EDUFIN – Educação Financeira",
        tema: "Educação financeira",
        descricao:
          "Apoio acadêmico para o desenvolvimento de professores do ensino médio público em educação financeira.",
        desde: null,
        ate: null,
        valor: null,
        estados: [],
        fontes: [CONTRATOS],
      },
    ],
  },
  {
    id: "fundacao-telefonica-vivo",
    nome: "Fundação Telefônica Vivo",
    organizacoes: "Fundação Telefônica Vivo",
    tipo: "empresa",
    situacao: "confirmar",
    apelidos: ["fundacao telefonica", "telefonica vivo"],
    parcerias: [
      {
        programa: "Formação Docente: Ciência de Dados",
        tema: "Tecnologias digitais",
        descricao: "Acordo de colaboração para a formação docente do itinerário de Ciência de Dados, com doação em parcelas.",
        desde: null,
        ate: null,
        valor: null,
        estados: [],
        fontes: [CONTRATOS],
      },
      {
        programa: "Formação Docente: Ensino de Dados e Empregabilidade",
        tema: "Tecnologias digitais",
        desde: null,
        ate: null,
        valor: null,
        estados: [],
        fontes: [CONTRATOS],
      },
    ],
  },
  {
    id: "instituto-xp",
    nome: "Instituto XP",
    organizacoes: "XP Investimentos (Instituto XP)",
    tipo: "empresa",
    situacao: "confirmar",
    apelidos: ["instituto xp", "xp investimentos", "xp inc"],
    parcerias: [
      {
        programa: "Doação ao LAB",
        tema: "Educação financeira",
        descricao: "Doação irrevogável ao Instituto para o laboratório (LAB).",
        desde: null,
        ate: null,
        valor: null,
        estados: [],
        fontes: [CONTRATOS],
      },
    ],
  },
  {
    id: "pbh",
    nome: "Prefeitura de Belo Horizonte",
    organizacoes: "Fundo Municipal do Idoso (FMI/FUMID) e Fundo Municipal dos Direitos da Criança e do Adolescente (FMDCA)",
    tipo: "fundo-municipal",
    situacao: "confirmar",
    apelidos: ["belo horizonte", "pbh"],
    parcerias: [
      {
        programa: "UAPI: Rede de Apoio ao Envelhecimento Ativo",
        tema: UAPI,
        descricao: "Termo de fomento FUMID 2023-0001.",
        desde: 2023,
        ate: null,
        valor: 1314412.73,
        assinatura: "2023-01-16",
        estados: ["MG"],
        territorio: "Belo Horizonte",
        fontes: [{ titulo: "PBH, Portal das Parcerias: FUMID 2023-0001", url: `${PBH}71504/ij/01202310180001` }, CONTRATOS],
      },
      {
        programa: "Viver Ciências",
        tema: "Criança e adolescente",
        descricao: "Termo de fomento FMDCA 2022-0039.",
        desde: 2022,
        ate: null,
        valor: 280862.55,
        assinatura: "2022-11-18",
        estados: ["MG"],
        territorio: "Belo Horizonte",
        fontes: [{ titulo: "PBH, Portal das Parcerias: FMDCA 2022-0039", url: `${PBH}70495/ij/01202210130039` }, CONTRATOS],
      },
      {
        programa: "A Terceira Idade Faz, Conhece, Aprende e Joga (Ano II)",
        tema: UAPI,
        descricao: "Termo de fomento FUMID 2020-0011, com termo aditivo em 17/04/2024.",
        desde: 2020,
        ate: null,
        valor: 2133160.76,
        assinatura: "2020-12-09",
        estados: ["MG"],
        territorio: "Belo Horizonte",
        fontes: [{ titulo: "PBH, Portal das Parcerias: FUMID 2020-0011", url: `${PBH}60054/ij/01202010180011` }],
      },
      {
        programa: "Rede de Apoio ao Envelhecimento Ativo",
        tema: UAPI,
        descricao: "Termo de fomento FUMID 2020-0001.",
        desde: 2020,
        ate: null,
        valor: 1217600,
        assinatura: "2020-03-09",
        estados: ["MG"],
        territorio: "Belo Horizonte",
        fontes: [{ titulo: "PBH, Portal das Parcerias: FUMID 2020-0001", url: `${PBH}40868/ij/01202010180001` }],
      },
      {
        programa: "A Terceira Idade Faz, Conhece, Aprende e Joga",
        tema: UAPI,
        descricao: "Termo de fomento FMI 2017-0020.",
        desde: 2017,
        ate: null,
        valor: 1238350.3,
        assinatura: "2017-08-30",
        estados: ["MG"],
        territorio: "Belo Horizonte",
        fontes: [{ titulo: "PBH, Portal das Parcerias: FMI 2017-0020", url: `${PBH}19075/ij/01201710180020` }],
      },
    ],
  },
  {
    id: "sp-smdhc",
    nome: "Prefeitura de São Paulo",
    organizacoes: "Secretaria Municipal de Direitos Humanos e Cidadania (SMDHC), pelo Fundo Municipal do Idoso (FMID)",
    tipo: "fundo-municipal",
    situacao: "anterior",
    apelidos: ["smdhc", "direitos humanos e cidadania"],
    parcerias: [
      {
        programa: "UAPI: Núcleo de Trabalhabilidade Sênior",
        tema: UAPI,
        descricao: "Promover a trabalhabilidade de pessoas idosas. Termo TFM/032/2023/SMDHC/FMID.",
        desde: 2023,
        ate: 2024,
        valor: 3937058,
        assinatura: "2023-05-18",
        vigencia: "18 meses",
        estados: ["SP"],
        territorio: "São Paulo (capital)",
        fontes: [{ titulo: "SMDHC: Parcerias FMID 2023", url: `${SMDHC}363386` }, CONTRATOS],
      },
      {
        programa: "UAPI: Núcleo de Promoção do Acesso a Direitos",
        tema: UAPI,
        descricao: "Campanhas educativas sobre os direitos da pessoa idosa. Termo TFM/033/2023/SMDHC/FMID.",
        desde: 2023,
        ate: 2024,
        valor: 515811.71,
        assinatura: "2023-05-04",
        vigencia: "12 meses",
        estados: ["SP"],
        territorio: "São Paulo (capital)",
        fontes: [{ titulo: "SMDHC: Parcerias FMID 2023", url: `${SMDHC}363386` }, CONTRATOS],
      },
      {
        programa: "UAPI: Escola da Maturidade",
        tema: UAPI,
        descricao: "Envelhecimento ativo e saudável por atividades educativas. Termo TFM/054/2021/SMDHC/FMID.",
        desde: 2021,
        ate: 2023,
        valor: 3269102.32,
        assinatura: "2021-12-14",
        vigencia: "24 meses (até 15/12/2023)",
        estados: ["SP"],
        territorio: "São Paulo (capital)",
        fontes: [{ titulo: "SMDHC: Parcerias FMID 2021", url: `${SMDHC}338934` }, CONTRATOS],
      },
    ],
  },
  {
    id: "divinopolis",
    nome: "Prefeitura de Divinópolis",
    organizacoes: "Município de Divinópolis (MG)",
    tipo: "fundo-municipal",
    situacao: "confirmar",
    apelidos: ["divinopolis"],
    parcerias: [
      {
        programa: "UAPI: A Terceira Idade Faz, Conhece, Aprende e Joga (Ano II)",
        tema: UAPI,
        descricao: "Termo de fomento: proposta educacional intergeracional, com cursos para a terceira idade.",
        desde: null,
        ate: null,
        valor: null,
        estados: ["MG"],
        territorio: "Divinópolis",
        fontes: [CONTRATOS],
      },
    ],
  },
  {
    id: "biopark",
    nome: "Biopark",
    organizacoes: "Associação de Ensino, Pesquisa e Extensão Biopark (sucessora da Donaduzzi Soluções Educacionais)",
    tipo: "contratante",
    situacao: "confirmar",
    apelidos: ["biopark", "donaduzzi"],
    parcerias: [
      {
        programa: "Pós-graduação lato sensu híbrida",
        tema: "Prestação de serviço educacional",
        descricao: "Prestação de serviço durante o curso de pós-graduação; aditivo pela troca de razão social.",
        desde: null,
        ate: null,
        valor: null,
        estados: ["PR"],
        territorio: "Toledo (PR)",
        fontes: [CONTRATOS],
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

/** Parceria que termina neste ano ou no próximo: hora de preparar a renovação. */
export function renovacaoProxima(p: Parceria, hoje = new Date()): boolean {
  return p.ate != null && p.ate - hoje.getFullYear() <= 1 && p.ate >= hoje.getFullYear();
}

export const totalDivulgado = (f: Financiador) => f.parcerias.reduce((s, p) => s + (p.valor ?? 0), 0);

/** Ordem dentro de cada tipo: quem financia hoje primeiro, depois maior valor divulgado. */
const ORDEM_SITUACAO: Situacao[] = ["atual", "confirmar", "anterior", "prospeccao"];
export const ordenar = (a: Financiador, b: Financiador) =>
  ORDEM_SITUACAO.indexOf(a.situacao) - ORDEM_SITUACAO.indexOf(b.situacao) || totalDivulgado(b) - totalDivulgado(a);
