// Perfil do Instituto Ânima para a prospecção de editais.
// É a régua da triagem: o que entra, com que nota, e o que cai pelo título mesmo.
// Sem imports: roda no servidor, no cliente e direto no Node (scripts de teste).
//
// Fontes: texto institucional enviado pela equipe em 16/11/2026; PPCs e matrizes curriculares das ofertas
// (pós-graduações 2025-2026 e extensões 2026), enviados em 18/11/2026; descartes registrados no app.

/** Resumo legível (aparece na documentação e serve de base para a análise por IA, quando houver chave). */
export const PERFIL_INSTITUTO = {
  atualizadoEm: "18/11/2026",
  fontes: [
    "Texto institucional (governança, missão e atuação), enviado em 16/11/2026",
    "PPCs de 7 pós-graduações: apresentação, objetivos, perfil do egresso, metodologia e estrutura curricular",
    "Matrizes curriculares das ofertas 2025-2026 e das extensões 2026 (competências e habilidades)",
    "Descartes registrados pela equipe no app",
  ],
  quemSomos:
    "Há 18 anos viabiliza programas educacionais com metodologias autorais, para desenvolver competências gerais, " +
    "específicas por componente e socioemocionais em jovens e adultos.",
  missao:
    "Viabilizar programas educacionais, com metodologias autorais, por meio de parcerias com as redes públicas de " +
    "educação básica, com os conselhos dos direitos dos idosos e com os campos de prática, públicos e privados, de " +
    "educação superior do país. Desde 2021, pelo LIPPE, implementa formação continuada com as Secretarias de " +
    "Educação, com ênfase em temas contemporâneos transversais: Projeto de Vida, Educação Financeira e Tecnologias Digitais.",
  governanca: {
    conselhos: [
      { nome: "Conselho de Administração", papel: "Reúne-se 3 vezes ao ano: aprova o planejamento estratégico e as contas." },
      { nome: "Conselho Fiscal", papel: "Reúne-se 2 vezes ao ano: aprova o orçamento e as demonstrações financeiras auditadas." },
    ],
    diretoriaExecutiva:
      "Responde por toda a gestão do Instituto: planejamento econômico, financeiro e administrativo, programação anual " +
      "das atividades e Relatório de Impacto Social.",
    diretorias: [
      {
        nome: "Educação",
        papel: "Concebe e executa as formações.",
        gerencias: [
          { nome: "Educação Continuada", papel: "Forma a equipe de formadores e opera a plataforma." },
          { nome: "LIPPE", papel: "Laboratório de Inovação em Políticas Públicas Educacionais: elabora e implementa, com as Secretarias de Educação, políticas de formação continuada." },
          { nome: "Conteúdo", papel: "Elabora os conteúdos dos cursos." },
          { nome: "Avaliação", papel: "Planeja, implementa e analisa as avaliações dos programas, com o Comitê Científico." },
        ],
      },
      { nome: "Pesquisa", papel: "Programas de pesquisa com as IES do Ecossistema Ânima.", gerencias: [] },
      { nome: "Administrativa e Financeira", papel: "Infraestrutura física e tecnológica, pessoas, orçamento, finanças, jurídico e compliance.", gerencias: [] },
      { nome: "Impacto Social", papel: "Relações institucionais, comunicação, planejamento estratégico e BI.", gerencias: [] },
    ],
  },
  comoAtua: [
    "Formação continuada de professores das redes públicas, junto às Secretarias de Educação (LIPPE, desde 2021), em cursos de pós-graduação personalizados.",
    "Formulação e implementação de políticas públicas educacionais: matrizes curriculares, planejamento, implementação e avaliação de programas.",
    "Produção de recursos educacionais (materiais de aula, atividades de apoio, avaliações) para a aprendizagem dos jovens.",
    "Parcerias com os conselhos dos direitos da pessoa idosa.",
    "Campos de prática da educação superior e programas de pesquisa com as IES do Ecossistema Ânima.",
  ],
  temasFortes: [
    "Projeto de Vida",
    "Educação Financeira",
    "Tecnologias Digitais e Inteligência Artificial na educação",
    "Competências socioemocionais, saúde mental e clima escolar",
    "Gestão escolar democrática e gestão da aprendizagem",
    "Educação ambiental na escola (oferta nova, extensão no PA em construção)",
  ],
  publicos: [
    "Professores das redes públicas",
    "Coordenadores pedagógicos, diretores e vice-diretores escolares",
    "Gestores e técnicos das Secretarias Municipais de Educação",
    "Estudantes da educação básica (jovens), por meio dos professores",
    "Adultos",
    "Pessoas idosas",
  ],
  /**
   * O que o Instituto oferece de fato (PPCs e matrizes curriculares, 18/11/2026). Todas as ofertas são formação
   * continuada de profissionais da educação básica pública, em parceria com a rede, EaD híbrida (aulas síncronas
   * + trilha assíncrona), com TCC em formato de Projeto de Intervenção na própria escola ou rede.
   */
  ofertas: [
    {
      nome: "Pós em Educação Contemporânea com ênfase em Coordenação Pedagógica",
      carga: "360-380h",
      publico: "coordenadores pedagógicos, gestores e professores (versão própria para a Bahia)",
      competencias: [
        "liderar a formação docente em serviço junto à direção",
        "gestão democrática e clima escolar",
        "tomada de decisão informada por evidências e dados educacionais",
        "neurociência aplicada, planejamento reverso, mediação de conflitos e gestão de crise",
        "educação inclusiva e adaptação curricular",
      ],
    },
    {
      nome: "Pós em Educação Contemporânea com ênfase em Vice-Direção Pedagógica",
      carga: "380h",
      publico: "vice-diretores pedagógicos",
      competencias: [
        "governança escolar, gestão de pessoas e cultura organizacional",
        "formação docente e intervenções orientadas por dados",
        "clima escolar, saúde mental, permanência dos estudantes",
        "implementação do currículo do território e do Projeto Político-Pedagógico",
      ],
    },
    {
      nome: "Especialização em Gestão Escolar Democrática na Educação Básica",
      carga: "360h",
      publico: "diretores e vice-diretores escolares (customizada para a rede estadual da Bahia, base BNC-Diretor)",
      competencias: [
        "liderança educacional e gestão democrática",
        "gestão da aprendizagem: currículo e avaliação com uso de dados",
        "gestão de pessoas, patrimônio, planejamento administrativo e financeiro da escola",
        "clima escolar, neurociência e comunicação não-violenta",
      ],
    },
    {
      nome: "Pós em Gestão da Aprendizagem para Gestores Municipais",
      carga: "360h",
      publico: "gestores das Secretarias Municipais de Educação (com SEC-BA/IAT e UNDIME-BA)",
      competencias: [
        "formulação e implementação de políticas públicas educacionais",
        "gestão da aprendizagem informada por evidências; didática, currículo e avaliação",
        "acompanhamento e monitoramento pedagógico da rede",
        "alfabetização, recomposição das aprendizagens, educação especial inclusiva",
        "clima escolar, neurociência e saúde mental",
      ],
    },
    {
      nome: "Pós em Educação Contemporânea com ênfase em Educação Socioemocional",
      carga: "380h",
      publico: "professores e educadores",
      competencias: [
        "competências socioemocionais integradas ao currículo",
        "autoconhecimento, autorregulação, tomada de decisão responsável",
        "saúde mental, diversidade e propósito de vida",
        "mediação de conflitos, práticas restaurativas, gestão democrática",
      ],
    },
    {
      nome: "Pós em Educação Contemporânea com ênfase em Inovação e Competências Socioemocionais",
      carga: "380h",
      publico: "professores da rede estadual da Bahia",
      competencias: [
        "práticas pedagógicas inovadoras baseadas em evidências",
        "Inteligência Artificial na prática docente",
        "metodologias ativas e práticas gamificadas",
        "consumo na era digital, segurança financeira e proteção digital",
      ],
    },
    {
      nome: "Pós em Educação Contemporânea com ênfase em Educação Financeira",
      carga: "380h",
      publico: "professores",
      competencias: [
        "educação financeira em contexto de escassez, autogestão e resiliência",
        "comportamento financeiro: do impulso à decisão consciente",
        "planejamento financeiro e cidadania financeira",
        "aprendizagem baseada em projetos, práticas transversais e gamificação em educação financeira",
      ],
    },
    {
      nome: "Pós em Educação Contemporânea (núcleo comum) e com ênfase em Educação Ambiental",
      carga: "380h",
      publico: "professores",
      competencias: [
        "educação ambiental crítica, ODS e território",
        "neurociência, agilidade emocional, IA na educação, comportamento financeiro",
      ],
    },
    {
      nome: "Extensão em Educação Socioemocional (BA, MG, PA, SP e ENAP)",
      carga: "80-120h",
      publico: "professores (sem exigência de graduação na BA)",
      competencias: [
        "cognição, emoção e ensino-aprendizagem",
        "aprendizagem centrada no estudante, clima escolar e propósito de vida",
        "aprendizagem socioemocional",
      ],
    },
    {
      nome: "Extensão em Educação Financeira (PA e 60h)",
      carga: "60-120h",
      publico: "professores",
      competencias: [
        "orçamento, consumo consciente, crédito e endividamento",
        "prevenção de riscos, golpes, fraudes, apostas e segurança digital",
        "hábitos financeiros e escassez",
      ],
    },
    {
      nome: "Extensão em Educação Ambiental - Pará (em construção)",
      carga: "3 cursos",
      publico: "professores da rede paraense",
      competencias: [
        "educação ambiental no currículo, BNCC, PNE, ODS e COP30",
        "protagonismo infantojuvenil, escolas sustentáveis, COM-VIDA",
        "consumo sustentável, bioeconomia amazônica e educação financeira",
      ],
    },
  ],
  /** Eixos metodológicos comuns a todos os cursos (seção 4 dos PPCs). */
  metodologia: [
    "metodologias ativas",
    "neurociência aplicada à educação",
    "competências socioemocionais e educação para o século XXI (4 dimensões de Charles Fadel)",
    "metodologia DELTA, decisões baseadas em evidências",
    "trilha híbrida e personalizável; TCC como Projeto de Intervenção",
  ],
  experienciaEm: ["SC", "MG", "SP", "BA", "PA", "Tubarão (SC)"],
  territorios2027: ["SP", "BA", "MG", "PA", "PR", "GO", "PE"],
  naoFazemos: [
    "Meio ambiente e restauração ecológica (educação ambiental NA ESCOLA é oferta nossa: não entra aqui)",
    "Infraestrutura, obras e saneamento",
    "Esporte",
    "Cultura e artes como fim (audiovisual, música, teatro, premiação de artistas)",
    "Editais para pessoa física (credenciamento de oficineiros, bolsas individuais, prêmios a indivíduos)",
  ],
  vetados: ["CUFA (decisão institucional)"],
  /**
   * Restrições de parceria. ACT (19/11/2026): o Ecossistema Ânima não pode ser articulado com as escolas públicas
   * das localidades. Por isso caiu o InspirAÇÃO (CNPq/Petrobras), que exigia IES proponente + escolas parceiras.
   */
  restricoes: [
    "ACT: o Ecossistema Ânima (IES) não pode ser articulado com escolas públicas das localidades. Chamada em que a IES propõe e precisa de escola pública parceira fica de fora.",
  ],
} as const;

