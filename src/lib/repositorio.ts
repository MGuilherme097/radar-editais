// Repositório de registros em conselhos e documentos de habilitação (fase 2, 26/11/2026).
// Fonte: conhecimento/base-fundos-conselhos.md (pasta OneDrive "Radar de editais"), que reúne o que os
// agentes prospector-fundos e mapeador-documental apuraram (SP e MG) e as pastas BA_Conselhos_Registro.
// Regras combinadas com a equipe:
// - o app só SINALIZA se o documento existe e até quando vale; não guarda arquivo nem link (links ficam para depois);
// - nenhum nome de pessoa: dirigentes aparecem só pela função ("representante legal", "diretoria");
// - territórios de 2027 ainda sem pesquisa aparecem como "a mapear".
// A situação de cada documento sai da validade: com data passada, vira "vencido" sozinho.
// Roda no navegador e no servidor (sem acesso a disco).

/** Data em que esta base foi conferida pela última vez. */
export const ATUALIZADO_EM = "2026-11-26";

// ---------------------------------------------------------------- documentos

export const GRUPOS_DOC = {
  constituicao: "Constituição da entidade",
  diretoria: "Diretoria e representante legal",
  certidoes: "Certidões e regularidade fiscal",
  contabil: "Contábil e atividades",
  local: "Presença local e funcionamento",
} as const;
export type GrupoDoc = keyof typeof GRUPOS_DOC;

/** O que a equipe informou sobre o documento (sem data). */
export type SituacaoInformada = "temos" | "ressalva" | "parcial" | "falta" | "confirmar";

export type Documento = {
  id: string;
  nome: string;
  grupo: GrupoDoc;
  /** Onde se obtém. */
  emissor: string;
  /** Regra de validade, como as normas descrevem. */
  regra: string;
  situacao: SituacaoInformada;
  /** Data até a qual o documento que temos vale (AAAA-MM-DD). */
  validoAte?: string;
  nota?: string;
};

