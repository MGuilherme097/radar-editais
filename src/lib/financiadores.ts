// Financiadores do Instituto (fase 2, entrega 3, 25/11/2026).
// Regras combinadas com a equipe:
// - VALORES só de FONTES ABERTAS (sites oficiais, portais de transparência, notícias, relatório publicado),
//   citadas em cada número; os valores dos contratos internos NÃO entram;
// - a lista de contratos da equipe (25/11/2026) entra como descrição, prova da relação e datas de vigência;
// - só a organização: nenhum nome de pessoa, nem contato.
// A situação é calculada pela vigência: parceria com término no futuro = "Financia hoje".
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
  atual: { nome: "Financia hoje", dica: "Ao menos uma parceria vigente." },
  confirmar: { nome: "Situação a confirmar", dica: "Há contrato, mas a vigência não foi informada." },
  anterior: { nome: "Já financiou", dica: "Parcerias encerradas: relação a retomar." },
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
  /** Início e término da vigência (AAAA-MM-DD), quando conhecidos. */
  inicio?: string;
  termino?: string;
  /** Valor em R$ publicado em fonte aberta (null = não divulgado). */
  valor: number | null;
  /** Data de assinatura (AAAA-MM-DD), quando divulgada em fonte aberta. */
  assinatura?: string;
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
  /** Situação quando nenhuma parceria está vigente (a vigente sempre vira "atual"). */
  situacao: Situacao;
  /** Palavras que identificam o financiador no campo "financiador" dos editais do radar (sem acento, minúsculas). */
  apelidos: string[];
  /** Organizações parecidas que NÃO são este financiador (ex.: Caixa Seguradora não é a Caixa). */
  naoConfundir?: string[];
  parcerias: Parceria[];
};

const RELATORIO = "Ânima Educação, Relatório de Sustentabilidade 2025, capítulo Instituto Ânima";
const CONTRATOS: Fonte = {
  titulo: "Lista de contratos do Instituto, com datas de vigência (enviada pela equipe em 25/11/2026)",
  interna: true,
};
const PBH = "https://prefeitura.pbh.gov.br/portaldasparcerias/parceria/";
const SMDHC = "https://prefeitura.sp.gov.br/web/direitos_humanos/w/acesso_a_informacao/";
const UAPI = "Pessoa idosa (Universidade Aberta à Pessoa Idosa)";