export const semAcento = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/**
 * Linhas de atuação, em ordem de prioridade: a primeira que casar define o tema e a nota.
 * Os termos são lidos sem acento e em minúsculas.
 */
export type Linha = { tema: string; nota: number; descricao: string; exemplos: string[]; termos: RegExp };

export const LINHAS: Linha[] = [
  {
    tema: "Temas transversais",
    nota: 9,
    descricao: "Os temas das ênfases e eletivas dos cursos: o coração do repertório.",
    exemplos: ["educação financeira", "projeto de vida", "tecnologias digitais", "IA na educação", "socioemocional", "acolhimento psicossocial e escuta", "saúde mental na escola", "clima escolar", "cultura de paz", "neurociência", "metodologias ativas", "consumo consciente", "golpes financeiros", "inovação educacional"],
    // Temas das ênfases e eletivas (matrizes curriculares 2025-2026 e extensões 2026).
    termos:
      /\b(educacao financeira|financas pessoais|cidadania financeira|comportamento financeiro|consumo consciente|educacao para o consumo|(golpes|fraudes) (financeir|digita)\w*|projeto de vida|proposito de vida|tecnologias? digita\w*|educacao digital|letramento digital|cultura digital|inclusao digital|competencias? digita\w*|seguranca digital|inteligencia artificial na educacao|ia na educacao|socioemociona\w*|acolhimento psicossocial|escuta (qualificada|ativa|psicossocial)|saude emocional|bem-estar emocional|educacao empreendedora|neurociencia\w*|saude mental (escolar|na escola|de (estudantes|professores|educadores))|clima escolar|convivencia escolar|cultura de paz|praticas restaurativas|mediacao de conflitos|metodologias ativas|gamificacao|inovacao (educaciona\w*|pedagogica|na educacao|e aprendizagem)|tecnologias? educaciona\w*|tecnologias? (e inovacao )?na educacao)\b/,
  },
  {
    tema: "Formação de professores",
    nota: 9,
    descricao: "O público das pós e extensões e as parcerias com as redes: o núcleo da atuação desde 2021.",
    exemplos: ["formação continuada", "professores", "coordenação pedagógica", "diretores e vice-diretores", "gestão democrática", "gestão da aprendizagem", "Secretarias de Educação", "UNDIME", "currículo e BNCC", "políticas educacionais", "gestão educacional e pedagógica", "valorização profissional", "planejamento e financiamento da educação"],
    // Inclui todo o público das pós: coordenação, direção, vice-direção e gestores das Secretarias.
    // 15/12/2026: termos do mapa de temas enviado pelo usuário (gestão educacional/pedagógica, valorização
    // profissional, planejamento e financiamento da educação, indicadores educacionais).
    termos:
      /\b(formacao (continuada|docente|em servico|de (professores|educadores|gestores|docentes|diretores|coordenadores))|professor\w*|docentes?|educadores|coordena\w* pedagogic\w*|diretor(es|as)? escola\w*|vice-?dire\w*|gestores escolares|gestao escolar|gestao democratica|lideranca (educacional|escolar|pedagogica)|gestao da aprendizagem|gestores? (municipa\w* )?(da|de) educacao|tecnicos das secretarias|undime|consed|secretarias? (estadua\w* |municipa\w* )?de educacao|politicas? (publicas? )?educaciona\w*|redes? (publicas? |municipa\w* |estadua\w* )?de ensino|matriz(es)? curricular\w*|curriculo|bncc|bnc-?(formacao|diretor)|projeto politico-?pedagogico|gestao (educaciona\w*|pedagogica)|gestao de pessoas (na|da) (educacao|escola|rede)|valorizacao (profissional|docente|do magisterio|dos (profissionais|trabalhadores) da educacao)|planejamento educaciona\w*|financiamento da educacao|fundeb|indicadores (educaciona\w*|da educacao))\b/,
  },
  {
    // 09/12/2026: nota 7 -> 8 e acima de "Educação básica" (senão "letramento" leva o edital para lá). Interesse
    // da diretoria em programas para idosos (saúde física e mental, letramento), ligados ao LIPPE 2027.
    tema: "Pessoa idosa",
    nota: 8,
    descricao: "Programas para idosos: letramento (digital, financeiro, em saúde), saúde física e mental, conselhos da pessoa idosa. Conecta com o LIPPE 2027.",
    exemplos: ["idosos", "envelhecimento ativo e saudável", "longevidade", "terceira idade", "letramento em saúde", "universidade aberta à terceira idade", "conselho e fundo do idoso", "60+"],
    termos:
      /\b(idos[oa]s?|envelhec\w*|longevidade|terceira idade|melhor idade|unati|universidade aberta (a|da) terceira idade|letramento em saude|educacao em saude|cmdpi|conselho do idoso|fundo do idoso)\b|\b60 ?\+/,
  },
  {
    tema: "Educação básica",
    nota: 8,
    descricao: "Escola pública e aprendizagem dos estudantes, alcançados por meio dos professores.",
    exemplos: ["escolas", "alfabetização", "recomposição das aprendizagens", "ensino fundamental e médio", "educação especial e inclusiva", "protagonismo juvenil", "avaliação educacional", "material didático", "permanência escolar", "equidade educacional", "educação profissional e tecnológica (EPT)", "relação escola-família-comunidade"],
    termos:
      /\b(educacao basica|escolas?|escolar\w*|alfabetiza\w*|recomposicao (das )?aprendizage\w*|ensino (fundamental|medio)|educacao infantil|eja|educacao (especial|inclusiva)|pedagogic\w*|letramento|aprendizagem|estudantes|alunos|protagonismo (juvenil|estudantil)|recursos educaciona\w*|materia(l|is) didatic\w*|avaliacao (educacional|em larga escala|externa|da aprendizagem|diagnostica|formativa)|permanencia (escolar|estudantil|na escola)|acesso e permanencia|equidade (educaciona\w*|na educacao|escolar)|educacao profissional( e tecnologica)?|ept|escola[- ]familia(-comunidade)?|familias? (e|na) escola|relacao (entre )?escola e familia)\b/,
  },
  {
    // Oferta nova (pós EDUAMB e extensão no Pará em construção). Só a educação ambiental; restauração, bacias etc.
    // continuam fora (ver FORA_DO_PERFIL).
    tema: "Educação ambiental",
    nota: 7,
    descricao: "Oferta nova (pós EDUAMB e extensão no Pará em construção). Só na escola: restauração e obras seguem fora.",
    exemplos: ["educação ambiental", "escolas sustentáveis", "COM-VIDA", "educação climática"],
    termos: /\b(educacao ambiental|escolas? sustentave\w*|com-?vida|educacao climatica)\b/,
  },
  {
    tema: "Infância e adolescência",
    nota: 7,
    descricao: "Fundos e conselhos da criança (FIA, CMDCA): cabem quando o projeto é educativo. Atenção ao registro no conselho local.",
    exemplos: ["crianças e adolescentes", "juventude", "primeira infância", "FIA", "CMDCA", "CEDCA"],
    termos: /\b(crianca\w*|adolescen\w*|infancia|infantojuvenil|juventude|jovens?|juven\w*|fia|cmdca|cedca|primeira infancia)\b/,
  },
  {
    tema: "Educação",
    nota: 6,
    descricao: "Educação em sentido amplo: entra, mas abaixo das linhas específicas.",
    exemplos: ["educação", "formação", "capacitação", "qualificação profissional", "leitura", "ensino superior"],
    termos: /\b(educa\w*|formacao|capacitacao|qualificacao profissional|aprendiz\w*|leitura|ensino superior)\b/,
  },
];