export const DOCUMENTOS: Documento[] = [
  // Constituição
  {
    id: "estatuto",
    nome: "Estatuto social consolidado e registrado",
    grupo: "constituicao",
    emissor: "Cartório de Registro Civil de Pessoas Jurídicas",
    regra: "Vale até a próxima alteração",
    situacao: "temos",
    nota: "AGE de 09/08/2024, registrado em 07/11/2024. O CMDCA/SP pede que o estatuto preveja atendimento a 0–17 anos: conferir a redação.",
  },
  {
    id: "ata-fundacao",
    nome: "Ata de fundação",
    grupo: "constituicao",
    emissor: "Cartório (constituição em 18/11/2005)",
    regra: "Permanente",
    situacao: "falta",
    nota: "Não localizada nas pastas. Pedir ao jurídico ou ao cartório.",
  },
  {
    id: "cnpj",
    nome: "Cartão CNPJ",
    grupo: "constituicao",
    emissor: "Receita Federal",
    regra: "Emitido no ano do pedido (CMDCA/BH: até 180 dias)",
    situacao: "temos",
    validoAte: "2026-12-31",
    nota: "Matriz emitida em 23/11/2026. O da filial SP é de 2025: reemitir. Usar o CNPJ da unidade do território (matriz ou filial).",
  },
  {
    id: "tempo-cnpj",
    nome: "CNPJ com mais de 2 anos",
    grupo: "constituicao",
    emissor: "Receita Federal",
    regra: "Requisito de elegibilidade",
    situacao: "temos",
    nota: "Entidade constituída em 2005.",
  },
  {
    id: "regimento",
    nome: "Regimento interno",
    grupo: "constituicao",
    emissor: "A própria entidade",
    regra: "Vale até a próxima alteração",
    situacao: "confirmar",
    nota: "Pedido pelo CAGEC e pelo sistema do CONDECA. Confirmar se existe.",
  },
  // Diretoria
  {
    id: "ata-eleicao",
    nome: "Ata de eleição e posse da diretoria atual",
    grupo: "diretoria",
    emissor: "Cartório (ata registrada)",
    regra: "Mandato vigente",
    situacao: "ressalva",
    nota: "Temos a AGE de 30/04/2024, registrada em 28/08/2024. O mandato venceu em 21/09/2026 e o Estatuto (art. 26 §1º) prorroga até a nova eleição, mas os conselhos pedem a ata ATUAL. Confirmar com o jurídico se houve eleição em 2026.",
  },
  {
    id: "relacao-diretoria",
    nome: "Relação qualificada da diretoria, registrada em cartório",
    grupo: "diretoria",
    emissor: "Entidade + cartório",
    regra: "Acompanha o mandato",
    situacao: "parcial",
    nota: "Rascunho em papel timbrado pronto. Falta registrar em cartório.",
  },
  {
    id: "rg-cpf-rep",
    nome: "RG e CPF do representante legal",
    grupo: "diretoria",
    emissor: "Representante legal",
    regra: "Documento pessoal",
    situacao: "falta",
    nota: "Não está nas pastas. Pedir na hora do protocolo.",
  },
  {
    id: "residencia-rep",
    nome: "Comprovante de residência do representante legal",
    grupo: "diretoria",
    emissor: "Representante legal",
    regra: "Recente",
    situacao: "falta",
  },
  {
    id: "antecedentes",
    nome: "Certidões de antecedentes (cíveis e criminais) de toda a diretoria",
    grupo: "diretoria",
    emissor: "Tribunais estaduais e Justiça Federal",
    regra: "Validade curta (TJDFT: 30 dias): emitir perto do protocolo",
    situacao: "parcial",
    validoAte: "2026-12-23",
    nota: "Só há a certidão TJDFT da presidência, emitida em 23/11/2026. Faltam os demais dirigentes e as certidões estaduais (TJ-SP, TJ-BA) e federais.",
  },
  {
    id: "responsavel-tecnico",
    nome: "Indicação de responsável técnico com registro profissional",
    grupo: "diretoria",
    emissor: "Entidade",
    regra: "Acompanha a inscrição",
    situacao: "falta",
    nota: "Exigido pelos conselhos da pessoa idosa na BA (base estadual CEPI-BA 10/2025).",
  },
  // Certidões
  {
    id: "cnd-federal",
    nome: "CND federal (tributos federais e Dívida Ativa da União)",
    grupo: "certidoes",
    emissor: "Receita Federal / PGFN",
    regra: "Vigente",
    situacao: "temos",
    validoAte: "2027-03-10",
  },
  {
    id: "cndt",
    nome: "Certidão negativa de débitos trabalhistas (CNDT)",
    grupo: "certidoes",
    emissor: "TST",
    regra: "Vigente",
    situacao: "temos",
    validoAte: "2027-02-05",
  },
  {
    id: "crf",
    nome: "Certificado de Regularidade do FGTS (CRF)",
    grupo: "certidoes",
    emissor: "Caixa",
    regra: "Vigente",
    situacao: "temos",
    validoAte: "2026-11-11",
    nota: "O último localizado é o da filial SP. Reemitir.",
  },
  {
    id: "ctm-sp",
    nome: "Certidão Conjunta de Tributos Municipais (São Paulo)",
    grupo: "certidoes",
    emissor: "Prefeitura de São Paulo",
    regra: "Vigente",
    situacao: "temos",
    validoAte: "2026-12-26",
    nota: "Da filial SP (0003-90).",
  },
  {
    id: "cnd-estadual-sp",
    nome: "CND estadual (São Paulo)",
    grupo: "certidoes",
    emissor: "Sefaz-SP / PGE-SP",
    regra: "Vigente",
    situacao: "temos",
    validoAte: "2027-03-13",
  },
  {
    id: "cadin-sp",
    nome: "CADIN estadual e municipal (São Paulo)",
    grupo: "certidoes",
    emissor: "Estado e Prefeitura de SP",
    regra: "Consulta vigente",
    situacao: "temos",
    validoAte: "2026-12-14",
    nota: "O CADIN estadual vale até 14/12/2026. O municipal também foi emitido, sem validade anotada.",
  },
  {
    id: "cnd-mg",
    nome: "Certidão de débitos estaduais (Minas Gerais)",
    grupo: "certidoes",
    emissor: "SEF-MG",
    regra: "Vigente",
    situacao: "falta",
  },
  {
    id: "cnd-bh",
    nome: "CND municipal (Belo Horizonte)",
    grupo: "certidoes",
    emissor: "Prefeitura de Belo Horizonte",
    regra: "Vigente",
    situacao: "temos",
    validoAte: "2026-11-04",
    nota: "Da filial 0004-71. Reemitir.",
  },
  {
    id: "cnd-sede",
    nome: "CND municipal da sede (Santos)",
    grupo: "certidoes",
    emissor: "Prefeitura de Santos",
    regra: "Vigente",
    situacao: "confirmar",
    nota: "O CAGEC pede a certidão municipal da sede. Não localizada nas pastas.",
  },
  // Contábil e atividades
  {
    id: "contabil",
    nome: "Demonstrações contábeis de 2 exercícios (balanço e DRE / ECF)",
    grupo: "contabil",
    emissor: "Contabilidade",
    regra: "Últimos exercícios fechados",
    situacao: "confirmar",
    nota: "Pedido pelo CRCE, pelo CENTS e na formalização do CONDECA.",
  },
  {
    id: "relatorio",
    nome: "Relatório de atividades / institucional",
    grupo: "contabil",
    emissor: "A própria entidade",
    regra: "Ano anterior (CRCE: 2 anos)",
    situacao: "temos",
    nota: "Relatório de Sustentabilidade 2025. Serve de base. Alguns conselhos pedem modelo próprio.",
  },
  // Local
  {
    id: "presenca-sp",
    nome: "Sede ou filial em São Paulo (capital)",
    grupo: "local",
    emissor: "Receita Federal",
    regra: "Requisito de elegibilidade",
    situacao: "temos",
    nota: "Filial 0003-90 (Mooca). Exigida pelo FUMCAD.",
  },
  {
    id: "presenca-bh",
    nome: "Sede ou instalações em Belo Horizonte",
    grupo: "local",
    emissor: "Entidade",
    regra: "Requisito de elegibilidade",
    situacao: "confirmar",
    nota: "Exigida pelo FMDCA/BH e pelo FUMID. Há a filial 0004-71: confirmar o endereço e se serve de local de execução.",
  },
  {
    id: "presenca-ba",
    nome: "Endereço de execução na Bahia (filial ou cessão de espaço da IES)",
    grupo: "local",
    emissor: "Decisão interna + IES",
    regra: "Bloqueante para todos os conselhos da BA",
    situacao: "falta",
    nota: "Definir, por município, o endereço de execução (campus por cessão ou comodato) e se haverá filial na BA. Inclui o comprovante de endereço (até 180 dias).",
  },
  {
    id: "endereco-sede",
    nome: "Comprovante de endereço da sede (até 90 dias)",
    grupo: "local",
    emissor: "Entidade",
    regra: "Até 90 dias",
    situacao: "confirmar",
  },
  {
    id: "alvara",
    nome: "Alvará de funcionamento do local de execução",
    grupo: "local",
    emissor: "Prefeitura (+ termo de cessão, se for campus)",
    regra: "Vigente",
    situacao: "falta",
    nota: "Pedido pelo CEI/MG e pelos conselhos da pessoa idosa na BA (com fotos e visita técnica).",
  },
];

// ---------------------------------------------------------------- registros

export const ETAPAS = {
  "a-mapear": { nome: "A mapear", dica: "Ainda não pesquisado." },
  consulta: { nome: "Consulta prévia", dica: "O conselho não publica regra: enviar ofício antes de montar o pedido." },
  "nao-iniciado": { nome: "Não iniciado", dica: "Regra conhecida, pedido ainda não montado." },
  montagem: { nome: "Em montagem", dica: "Documentos sendo reunidos." },
  protocolado: { nome: "Protocolado", dica: "Pedido entregue, aguardando análise." },
  ativo: { nome: "Ativo", dica: "Registro ou cadastro vigente." },
} as const;
export type Etapa = keyof typeof ETAPAS;

