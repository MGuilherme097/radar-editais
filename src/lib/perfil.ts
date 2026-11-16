// Perfil do Instituto Ânima para a prospecção de editais.
// É a régua da triagem: o que entra, com que nota, e o que cai pelo título mesmo.
// Sem imports: roda no servidor, no cliente e direto no Node (scripts de teste).
//
// Fonte: texto institucional enviado pela equipe em 16/11/2026, mais os descartes registrados no app.

/** Resumo legível (aparece na documentação e serve de base para a análise por IA, quando houver chave). */
export const PERFIL_INSTITUTO = {
  quemSomos:
    "Há 18 anos viabiliza programas educacionais com metodologias autorais, para desenvolver competências gerais, " +
    "específicas por componente e socioemocionais em jovens e adultos.",
  comoAtua: [
    "Formação continuada de professores das redes públicas, junto às Secretarias de Educação (LIPPE, desde 2021), em cursos de pós-graduação personalizados.",
    "Formulação e implementação de políticas públicas educacionais: matrizes curriculares, planejamento, implementação e avaliação de programas.",
    "Produção de recursos educacionais (materiais de aula, atividades de apoio, avaliações) para a aprendizagem dos jovens.",
    "Parcerias com os conselhos dos direitos da pessoa idosa.",
    "Campos de prática da educação superior e programas de pesquisa com as IES do Ecossistema Ânima.",
  ],
  temasFortes: ["Projeto de Vida", "Educação Financeira", "Tecnologias Digitais", "Competências socioemocionais"],
  publicos: ["Professores e gestores das redes públicas", "Estudantes da educação básica (jovens)", "Adultos", "Pessoas idosas"],
  experienciaEm: ["SC", "MG", "SP", "BA", "PA", "Tubarão (SC)"],
  territorios2027: ["SP", "BA", "MG", "PA", "PR"],
  naoFazemos: [
    "Meio ambiente e restauração ecológica",
    "Infraestrutura, obras e saneamento",
    "Esporte",
    "Cultura e artes como fim (audiovisual, música, teatro, premiação de artistas)",
    "Editais para pessoa física (credenciamento de oficineiros, bolsas individuais, prêmios a indivíduos)",
  ],
  vetados: ["CUFA (decisão institucional)"],
} as const;

export const semAcento = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/**
 * Linhas de atuação, em ordem de prioridade: a primeira que casar define o tema e a nota.
 * Os termos são lidos sem acento e em minúsculas.
 */