/**
 * Contexto: sozinho NÃO põe o edital no radar ("comunitária" trazia brigada de incêndio, água potável,
 * fundação comunitária dos EUA). Só aparece no motivo quando acompanha uma linha de atuação.
 */
export const CONTEXTO = /\b(periferi\w*|favelas?|comunidades?|comunitari\w*|territori\w*|quilombo\w*|vulnerab\w*)\b/;

/**
 * Fora do perfil pelo próprio título, mesmo que cite educação ou venha de financiador "tema livre".
 * Cada grupo cresce com os descartes da equipe (tela Descartes). A ordem não importa.
 */
export const FORA_DO_PERFIL: { motivo: string; exemplos: string[]; termos: RegExp }[] = [
  {
    motivo: "meio ambiente",
    exemplos: ["restauração ecológica", "bacias e recursos hídricos", "reflorestamento", "brigadas e incêndios", "biodiversidade", "agroecologia"],
    // descartes: FUNBIO restauração (11/11), Rio Doce (11/11), brigadas Fundo Casa (16/11), Fundo Regenerativo (16/11).
    // "Educação ambiental" saiu daqui em 18/11/2026: é oferta do Instituto (pós EDUAMB, extensão no PA).
    termos:
      /\b(restauracao (ecologica|florestal|ambiental)|bacias? (do rio|hidrografic\w*)|recursos hidricos|reflorest\w*|recomposicao florestal|biodiversidade|nascentes|areas? degradad\w*|brigadas?|incendios?( florestais)?|manejo (integrado )?do fogo|regenerativ\w*|ecossistemas?|solucoes sustentaveis|cadeias? produtivas?|eficiencia energetica|agroecolog\w*|unidades? de conservacao|oceanic\w*|rio doce)\b/,
  },
  {
    motivo: "infraestrutura",
    exemplos: ["água potável", "saneamento", "pavimentação", "obras e reformas"],
    // descarte: Reece Foundation, água potável e saneamento (11/11)
    termos: /\b(agua potavel|saneamento|abastecimento de agua|pavimentacao|obras de (engenharia|infraestrutura|construcao)|construcao de|reforma de)\b/,
  },
  {
    motivo: "serviço socioassistencial (não é projeto)",
    // ILPI de Recife (18/11/2026): "Serviço de Acolhimento a Pessoas Idosas em Instituição de Longa Permanência"
    // 23/11/2026: Centro-Dia de proteção social especial (Indaiatuba) e "atendimento a pessoas idosas" com o fundo
    // do idoso (Mariópolis): execução de serviço local, não projeto educativo.
    // 09/12/2026: abrandado para programas com idosos (LIPPE 2027). Saíram daqui "atendimento a pessoas idosas"
    // (objeto genérico dos fundos do idoso), "proteção social básica", "serviços socioassistenciais" e
    // convivência/SCFV: entram com alerta (ver ATENCAO_SERVICO). Seguem fora o acolhimento institucional e a
    // proteção especial.
    exemplos: ["acolhimento institucional", "ILPI / longa permanência", "casa-lar", "abrigos", "comunidades terapêuticas", "Centro-Dia e proteção social especial"],
    termos:
      /\b(acolhimento institucional|servicos? de acolhimento|longa permanencia|ilpis?|casas?[- ]lar|abrigos?|comunidades? terapeuticas?|protecao social especial|centros?[- ]dia|atendimento (a|as|de) (pessoas? )?com deficiencia)\b/,
  },
  {
    motivo: "saúde e atendimento clínico",
    exemplos: ["saúde ocular", "diagnóstico e tratamento", "consultas e exames", "hospitais", "odontologia"],
    // 23/11/2026: triagem e tratamento em saúde ocular "na Rede Municipal de Ensino" (Águas Belas/PE) entrou com
    // nota 10. "Saúde mental na escola" é tema dos cursos (linha Temas transversais) e não cai aqui.
    termos:
      /\b(saude (ocular|bucal|auditiva)|oftalmolog\w*|optometr\w*|oculos|(triagem|diagnostico) e tratamento|tratamento (medico|clinico|de saude|odontologico)|atendimentos? (medico|clinico|hospitalar|odontologico|ambulatorial)|consultas? (medicas?|especializadas?)|exames? (medicos?|de imagem|laboratoria\w*)|hospita(l|is|lar)|cirurgi\w*|odontolog\w*|fisioterap\w*|unidades? basicas? de saude)\b/,
  },
  {
    motivo: "compra pública e fornecimento (não é projeto)",
    exemplos: ["PAA e PNAE", "agricultores familiares fornecedores", "aquisição de gêneros alimentícios", "licitação e registro de preços"],
    // 23/11/2026: PAA de Paulista/PE (seleção de agricultores familiares fornecedores) entrou como "juventude".
    termos:
      /\b(paa|pnae|agricultor(es|as)? familiar\w*|agricultura familiar|generos alimenticios|aquisicao de (alimentos|generos|equipamentos|materiais)|fornecedor(es|as)?|registro de precos|pregao|licitacao)\b/,
  },
  {
    motivo: "penas pecuniárias da comarca (cadastro local no Judiciário)",
    exemplos: ["vara criminal", "execuções penais", "prestação pecuniária"],
    // 23/11/2026: cadastramento de entidades da 2ª Vara Criminal e de Execuções Penais. Mecanismo real, mas por
    // comarca, com cadastro e execução locais (como os fundos de conselho).
    termos: /\b(varas? (criminal|criminais|de execucoes?)|execucoes? penais|sistemas? prisiona\w*|penas? pecuniarias?|prestac(ao|oes) pecuniarias?|transacao penal)\b/,
  },
  {
    motivo: "esporte",
    exemplos: ["esporte", "atletas", "alto rendimento", "paradesporto"],
    // descarte: Patrocínio Esportivo, esporte de rendimento (16/11)
    termos: /\b(esportes?|esportiv\w*|desportiv\w*|paradesport\w*|atletas?|alto rendimento)\b/,
  },
  {
    motivo: "cultura e artes como fim",
    exemplos: ["editais culturais (Aldir Blanc, PNAB, Paulo Gustavo)", "audiovisual e cinema", "música, dança, teatro, circo", "festivais", "prêmio a artistas", "patrimônio histórico"],
    // descartes: premiação de artistas Santa Branca (16/11). Cultura digital, escolar, de paz, organizacional e
    // financeira são temas dos nossos cursos: não caem aqui.
    termos:
      /\b(cultura(l|is|s)?(?! (digital|escolar|de paz|organizacional|financeira|institucional|maker))|aldir blanc|pnab|paulo gustavo|audiovisua\w*|curtas?-?metragens?|longas?-?metragens?|cinema|filmes?|musica\w*|musicais|danca|teatro|circo|espetacul\w*|festiva\w*|artistas?|arte-?educador\w*|artes (cenicas|visuais)|patrimonio (cultural|historico)|carnaval|fotografi\w*|edital de ocupacao|formacao livre em artes)\b/,
  },
  {
    motivo: "para pessoa física",
    exemplos: ["credenciamento de oficineiros e instrutores", "bolsas individuais", "mestrado e doutorado", "residência", "intercâmbio"],
    // credenciamento de oficineiros, bolsas individuais, prêmio a indivíduos (National Geographic)
    termos:
      /\b(oficineiros?|credenciamento de (professores|instrutores|tutores|pareceristas|profissionais|pessoas)|pessoas? fisicas?|individuos|bolsas? de (extensao|iniciacao|pos|mestrado|doutorado|pesquisa|estudo)|professor visitante|iniciacao cientifica|mestrado|doutorado|pos-?doutorado|residencia (medica|multiprofissional)|intercambio|universitarios|pos-graduandos|recem-formados)\b/,
  },
  {
    motivo: "pesquisa acadêmica, inovação e empresas",
    exemplos: ["startups", "FAPESP/PIPE", "transferência de tecnologia", "eventos científicos"],
    termos: /\b(startups?|fapesp|pipe|bioterio\w*|extensao (tecnologica|universitaria)|transferencia de tecnologia|inovacao tecnologica|hub de inovacao|eventos? cientific\w*|projetos cooperativos de pesquisa)\b/,
  },
  {
    motivo: "exclusivo de outra rede",
    exemplos: ["APAEs e federações das APAEs"],
    // 23/11/2026: Fundo de Projetos FEAPAES-SP (Vale Cap), só para APAEs filiadas (leitura na fonte, 18/11).
    termos: /\b(apaes?|feapaes\w*|federacao das apaes)\b/,
  },
  {
    motivo: "não é edital",
    exemplos: ["projeto de lei", "registro de entidades", "lei municipal", "eleição de conselho", "conferências"],
    // descartes: Projeto de Lei do Fundo Municipal (16/11), "registro de entidades". 23/11/2026: eleição dos
    // representantes da sociedade civil no conselho do idoso.
    termos:
      /\b(projeto de lei|registro de entidades|lei municipal n|eleic(ao|oes)|processo eleitoral|composicao do conselho|conferencias? (municipa\w*|estadua\w*|nacional))\b/,
  },
  {
    motivo: "parceiro vetado",
    exemplos: ["CUFA (decisão institucional)", "Rouanet nas Favelas"],
    // descarte: Rouanet nas Favelas 2, parceria com a CUFA (16/11)
    termos: /\b(cufa|central unica das favelas|rouanet nas favelas)\b/,
  },
];