export const PUBLICOS = {
  crianca: "Criança e adolescente",
  idoso: "Pessoa idosa",
  transversal: "Cadastro transversal",
} as const;
export type Publico = keyof typeof PUBLICOS;

/** [V] verificado no texto oficial · [NC] não confirmado · [I] inferido. */
export type Confianca = "V" | "NC" | "I";

/** Documento exigido. `condicional` explica quando ele é pedido. */
export type Exigencia = { doc: string; condicional?: string };

/** Formulário ou peça do próprio conselho (cada registro tem a sua). */
export type Proprio = { nome: string; situacao: SituacaoInformada; nota?: string; condicional?: string };

/** `registro`: exigido para o registro; `captacao`: exigido só para captar ou celebrar no fundo. */
export type Dependencia = { id: string; motivo: string; fase: "registro" | "captacao" };

export type Fundo = {
  nome: string;
  comoChega: string;
  janela: string;
  /** Documentos exigidos só para captar ou celebrar. */
  exige?: string[];
};

export type Registro = {
  id: string;
  sigla: string;
  nome: string;
  uf: string;
  municipio?: string;
  publico: Publico;
  /** Cadastros (CRCE, CAGEC, CENTS) não são conselhos, mas destravam vários registros. */
  tipo: "conselho" | "cadastro";
  /** O que o órgão faz com a OSC. */
  papel: string;
  etapa: Etapa;
  /** Quando ativo: data até a qual o registro vale (AAAA-MM-DD). */
  ativoAte?: string;
  canal?: string;
  validade?: string;
  exige: Exigencia[];
  proprios: Proprio[];
  dependeDe: Dependencia[];
  fundo?: Fundo;
  alerta?: string;
  confianca: Confianca;
};

const BASE_CRIANCA_BA: Exigencia[] = [
  { doc: "presenca-ba" },
  { doc: "estatuto" },
  { doc: "ata-eleicao" },
  { doc: "cnpj" },
  { doc: "rg-cpf-rep" },
  { doc: "antecedentes" },
  { doc: "relatorio" },
];
const BASE_IDOSO_BA: Exigencia[] = [
  ...BASE_CRIANCA_BA,
  { doc: "responsavel-tecnico" },
  { doc: "alvara", condicional: "Base estadual CEPI-BA; costuma haver visita técnica" },
];
const propriosConsulta = (): Proprio[] => [
  { nome: "Ofício de consulta prévia", situacao: "parcial", nota: "Rascunho em papel timbrado pronto. Falta enviar." },
  { nome: "Requerimento de registro", situacao: "parcial", nota: "Rascunho timbrado. Trocar pelo formulário do conselho, se houver." },
  { nome: "Plano de trabalho", situacao: "parcial", nota: "Roteiro timbrado gerado." },
];

/** Conselho da BA sem regra publicada: checklist provável até a resposta do ofício. */
function conselhoBA(
  id: string,
  sigla: string,
  nome: string,
  municipio: string,
  publico: "crianca" | "idoso",
  fundo: Fundo,
  extra: Partial<Registro> = {},
): Registro {
  return {
    id,
    sigla,
    nome,
    uf: "BA",
    municipio,
    publico,
    tipo: "conselho",
    papel: publico === "crianca" ? "Registra a entidade (ECA, arts. 90–91)" : "Inscreve a entidade (Estatuto da Pessoa Idosa, art. 48)",
    etapa: "consulta",
    exige: publico === "crianca" ? BASE_CRIANCA_BA : BASE_IDOSO_BA,
    proprios: propriosConsulta(),
    dependeDe: [],
    fundo,
    confianca: "NC",
    ...extra,
  };
}