export const LINHAS: { tema: string; nota: number; termos: RegExp }[] = [
  {
    tema: "Temas transversais",
    nota: 9,
    termos:
      /\b(educacao financeira|financas pessoais|projeto de vida|tecnologias? digita\w*|educacao digital|letramento digital|cultura digital|inclusao digital|competencias? digita\w*|socioemociona\w*|educacao empreendedora)\b/,
  },
  {
    tema: "Formação de professores",
    nota: 9,
    termos:
      /\b(formacao (continuada|docente|de (professores|educadores|gestores|docentes))|professor\w*|docentes?|educadores|gestores escolares|gestao escolar|secretarias? (estadua\w* |municipa\w* )?de educacao|politicas? (publicas? )?educaciona\w*|redes? (publicas? )?de ensino|matriz(es)? curricular\w*|curriculo|bncc)\b/,
  },
  {
    tema: "Educação básica",
    nota: 8,
    termos:
      /\b(educacao basica|escolas?|escolar\w*|alfabetiza\w*|ensino (fundamental|medio)|educacao infantil|eja|pedagogic\w*|letramento|aprendizagem|estudantes|alunos|recursos educaciona\w*|materia(l|is) didatic\w*|avaliacao educacional)\b/,
  },
  { tema: "Pessoa idosa", nota: 7, termos: /\b(idos[oa]s?|envelhec\w*|longevidade|cmdpi|conselho do idoso|fundo do idoso)\b|\b60 ?\+/ },
  {
    tema: "Infância e adolescência",
    nota: 7,
    termos: /\b(crianca\w*|adolescen\w*|infancia|infantojuvenil|juventude|jovens?|juven\w*|fia|cmdca|cedca|primeira infancia)\b/,
  },
  {
    tema: "Educação",
    nota: 6,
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
export const FORA_DO_PERFIL: { motivo: string; termos: RegExp }[] = [
  {
    motivo: "meio ambiente",
    // descartes: FUNBIO restauração (11/11), Rio Doce (11/11), brigadas Fundo Casa (16/11), Fundo Regenerativo (16/11)
    termos:
      /\b(restauracao (ecologica|florestal|ambiental)|bacias? (do rio|hidrografic\w*)|recursos hidricos|reflorest\w*|recomposicao florestal|biodiversidade|nascentes|areas? degradad\w*|brigadas?|incendios?( florestais)?|manejo (integrado )?do fogo|regenerativ\w*|ecossistemas?|solucoes sustentaveis|cadeias? produtivas?|eficiencia energetica|agroecolog\w*|unidades? de conservacao|educacao ambiental|oceanic\w*)\b/,
  },
  {
    motivo: "infraestrutura",
    // descarte: Reece Foundation, água potável e saneamento (11/11)
    termos: /\b(agua potavel|saneamento|abastecimento de agua|pavimentacao|obras de (engenharia|infraestrutura|construcao)|construcao de|reforma de)\b/,
  },
  {
    motivo: "serviço socioassistencial (não é projeto)",
    termos: /\b(acolhimento institucional|casas?[- ]lar|abrigos?|comunidades? terapeuticas?|servicos? de convivencia)\b/,
  },
  {
    motivo: "esporte",
    // descarte: Patrocínio Esportivo, esporte de rendimento (16/11)
    termos: /\b(esportes?|esportiv\w*|desportiv\w*|paradesport\w*|atletas?|alto rendimento)\b/,
  },
  {
    motivo: "cultura e artes como fim",
    // descartes: premiação de artistas Santa Branca (16/11). "Cultura digital" é tema nosso: não cai aqui.
    termos:
      /\b(cultura(l|is|s)?(?! digital)|aldir blanc|pnab|paulo gustavo|audiovisua\w*|curtas?-?metragens?|longas?-?metragens?|cinema|filmes?|musica\w*|musicais|danca|teatro|circo|espetacul\w*|festiva\w*|artistas?|arte-?educador\w*|artes (cenicas|visuais)|patrimonio (cultural|historico)|carnaval|fotografi\w*)\b/,
  },
  {
    motivo: "para pessoa física",
    // credenciamento de oficineiros, bolsas individuais, prêmio a indivíduos (National Geographic)
    termos:
      /\b(oficineiros?|credenciamento de (professores|instrutores|tutores|pareceristas|profissionais|pessoas)|pessoas? fisicas?|individuos|bolsas? de (extensao|iniciacao|pos|mestrado|doutorado|pesquisa|estudo)|professor visitante|iniciacao cientifica|mestrado|doutorado|pos-?doutorado|residencia (medica|multiprofissional)|intercambio|universitarios|pos-graduandos|recem-formados)\b/,
  },
  {
    motivo: "pesquisa acadêmica, inovação e empresas",
    termos: /\b(startups?|fapesp|pipe|bioterio\w*|extensao (tecnologica|universitaria)|transferencia de tecnologia|inovacao tecnologica|hub de inovacao|eventos? cientific\w*)\b/,
  },
  {
    motivo: "não é edital",
    // descartes: Projeto de Lei do Fundo Municipal (16/11), "registro de entidades"
    termos: /\b(projeto de lei|registro de entidades|lei municipal n)\b/,
  },
  {
    motivo: "parceiro vetado",
    // descarte: Rouanet nas Favelas 2, parceria com a CUFA (16/11)
    termos: /\b(cufa|central unica das favelas|rouanet nas favelas)\b/,
  },
];

/** Financiadores que aceitam projeto de qualquer tema: entram com nota baixa, se nada os excluir. */
export const TEMA_LIVRE =
  /\b(edp|petrobras|itau|bndes|cemig|kinross|vale|crianca esperanca|votorantim|bradesco|santander|natura|gerdau|usiminas|arcelor\w*|neoenergia|energisa|enel|copel|sabesp|mapfre|projetos incentivados|incentivad[oa]s|pronas|pronon)\b/;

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
    const motivo =
      `linha "${l.tema}" pelo termo "${achado[0]}"` + (contexto ? `, em contexto de "${contexto[0]}"` : "") + " (sem IA)";
    return { tema: l.tema, nota: Math.min(10, l.nota + bonus), motivo };
  }
  const livre = texto.match(TEMA_LIVRE);
  if (livre) return { tema: "Outros", nota: 4, motivo: `financiador aceita temas variados: "${livre[0]}" (sem IA)` };
  return null;
}