/** Versão legível de TEMA_LIVRE, para a tela Perfil. */
export const TEMA_LIVRE_EXEMPLOS = ["Petrobras", "BNDES", "Itaú", "Vale", "Cemig", "EDP", "Bradesco", "Santander", "Natura", "Gerdau", "Votorantim", "Neoenergia", "Energisa", "Copel", "Sabesp", "MAPFRE", "Criança Esperança", "projetos incentivados (PRONAS/PRONON)"];

/** Financiadores que aceitam projeto de qualquer tema: entram com nota baixa, se nada os excluir. */
export const TEMA_LIVRE =
  /\b(edp|petrobras|itau|bndes|cemig|kinross|vale|crianca esperanca|votorantim|bradesco|santander|natura|gerdau|usiminas|arcelor\w*|neoenergia|energisa|enel|copel|sabesp|mapfre|projetos incentivados|incentivad[oa]s|pronas|pronon)\b/;

/**
 * Não exclui, mas avisa: convivência/SCFV e proteção básica podem ser projeto educativo com idosos (oficinas,
 * letramento) ou execução de serviço contínuo referenciado ao CRAS. A equipe decide.
 */
export const ATENCAO_SERVICO =
  /\b(servicos? de convivencia|scfv|convivencia e fortalecimento de vinculos|servicos? socioassistencia\w*|protecao social basica)\b/;