export const REGISTROS: Registro[] = [
  // ---------------- São Paulo (capital)
  {
    id: "cmdca-sp",
    sigla: "CMDCA/SP",
    nome: "Conselho Municipal dos Direitos da Criança e do Adolescente de São Paulo",
    uf: "SP",
    municipio: "São Paulo",
    publico: "crianca",
    tipo: "conselho",
    papel: "Registra a entidade (Res. 148/CMDCA-SP/2022). Aceita atendimento indireto: assessoramento, estudos e pesquisas.",
    etapa: "montagem",
    canal: "SP156, serviço 4021. Vale o protocolo da Secretaria Executiva, não o número automático do SP156.",
    validade: "2 anos no 1º registro, 4 na renovação. Análise em até 90 dias.",
    exige: [{ doc: "estatuto" }, { doc: "ata-eleicao" }, { doc: "antecedentes" }, { doc: "cnpj" }, { doc: "ctm-sp" }],
    proprios: [
      { nome: "Ofício de requerimento (Anexo I)", situacao: "parcial" },
      { nome: "Plano de trabalho para registro (Anexo II)", situacao: "parcial" },
      {
        nome: "Inscrição de programa por local (licença, AVCB, COVISA)",
        situacao: "confirmar",
        condicional: "Só se houver programa executado em local próprio (Res. 149/2022, serviço 4022)",
      },
    ],
    dependeDe: [{ id: "cents", motivo: "CENTS na celebração do FUMCAD", fase: "captacao" }],
    fundo: {
      nome: "FUMCAD",
      comoChega: "Certificado de captação (CAC) por edital, válido por 2 anos. Capta 111,11% e 10% fica no fundo. Celebra com ≥ 50% captado.",
      janela: "Edital anual (2025: publicação em 29/04, entrega de 23 a 27/06). Edital 2026 não publicado.",
      exige: ["presenca-sp", "tempo-cnpj", "crf", "cnd-federal", "cadin-sp"],
    },
    confianca: "V",
  },
  {
    id: "cmi-sp",
    sigla: "CMI/SP",
    nome: "Conselho Municipal da Pessoa Idosa de São Paulo",
    uf: "SP",
    municipio: "São Paulo",
    publico: "idoso",
    tipo: "conselho",
    papel: "Registra PROJETOS, não a entidade (Res. 12/GCMI/2019). Só protocola a documentação completa.",
    etapa: "montagem",
    canal: "E-mail cmiregistro@prefeitura.sp.gov.br",
    validade: "2 anos. Renovar 30 dias antes.",
    exige: [{ doc: "cnpj" }, { doc: "estatuto" }, { doc: "ata-eleicao" }],
    proprios: [
      { nome: "Ofício de requerimento (Anexo I)", situacao: "parcial", nota: "Faltam data, contatos, dados do projeto e assinatura." },
      { nome: "Projeto detalhado (Anexo II)", situacao: "falta" },
    ],
    dependeDe: [{ id: "cents", motivo: "CENTS na celebração do FMID", fase: "captacao" }],
    fundo: {
      nome: "FMID",
      comoChega: "Certificado de captação por edital. Na inscrição, aceitava o protocolo de intenção de registro.",
      janela: "Edital 008/2026 encerrado em 06/11/2026. Resultado e CAC em 30/04/2027.",
      exige: ["tempo-cnpj"],
    },
    alerta: "Público mínimo de 80% de pessoas idosas, ou 50% em projeto intergeracional.",
    confianca: "V",
  },
  {
    id: "cents",
    sigla: "CENTS",
    nome: "Cadastro Municipal Único de Entidades (Prefeitura de São Paulo)",
    uf: "SP",
    municipio: "São Paulo",
    publico: "transversal",
    tipo: "cadastro",
    papel: "Cadastro municipal exigido na celebração do FUMCAD e do FMID (Portaria SMG 34/2017, alt. SEGES 45/2022).",
    etapa: "ativo",
    ativoAte: "2028-01-10",
    canal: "cents@prefeitura.sp.gov.br",
    validade:
      "5 anos. CRC (Organizações Parceiras do Terceiro Setor) da filial SP 0003-90, expedido em 11/01/2023 e válido até 10/01/2028. Renovar a partir de 30 dias antes.",
    exige: [{ doc: "estatuto" }, { doc: "ata-fundacao" }, { doc: "ata-eleicao" }, { doc: "contabil" }, { doc: "cnpj" }],
    proprios: [{ nome: "Requerimento de renovação", situacao: "falta", nota: "Só na renovação (a partir de dez/2027)." }],
    dependeDe: [],
    confianca: "V",
  },
  // ---------------- Estado de SP
  {
    id: "crce",
    sigla: "CRCE",
    nome: "Certificado de Regularidade Cadastral de Entidades (Estado de SP)",
    uf: "SP",
    publico: "transversal",
    tipo: "cadastro",
    papel: "Cadastro estadual exigido pelo FEDCA (CONDECA) e pelo Fundo Estadual do Idoso (Decreto 70.246/2025; Res. CGE 15/2026).",
    etapa: "nao-iniciado",
    canal: "CGE-SP (sistema CEE)",
    validade: "4 anos",
    exige: [
      { doc: "tempo-cnpj" },
      { doc: "estatuto" },
      { doc: "relatorio" },
      { doc: "ata-eleicao" },
      { doc: "relacao-diretoria" },
      { doc: "contabil" },
      { doc: "cnd-federal" },
      { doc: "cndt" },
      { doc: "crf" },
      { doc: "cnd-estadual-sp" },
    ],
    proprios: [{ nome: "Declarações e comprovação das condições de funcionamento", situacao: "falta" }],
    dependeDe: [],
    alerta: "Regra de transição do CRCE antigo não confirmada.",
    confianca: "V",
  },
  {
    id: "condeca",
    sigla: "CONDECA/SP",
    nome: "Conselho Estadual dos Direitos da Criança e do Adolescente de SP",
    uf: "SP",
    publico: "crianca",
    tipo: "conselho",
    papel: "Não registra OSC: exige registro (ou protocolo) no CMDCA do município, cadastro no sistema CONDECA e CRCE.",
    etapa: "nao-iniciado",
    canal: "condeca.sp.gov.br/sistema · projetoscondeca@sp.gov.br",
    exige: [{ doc: "cnpj" }, { doc: "estatuto" }, { doc: "regimento" }, { doc: "ata-eleicao" }],
    proprios: [{ nome: "Cadastro no sistema CONDECA (CNAE, logo, diretoria, abertura de conta)", situacao: "falta" }],
    dependeDe: [
      { id: "cmdca-sp", motivo: "Registro ou protocolo no CMDCA do município", fase: "registro" },
      { id: "crce", motivo: "CRCE regular", fase: "registro" },
    ],
    fundo: {
      nome: "FEDCA",
      comoChega: "Edital por ciclo. Na formalização: balanço com contador, CADIN, e-CRDA, conta no Banco do Brasil e carta do doador.",
      janela: "Edital 02/2025-26 encerrado. Próximo ciclo provável em 2027-28 (não confirmado).",
      exige: ["contabil", "cadin-sp"],
    },
    confianca: "V",
  },
  {
    id: "cei-sp",
    sigla: "CEI/SP",
    nome: "Conselho Estadual da Pessoa Idosa de SP",
    uf: "SP",
    publico: "idoso",
    tipo: "conselho",
    papel: "No último edital de projetos, exigia CNPJ com mais de 2 anos e CRCE. Registro em CMI não estava explícito.",
    etapa: "nao-iniciado",
    canal: "parceriascei@sp.gov.br",
    exige: [{ doc: "tempo-cnpj" }],
    proprios: [],
    dependeDe: [{ id: "crce", motivo: "CRCE regular", fase: "registro" }],
    fundo: {
      nome: "Fundo Estadual do Idoso (SP)",
      comoChega: "Edital de projetos.",
      janela: "Último edital de projetos: 01/SEDS/CEI/2023. O de 2026 era de assessoria ao conselho, não de projetos.",
    },
    confianca: "V",
  },
  // ---------------- Belo Horizonte
  {
    id: "cmdca-bh",
    sigla: "CMDCA/BH",
    nome: "Conselho Municipal dos Direitos da Criança e do Adolescente de Belo Horizonte",
    uf: "MG",
    municipio: "Belo Horizonte",
    publico: "crianca",
    tipo: "conselho",
    papel: "Registra a entidade (Res. 116/2015; renovação pela Res. 125/2016, com atestados do CT, MP e Vara).",
    etapa: "nao-iniciado",
    canal: "criancacreimp@pbh.gov.br",
    validade: "Não confirmada",
    exige: [
      { doc: "estatuto" },
      { doc: "ata-eleicao" },
      { doc: "rg-cpf-rep" },
      { doc: "residencia-rep" },
      { doc: "cnpj" },
      { doc: "cnd-federal" },
      { doc: "crf" },
    ],
    proprios: [
      { nome: "Requerimento de registro (formulário próprio)", situacao: "falta" },
      { nome: "Proposta de trabalho, uma por programa", situacao: "falta" },
      { nome: "Atestados do Conselho Tutelar, Promotoria e Vara", situacao: "falta", condicional: "Só na renovação" },
    ],
    dependeDe: [],
    fundo: {
      nome: "FMDCA/BH",
      comoChega: "Certificado de captação (24+24 meses). Capta 1,25× o valor e 20% fica no fundo. Celebra com ≥ 20% captado.",
      janela: "Edital 001/2024 (rodadas de 2024 a 2026) encerrado. Nada publicado para 2027. Eixo 2 (redes, formação, socioemocional) é aderente.",
      exige: ["presenca-bh"],
    },
    alerta: "Validade, prazo de análise e aceitação de atendimento indireto não confirmados: o texto integral da Res. 116/2015 não foi lido.",
    confianca: "NC",
  },
  {
    id: "cmi-bh",
    sigla: "CMI/BH",
    nome: "Conselho Municipal da Pessoa Idosa de Belo Horizonte",
    uf: "MG",
    municipio: "Belo Horizonte",
    publico: "idoso",
    tipo: "conselho",
    papel: "Inscrição de programa (Res. 02/2021), com visita técnica.",
    etapa: "consulta",
    canal: "cmi.bh@pbh.gov.br · plenária na 2ª quarta-feira do mês",
    exige: [{ doc: "estatuto" }, { doc: "ata-eleicao" }, { doc: "cnpj" }],
    proprios: [{ nome: "Lista de documentos da Res. 02/2021", situacao: "confirmar", nota: "O DOM bloqueia acesso automatizado. Pedir ao conselho." }],
    dependeDe: [],
    fundo: {
      nome: "FUMID/BH",
      comoChega: "Certificado de captação de 18 meses. Celebra com ≥ 20% captado.",
      janela: "Edital 02/2024. Próximo não publicado.",
      exige: ["presenca-bh"],
    },
    confianca: "NC",
  },
  // ---------------- Estado de MG
  {
    id: "cagec",
    sigla: "CAGEC",
    nome: "Cadastro Geral de Convenentes (Estado de MG)",
    uf: "MG",
    publico: "transversal",
    tipo: "cadastro",
    papel: "Obrigatório para qualquer parceria com o Estado de MG (Decreto 47.132/2017). Na celebração há 15 dias preclusivos para apresentar o CRC: fazer já.",
    etapa: "nao-iniciado",
    canal: "portalcagec.mg.gov.br (login gov.br). A solicitação é excluída se não for enviada em 14 dias úteis.",
    validade: "O CRC fica irregular se algum documento vencer.",
    exige: [
      { doc: "tempo-cnpj" },
      { doc: "endereco-sede" },
      { doc: "estatuto" },
      { doc: "regimento" },
      { doc: "ata-eleicao" },
      { doc: "relacao-diretoria" },
      { doc: "rg-cpf-rep" },
      { doc: "crf" },
      { doc: "cnd-federal" },
      { doc: "cndt" },
      { doc: "cnd-mg" },
      { doc: "cnd-sede" },
    ],
    proprios: [{ nome: "Solicitação no portal, com selfie do representante legal", situacao: "falta" }],
    dependeDe: [],
    confianca: "V",
  },
  {
    id: "cedca-mg",
    sigla: "CEDCA/MG",
    nome: "Conselho Estadual dos Direitos da Criança e do Adolescente de MG",
    uf: "MG",
    publico: "crianca",
    tipo: "conselho",
    papel: "Não registra OSC: o FIA exige registro em CMDCA de qualquer município de MG.",
    etapa: "nao-iniciado",
    canal: "cedca@social.mg.gov.br · (31) 3270-3643",
    exige: [],
    proprios: [{ nome: "Plano de trabalho, projeto descritivo e planilha orçamentária (anexos do edital)", situacao: "falta", condicional: "Na inscrição do edital" }],
    dependeDe: [
      { id: "cmdca-bh", motivo: "Registro ativo em CMDCA de município de MG", fase: "registro" },
      { id: "cagec", motivo: "CAGEC com CRC regular", fase: "registro" },
    ],
    fundo: {
      nome: "FIA/MG",
      comoChega: "Chancela (Res. CEDCA 48/2012): o projeto capta doação incentivada, 80% vai para o projeto e 20% para o fundo, depois Termo de Fomento. Máximo de 2 projetos.",
      janela: "Último edital: 02/2019. O Plano de Ação 2026–27 prevê editais para pesquisas, diagnósticos e formação do SGD, sem data. Boa aderência.",
    },
    confianca: "V",
  },
  {
    id: "cei-mg",
    sigla: "CEI/MG",
    nome: "Conselho Estadual da Pessoa Idosa de MG",
    uf: "MG",
    publico: "idoso",
    tipo: "conselho",
    papel: "Tem registro próprio (Res. CEI 2/2022), que não substitui o registro municipal.",
    etapa: "nao-iniciado",
    canal: "Formulário online · cei@social.mg.gov.br",
    validade: "3 anos",
    exige: [{ doc: "estatuto" }, { doc: "alvara" }, { doc: "antecedentes" }],
    proprios: [{ nome: "Formulário digital de cadastro de entidades", situacao: "falta" }],
    dependeDe: [{ id: "cagec", motivo: "CAGEC com CRC regular", fase: "registro" }],
    fundo: {
      nome: "Fundo Estadual do Idoso (MG)",
      comoChega: "Editais de captação 80/20 por 24 meses (2020 e 2021).",
      janela: "O plano de 2026 não prevê edital de projetos de OSC.",
      exige: ["tempo-cnpj"],
    },
    confianca: "V",
  },
  // ---------------- Bahia
  {
    id: "cmdca-ssa",
    sigla: "CMDCA Salvador",
    nome: "Conselho Municipal dos Direitos da Criança e do Adolescente de Salvador",
    uf: "BA",
    municipio: "Salvador",
    publico: "crianca",
    tipo: "conselho",
    papel: "Registra a entidade (Res. 001, 043 e 054/2026). Não registra quem faz SÓ educação formal: indicar um regime do art. 90 do ECA.",
    etapa: "montagem",
    canal: "Só por e-mail: registro.cmdca@salvador.ba.gov.br",
    validade: "2 anos. Renovação 90 dias antes. Análise em até 60 dias, com visita técnica.",
    exige: [
      { doc: "presenca-ba" },
      { doc: "estatuto" },
      { doc: "ata-fundacao" },
      { doc: "ata-eleicao" },
      { doc: "relacao-diretoria" },
      { doc: "cnpj" },
      { doc: "rg-cpf-rep" },
      { doc: "relatorio" },
    ],
    proprios: [
      { nome: "Requerimento de registro (modelo oficial)", situacao: "falta" },
      { nome: "Plano de trabalho (modelo 2026)", situacao: "parcial", nota: "Rascunho timbrado. Indicar o regime do art. 90 do ECA." },
      { nome: "Relatório de atividades (modelo oficial)", situacao: "falta" },
      { nome: "Cadastro de entidades (modelo oficial)", situacao: "falta" },
      { nome: "Título de utilidade pública", situacao: "falta", condicional: "Só se houver (provavelmente não se aplica)" },
      { nome: "Atestado de funcionamento (CMASS ou MP)", situacao: "falta", condicional: "Só se houver (provavelmente não se aplica)" },
    ],
    dependeDe: [],
    fundo: {
      nome: "FMDCA Salvador",
      comoChega: "Autorização de captação por edital (até 2 anos, +1). Retém 10% até R$ 100 mil e 20% acima. Até 3 projetos por janela.",
      janela: "Janelas de 01/abr a 15/mai e de 01/set a 15/out. Próxima: abr–mai/2027.",
      exige: ["presenca-ba"],
    },
    confianca: "V",
  },
  {
    id: "cmpi-ssa",
    sigla: "CMPI Salvador",
    nome: "Conselho Municipal da Pessoa Idosa de Salvador",
    uf: "BA",
    municipio: "Salvador",
    publico: "idoso",
    tipo: "conselho",
    papel: "Inscreve a entidade por filial (Res. CMI 001/2023, art. 10). Visita técnica obrigatória sem aviso.",
    etapa: "montagem",
    canal: "E-mail inscricao.cmi.salvador@salvador.ba.gov.br, com PDF não editável (reconfirmar o endereço em 2026)",
    validade: "2 anos. Renovação até 90 dias antes. Resposta em 60 dias.",
    exige: [
      { doc: "presenca-ba" },
      { doc: "estatuto" },
      { doc: "ata-eleicao" },
      { doc: "rg-cpf-rep" },
      { doc: "antecedentes" },
      { doc: "cnpj" },
      { doc: "responsavel-tecnico" },
      { doc: "alvara" },
    ],
    proprios: [
      { nome: "Requerimento de inscrição (Anexo I)", situacao: "parcial", nota: "Rascunho timbrado." },
      { nome: "Cadastro geral (Anexo II)", situacao: "parcial", nota: "Rascunho timbrado. Assinar e carimbar." },
      { nome: "Indicação do responsável técnico (Anexo IV)", situacao: "parcial" },
      { nome: "Plano de trabalho anual (Anexo III)", situacao: "parcial" },
      { nome: "Relatório de atividades (Anexo VI)", situacao: "parcial" },
      { nome: "Registro fotográfico do local", situacao: "falta" },
    ],
    dependeDe: [],
    fundo: {
      nome: "FMPI Salvador",
      comoChega: "Certificado de autorização para captação (Res. CMI 017/2021), válido por 1 ano. Retenção observada em 2026: 5% a 7%.",
      janela: "Janelas em fevereiro–março e julho–agosto. Diretriz aderente: educação ao longo da vida.",
      exige: ["presenca-ba"],
    },
    alerta: "Muitas inscrições foram canceladas em 2026 por documentos fora do prazo.",
    confianca: "V",
  },
  conselhoBA("cmdca-fsa", "CMDCA Feira de Santana", "Conselho Municipal dos Direitos da Criança e do Adolescente", "Feira de Santana", "crianca", {
    nome: "FMDCA Feira de Santana",
    comoChega: "Chamada pública anual. Exige atestado do CMDCA.",
    janela: "Janeiro a março.",
  }, { canal: "Presencial na Casa dos Conselhos (Rua Osvaldo Cruz, 165), em 2 vias", papel: "Registra a entidade (Lei 3.650/2016, art. 4º). Checklist não publicado." }),
  conselhoBA("cmdpi-fsa", "CMDPI Feira de Santana", "Conselho Municipal de Direitos da Pessoa Idosa", "Feira de Santana", "idoso", {
    nome: "FMDPI Feira de Santana",
    comoChega: "Chamada pública anual. Exige atestado do CMDPI.",
    janela: "Junho e julho.",
  }, { canal: "Casa dos Conselhos. Ficha de inscrição retirada no conselho.", papel: "Inscreve a entidade (Res. 012/2015, que não está online). Inscrição aprovada em plenária e publicada no DOM." }),
  conselhoBA("cmdca-gbi", "CMDCA Guanambi", "Conselho Municipal dos Direitos da Criança e do Adolescente", "Guanambi", "crianca", {
    nome: "FMDCA Guanambi",
    comoChega: "Fundo recebe doações dedutíveis do IR.",
    janela: "Sem edital conhecido.",
  }, { validade: "2 anos (registro e programas)", papel: "Registra a entidade (Lei 1.528/2023). Houve registro de ONG em 2026." }),
  conselhoBA("cmipd-gbi", "CMIPD Guanambi", "Conselho Municipal dos Direitos do Idoso e da Pessoa com Deficiência", "Guanambi", "idoso", {
    nome: "Fundo do idoso de Guanambi",
    comoChega: "Recebe doações dedutíveis do IR (CNPJ do fundo a confirmar).",
    janela: "Sem edital conhecido.",
  }),
  conselhoBA("comdica-brm", "COMDICA Brumado", "Conselho Municipal dos Direitos da Criança e do Adolescente", "Brumado", "crianca", {
    nome: "FMDCA Brumado",
    comoChega: "Fundo existe. Forma de repasse não publicada.",
    janela: "Sem edital conhecido.",
  }),
  conselhoBA("comdib-brm", "COMDIB Brumado", "Conselho Municipal dos Direitos da Pessoa Idosa", "Brumado", "idoso", {
    nome: "FMPI Brumado",
    comoChega: "Fundo ativo (CNPJ a conferir).",
    janela: "Sem edital conhecido.",
  }),
  conselhoBA("cmdca-jac", "CMDCA Jacobina", "Conselho Municipal dos Direitos da Criança e do Adolescente", "Jacobina", "crianca", {
    nome: "FMDCA Jacobina",
    comoChega: "Habilitado no IR. Aprova projetos de OSC com frequência e permite doação dirigida (Lei 1.326/2015, art. 22).",
    janela: "Sem calendário publicado.",
  }),
  conselhoBA("cmdpi-jac", "CMDPI Jacobina", "Conselho Municipal dos Direitos da Pessoa Idosa", "Jacobina", "idoso", {
    nome: "FMDI Jacobina",
    comoChega: "Criado em 2025 (Lei 2.107/2025). Ainda NÃO habilitado na Receita.",
    janela: "Sem edital.",
  }),
  conselhoBA("cmdca-sdb", "CMDCA Senhor do Bonfim", "Conselho Municipal dos Direitos da Criança e do Adolescente", "Senhor do Bonfim", "crianca", {
    nome: "FMCA Senhor do Bonfim",
    comoChega: "Habilitado no IR. Já chancela projeto de OSC (Res. 07 e 08/2026).",
    janela: "Sem calendário publicado.",
  }, { confianca: "V" }),
  conselhoBA("cmdi-sdb", "CMDI Senhor do Bonfim", "Conselho Municipal dos Direitos da Pessoa Idosa", "Senhor do Bonfim", "idoso", {
    nome: "Fundo do idoso de Senhor do Bonfim",
    comoChega: "Fundo NÃO habilitado na Receita.",
    janela: "Sem edital.",
  }),
  conselhoBA("cmdca-irc", "CMDCA Irecê", "Conselho Municipal dos Direitos da Criança e do Adolescente", "Irecê", "crianca", {
    nome: "FMDCA Irecê",
    comoChega: "Habilitado no IR.",
    janela: "Sem edital conhecido.",
  }),
  conselhoBA("cmpi-irc", "CMPI Irecê", "Conselho Municipal da Pessoa Idosa", "Irecê", "idoso", {
    nome: "Fundo do idoso de Irecê",
    comoChega: "Habilitado no IR.",
    janela: "Sem edital conhecido.",
  }),
  conselhoBA("cmdca-ppg", "CMDCA Paripiranga", "Conselho Municipal dos Direitos da Criança e do Adolescente", "Paripiranga", "crianca", {
    nome: "FMDCA Paripiranga",
    comoChega: "Habilitado no IR. Dados do conselho só até 2021.",
    janela: "Sem edital conhecido.",
  }, { alerta: "Conselho e fundo da pessoa idosa não localizados: perguntar no ofício ao CMDCA." }),
];