export const FINANCIADORES: Financiador[] = [
  {
    id: "zurich",
    nome: "Zurich",
    organizacoes: "Z Zurich Foundation e Zurich Seguros (Zurich Brasil)",
    tipo: "empresa",
    situacao: "anterior",
    apelidos: ["zurich"],
    parcerias: [
      {
        programa: "Papo de Cabeça (contrato 1.3, LAB)",
        tema: "Competências socioemocionais, saúde mental e projeto de vida",
        descricao:
          "Promoção da saúde mental no Brasil pelo desenvolvimento de educadores, alunos e de todo o sistema educacional. O programa existe desde 2022; este contrato é a renovação até 2027.",
        inicio: "2025-04-01",
        termino: "2027-12-31",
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
    situacao: "anterior",
    apelidos: ["caixa economica", "fundo socioambiental caixa", "caixa"],
    naoConfundir: ["caixa seguradora", "caixa seguridade", "caixa vida", "caixa residencial", "caixa consorcio"],
    parcerias: [
      {
        programa: "Projeto Carretel",
        tema: "Educação financeira",
        descricao:
          "Programa multicanal de formação em habilidades essenciais para a vida, com ênfase em educação financeira, para fortalecer uma rede de referência de apoio à tomada de decisões.",
        inicio: "2024-12-01",
        termino: "2026-12-20", // errata da equipe (25/11/2026): a lista de contratos dizia 01/12/2026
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
    situacao: "anterior",
    apelidos: ["b3 social", "b3"],
    parcerias: [
      {
        programa: "LAB Educação Financeira",
        tema: "Educação financeira",
        descricao:
          "Impactar atitude e comportamento de jovens do ensino médio e do fundamental em relação à cidadania financeira.",
        inicio: "2022-01-17",
        termino: "2025-06-01",
        valor: null,
        estados: [],
        fontes: [CONTRATOS],
      },
      {
        programa: "Programa de Educação Financeira (LIPPE)",
        tema: "Educação financeira",
        descricao: "Doação para o Programa de Educação Financeira do LIPPE, apresentado previamente à B3.",
        inicio: "2023-01-02",
        termino: "2024-02-28",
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
    situacao: "anterior",
    apelidos: ["santander"],
    parcerias: [
      {
        programa: "Programa EDUFIN – Educação Financeira",
        tema: "Educação financeira",
        descricao:
          "Apoio acadêmico para o desenvolvimento de professores do ensino médio público em educação financeira.",
        inicio: "2024-02-26",
        termino: "2024-12-31",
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
    situacao: "anterior",
    apelidos: ["fundacao telefonica", "telefonica vivo"],
    parcerias: [
      {
        programa: "Formação Docente: Ciência de Dados",
        tema: "Tecnologias digitais",
        descricao: "Acordo de colaboração para a formação docente do itinerário de Ciência de Dados, com doação em parcelas.",
        inicio: "2023-01-27",
        termino: "2023-06-30",
        valor: null,
        estados: [],
        fontes: [CONTRATOS],
      },
      {
        programa: "Formação Docente: Ensino de Dados e Empregabilidade",
        tema: "Tecnologias digitais",
        inicio: "2021-11-24",
        termino: "2023-02-28",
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
    situacao: "anterior",
    apelidos: ["instituto xp", "xp investimentos", "xp inc"],
    parcerias: [
      {
        programa: "Doação ao LAB",
        tema: "Educação financeira",
        descricao: "Doação irrevogável ao Instituto para o laboratório (LAB), sem data de término no contrato.",
        inicio: "2021-06-24",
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
    situacao: "anterior",
    apelidos: ["belo horizonte", "pbh"],
    parcerias: [
      {
        programa: "UAPI Ano III: Rede de Apoio ao Envelhecimento Ativo",
        tema: UAPI,
        descricao: "Termo de fomento FUMID 2023-0001.",
        inicio: "2023-01-16",
        termino: "2024-05-16",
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
        inicio: "2022-08-01",
        termino: "2023-09-01",
        valor: 280862.55,
        assinatura: "2022-11-18",
        estados: ["MG"],
        territorio: "Belo Horizonte",
        fontes: [{ titulo: "PBH, Portal das Parcerias: FMDCA 2022-0039", url: `${PBH}70495/ij/01202210130039` }, CONTRATOS],
      },
      {
        programa: "UAPI Ano II: A Terceira Idade Faz, Conhece, Aprende e Joga",
        tema: UAPI,
        descricao: "Termo de fomento FUMID 2020-0011.",
        inicio: "2021-12-07",
        termino: "2023-04-14",
        valor: 2133160.76,
        assinatura: "2020-12-09",
        estados: ["MG"],
        territorio: "Belo Horizonte",
        fontes: [{ titulo: "PBH, Portal das Parcerias: FUMID 2020-0011", url: `${PBH}60054/ij/01202010180011` }, CONTRATOS],
      },
      {
        programa: "Rede de Apoio ao Envelhecimento Ativo",
        tema: UAPI,
        descricao: "Termo de fomento FUMID 2020-0001, com aditivo de readequação do orçamento e do cronograma.",
        inicio: "2020-03-09",
        termino: "2022-07-07",
        valor: 1217600,
        assinatura: "2020-03-09",
        estados: ["MG"],
        territorio: "Belo Horizonte",
        fontes: [{ titulo: "PBH, Portal das Parcerias: FUMID 2020-0001", url: `${PBH}40868/ij/01202010180001` }, CONTRATOS],
      },
      {
        programa: "UAPI Ano I: A Terceira Idade Faz, Conhece, Aprende e Joga",
        tema: UAPI,
        descricao: "Termo de fomento FMI 2017-0020.",
        inicio: "2017-08-30",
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
        descricao: "Promover a trabalhabilidade de pessoas idosas. Termo TFM/032/2023/SMDHC/FMID (18 meses).",
        inicio: "2023-06-01",
        termino: "2024-12-31",
        valor: 3937058,
        assinatura: "2023-05-18",
        estados: ["SP"],
        territorio: "São Paulo (capital)",
        fontes: [{ titulo: "SMDHC: Parcerias FMID 2023", url: `${SMDHC}363386` }, CONTRATOS],
      },
      {
        programa: "UAPI: Núcleo de Promoção do Acesso a Direitos",
        tema: UAPI,
        descricao: "Campanhas educativas sobre os direitos da pessoa idosa. Termo TFM/033/2023/SMDHC/FMID (12 meses).",
        inicio: "2023-06-01",
        termino: "2024-06-30",
        valor: 515811.71,
        assinatura: "2023-05-04",
        estados: ["SP"],
        territorio: "São Paulo (capital)",
        fontes: [{ titulo: "SMDHC: Parcerias FMID 2023", url: `${SMDHC}363386` }, CONTRATOS],
      },
      {
        programa: "UAPI: Escola da Maturidade",
        tema: UAPI,
        descricao: "Envelhecimento ativo e saudável por atividades educativas. Termo TFM/054/2021/SMDHC/FMID (24 meses).",
        inicio: "2021-12-15",
        termino: "2023-12-15",
        valor: 3269102.32,
        assinatura: "2021-12-14",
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
    situacao: "anterior",
    apelidos: ["divinopolis"],
    parcerias: [
      {
        programa: "UAPI Ano II: A Terceira Idade Faz, Conhece, Aprende e Joga",
        tema: UAPI,
        descricao: "Termo de fomento: proposta educacional intergeracional, com cursos para a terceira idade.",
        inicio: "2022-08-01",
        termino: "2024-12-03",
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
    situacao: "anterior",
    apelidos: ["biopark", "donaduzzi"],
    parcerias: [
      {
        programa: "Pós-graduação lato sensu híbrida",
        tema: "Prestação de serviço educacional",
        descricao: "Prestação de serviço durante o curso de pós-graduação; aditivo pela troca de razão social.",
        inicio: "2021-01-28",
        termino: "2022-07-27",
        valor: null,
        estados: ["PR"],
        territorio: "Toledo (PR)",
        fontes: [CONTRATOS],
      },
    ],
  },
];

const hojeIso = (hoje: Date) => hoje.toISOString().slice(0, 10);

/** Parceria em vigência: começou e o término (se houver) ainda não passou. Sem término = não conta como vigente. */
export const vigente = (p: Parceria, hoje = new Date()) =>
  p.termino != null && p.termino >= hojeIso(hoje) && (p.inicio == null || p.inicio <= hojeIso(hoje));

/** Situação do financiador: vira "atual" sozinha enquanto houver parceria vigente. */
export const situacaoDe = (f: Financiador, hoje = new Date()): Situacao =>
  f.parcerias.some((p) => vigente(p, hoje)) ? "atual" : f.situacao;

/** Dias até o término (negativo = já terminou; null = sem término). */
export function diasParaTerminar(p: Parceria, hoje = new Date()): number | null {
  if (!p.termino) return null;
  return Math.ceil((Date.parse(`${p.termino}T00:00:00Z`) - Date.parse(`${hojeIso(hoje)}T00:00:00Z`)) / 86400000);
}

/** Vigente e terminando em até 18 meses: hora de preparar a renovação com os resultados em mãos. */
export function renovacaoProxima(p: Parceria, hoje = new Date()): boolean {
  const d = diasParaTerminar(p, hoje);
  return vigente(p, hoje) && d != null && d <= 548;
}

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

/**
 * Versão do financiador para quem NÃO está no modo proprietário (lib/modo.ts).
 * A lista de contratos da equipe é interna: some a fonte e, nas parcerias que a citam,
 * somem vigência e objeto. Parceria sem fonte aberta some inteira, e o financiador
 * sem nenhuma fonte aberta também (null).
 * A situação ("Financia hoje", "Já financiou") é calculada antes, com a vigência completa.
 */
export function paraVisitante(f: Financiador): Financiador | null {
  const parcerias = f.parcerias
    .filter((p) => p.fontes.some((fo) => !fo.interna))
    .map((p) => {
      if (!p.fontes.some((fo) => fo.interna)) return p;
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { inicio, termino, descricao, ...aberto } = p;
      return { ...aberto, fontes: p.fontes.filter((fo) => !fo.interna) };
    });
  return parcerias.length ? { ...f, situacao: situacaoDe(f), parcerias } : null;
}

export const totalDivulgado = (f: Financiador) => f.parcerias.reduce((s, p) => s + (p.valor ?? 0), 0);

/** Ano mais recente de término (ou de início) entre as parcerias: para ordenar quem financiou por último. */
const ultimoAno = (f: Financiador) =>
  Math.max(...f.parcerias.map((p) => Number((p.termino ?? p.inicio ?? "0").slice(0, 4))));

/** Ordem dentro de cada tipo: quem financia hoje primeiro, depois a relação mais recente, depois maior valor. */
const ORDEM_SITUACAO: Situacao[] = ["atual", "confirmar", "anterior", "prospeccao"];
export const ordenar = (a: Financiador, b: Financiador) =>
  ORDEM_SITUACAO.indexOf(situacaoDe(a)) - ORDEM_SITUACAO.indexOf(situacaoDe(b)) ||
  ultimoAno(b) - ultimoAno(a) ||
  totalDivulgado(b) - totalDivulgado(a);