/** Motivo de exclusão pelo título (ou null se o título não diz que está fora). */
export function motivoForaDoPerfil(bruto: string): string | null {
  const texto = semAcento(bruto);
  for (const f of FORA_DO_PERFIL) {
    const achado = texto.match(f.termos);
    if (achado) return `${f.motivo} ("${achado[0]}")`;
  }
  return null;
}

export type Triagem = { tema: string; nota: number; motivo: string } | null;

/**
 * Triagem: a exclusão olha só o TÍTULO (o financiador "Secretaria de Educação, Cultura e Esporte" não pode
 * derrubar um edital de educação; um resumo longo cita de tudo). As linhas de atuação olham o título mais o
 * `extra` (financiador, resumo). `bonus` = +1 quando a própria plataforma classifica o edital como educação.
 */
export function triarPeloPerfil(titulo: string, extra = "", bonus = 0): Triagem {
  if (motivoForaDoPerfil(titulo)) return null;
  const texto = semAcento(`${titulo} ${extra}`);

  for (const l of LINHAS) {
    const achado = texto.match(l.termos);
    if (!achado) continue;
    const contexto = texto.match(CONTEXTO);
    const servico = texto.match(ATENCAO_SERVICO);
    const motivo =
      `linha "${l.tema}" pelo termo "${achado[0]}"` +
      (contexto ? `, em contexto de "${contexto[0]}"` : "") +
      (servico ? `; atenção: "${servico[0]}" pode ser execução de serviço contínuo, conferir se é projeto` : "") +
      " (sem IA)";
    return { tema: l.tema, nota: Math.min(10, l.nota + bonus), motivo };
  }
  const livre = texto.match(TEMA_LIVRE);
  if (livre) return { tema: "Outros", nota: 4, motivo: `financiador aceita temas variados: "${livre[0]}" (sem IA)` };
  return null;
}