// ---------------------------------------------------------------- territórios

export type Territorio = {
  uf: string;
  nome: string;
  mapeado: boolean;
  /** Recorte da pesquisa (municípios ou observação). */
  recorte: string;
  /** Decisão que trava o território inteiro. */
  bloqueio?: string;
};

export const TERRITORIOS: Territorio[] = [
  { uf: "SP", nome: "São Paulo", mapeado: true, recorte: "Capital e Estado" },
  { uf: "MG", nome: "Minas Gerais", mapeado: true, recorte: "Belo Horizonte e Estado" },
  {
    uf: "BA",
    nome: "Bahia",
    mapeado: true,
    recorte: "Municípios com unidade do ecossistema: Salvador, Feira de Santana, Guanambi, Brumado, Jacobina, Senhor do Bonfim, Irecê e Paripiranga",
    bloqueio: "Presença local: definir o endereço de execução ou a filial na Bahia antes de qualquer protocolo.",
  },
  { uf: "PR", nome: "Paraná", mapeado: false, recorte: "Sugestão: Curitiba e Estado" },
  { uf: "PA", nome: "Pará", mapeado: false, recorte: "Sugestão: Belém e Estado" },
  { uf: "GO", nome: "Goiás", mapeado: false, recorte: "Sugestão: Goiânia e Estado" },
  { uf: "PE", nome: "Pernambuco", mapeado: false, recorte: "Sugestão: Recife e Estado" },
];

// ---------------------------------------------------------------- cálculos

/** Situação final do documento, considerando a validade. */
export type Estado = "ok" | "vence" | "ressalva" | "parcial" | "vencido" | "falta" | "confirmar";

export const ESTADOS: Record<Estado, { nome: string; dica: string }> = {
  ok: { nome: "Temos", dica: "Disponível e válido." },
  vence: { nome: "Vence em breve", dica: "Válido, mas vence em até 30 dias." },
  ressalva: { nome: "Temos, com ressalva", dica: "Disponível, mas pode não ser aceito (ver a nota)." },
  parcial: { nome: "Em andamento", dica: "Rascunho ou parte do documento pronta." },
  vencido: { nome: "Vencido", dica: "Tínhamos, mas a validade passou: reemitir." },
  falta: { nome: "Falta", dica: "Ainda não temos." },
  confirmar: { nome: "A confirmar", dica: "Não sabemos se temos." },
};

const hojeIso = (hoje: Date) => hoje.toISOString().slice(0, 10);

export function diasAte(iso: string, hoje = new Date()): number {
  return Math.ceil((Date.parse(`${iso}T00:00:00Z`) - Date.parse(`${hojeIso(hoje)}T00:00:00Z`)) / 86400000);
}

function estadoDe(situacao: SituacaoInformada, validoAte: string | undefined, hoje: Date): Estado {
  if (situacao === "temos" || situacao === "ressalva") {
    if (validoAte) {
      const d = diasAte(validoAte, hoje);
      if (d < 0) return "vencido";
      if (d <= 30 && situacao === "temos") return "vence";
    }
    return situacao === "temos" ? "ok" : "ressalva";
  }
  return situacao;
}

export const estadoDoc = (d: Documento, hoje = new Date()): Estado => estadoDe(d.situacao, d.validoAte, hoje);
export const estadoProprio = (p: Proprio, hoje = new Date()): Estado => estadoDe(p.situacao, undefined, hoje);

/** Conta como "temos" na barra de progresso. */
export const disponivel = (e: Estado) => e === "ok" || e === "vence" || e === "ressalva";

const PORID = new Map(DOCUMENTOS.map((d) => [d.id, d]));
export const documento = (id: string): Documento => {
  const d = PORID.get(id);
  if (!d) throw new Error(`Documento desconhecido no repositório: ${id}`);
  return d;
};
const REG = new Map(REGISTROS.map((r) => [r.id, r]));
export const registro = (id: string): Registro => {
  const r = REG.get(id);
  if (!r) throw new Error(`Registro desconhecido no repositório: ${id}`);
  return r;
};

export type Item = { nome: string; estado: Estado; docId?: string; nota?: string; condicional?: string };

/** Itens da checklist de registro (documentos comuns + peças do próprio conselho). */
export function itensDe(r: Registro, hoje = new Date()): Item[] {
  return [
    ...r.exige.map((e) => {
      const d = documento(e.doc);
      return { nome: d.nome, estado: estadoDoc(d, hoje), docId: d.id, nota: d.nota, condicional: e.condicional };
    }),
    ...r.proprios.map((p) => ({ nome: p.nome, estado: estadoProprio(p, hoje), nota: p.nota, condicional: p.condicional })),
  ];
}

export type Progresso = { temos: number; total: number; pendentes: Item[] };

/** Progresso considerando só os itens obrigatórios (os condicionais ficam de fora). */
export function progresso(r: Registro, hoje = new Date()): Progresso {
  const obrig = itensDe(r, hoje).filter((i) => !i.condicional);
  const pendentes = obrig.filter((i) => !disponivel(i.estado));
  return { temos: obrig.length - pendentes.length, total: obrig.length, pendentes };
}

/** Registros que precisam estar ativos (ou protocolados) antes deste. */
export const prerequisitos = (r: Registro) => r.dependeDe.filter((d) => d.fase === "registro");

/** Pré-requisitos que ainda não estão ativos nem protocolados. */
export const aguardando = (r: Registro): Registro[] =>
  prerequisitos(r)
    .map((d) => registro(d.id))
    .filter((x) => x.etapa !== "ativo" && x.etapa !== "protocolado");

/** Todos os documentos em mãos e nenhum pré-requisito pendente. */
export const prontoParaProtocolar = (r: Registro, hoje = new Date()) =>
  r.etapa !== "ativo" && r.etapa !== "protocolado" && progresso(r, hoje).pendentes.length === 0 && aguardando(r).length === 0;

/** Quem depende deste registro (para desenhar as ligações). */
export const dependentesDe = (id: string) => REGISTROS.filter((r) => r.dependeDe.some((d) => d.id === id));

/** Nível no organograma: 0 = não depende de ninguém; 1 = depende de um registro de nível 0; etc. */
export function nivel(r: Registro, visitados = new Set<string>()): number {
  if (visitados.has(r.id)) return 0;
  visitados.add(r.id);
  const pre = r.dependeDe.filter((d) => d.fase === "registro");
  return pre.length ? 1 + Math.max(...pre.map((d) => nivel(registro(d.id), visitados))) : 0;
}

/** Registros que exigem o documento (no registro ou na captação). */
export function usosDe(docId: string): { registro: Registro; fase: "registro" | "captacao" }[] {
  return REGISTROS.flatMap((r): { registro: Registro; fase: "registro" | "captacao" }[] => {
    if (r.exige.some((e) => e.doc === docId && !e.condicional)) return [{ registro: r, fase: "registro" }];
    if (r.fundo?.exige?.includes(docId)) return [{ registro: r, fase: "captacao" }];
    return [];
  });
}

/** Documentos que travam registros, do que trava mais para o que trava menos. */
export function gargalos(hoje = new Date()) {
  // Registros já ativos só voltam a pedir os documentos na renovação: não contam como trava.
  return DOCUMENTOS.map((d) => ({
    doc: d,
    estado: estadoDoc(d, hoje),
    usos: usosDe(d.id).filter((u) => u.registro.etapa !== "ativo"),
  }))
    .filter((g) => !disponivel(g.estado) || g.estado === "ressalva" || g.estado === "vence")
    .filter((g) => g.usos.length > 0)
    .sort((a, b) => b.usos.length - a.usos.length);
}
