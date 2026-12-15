// Mapa de temas: as expressões que mais aparecem nos títulos dos editais (desde 15/12/2026).
// Conta em quantos editais cada expressão aparece (não quantas vezes), junta "formação de professores"
// numa expressão só e esconde a palavra solta quando ela quase sempre vem dentro da expressão.
// Sem dependência de servidor: roda na página e nos testes.
import { LINHAS, semAcento } from "./perfil.ts";

export type Documento = { id: string; titulo: string };

export type Classe = "perfil" | "radar" | "outros";

export type Termo = {
  /** Forma sem acento e minúscula, para comparar. */
  chave: string;
  /** Forma mais comum nos títulos, com acento. */
  rotulo: string;
  /** Ids dos editais em que aparece. */
  ids: string[];
  classe: Classe;
};

/** Palavras que não dizem o tema: artigos, preposições, tipo de documento, órgão, datas. */
const VAZIAS = new Set(
  (
    "a o as os um uma uns umas e ou de da do das dos em na no nas nos num numa por pela pelo pelas pelos para pra com sem sob sobre " +
    "ao aos à às que se sua seu suas seus este esta estes estas esse essa entre ate até apos após desde como mais menos cada " +
    "edital editais chamamento chamamentos chamada chamadas publica publico publicas publicos aviso avisos selecao processo " +
    "seletivo simplificado credenciamento inscricao inscricoes abertura retificacao extrato resultado errata prorrogacao " +
    "convocacao termo colaboracao fomento parceria parcerias celebracao proposta propostas projeto projetos programa programas " +
    "premio premios premiacao apoio fundo recursos financeiro financeira concessao objeto objetivo execucao realizacao " +
    "organizacao organizacoes sociedade civil osc oscs entidade entidades instituicao instituicoes privada privadas lucrativos " +
    "fins sem municipal municipais estadual estaduais federal nacional municipio municipios prefeitura governo estado secretaria " +
    "secretarias departamento coordenadoria conselho fundacao instituto ministerio diretoria superintendencia " +
    "ano anos ciclo edicao etapa fase lote numero n nº no mes data dia " +
    "janeiro fevereiro marco abril maio junho julho agosto setembro outubro novembro dezembro " +
    "sao paulo brasil rio minas gerais bahia para parana goias pernambuco belo horizonte " +
    "acoes acao atividades atividade servicos servico desenvolvimento implementacao ampliacao fortalecimento " +
    "visando voltado voltada voltados voltadas destinado destinada destinados destinadas referente referentes " +
    "conforme forma atraves modalidade tipo geral gerais especial demais outros outras novo nova novos novas " +
    "oferece oferecer ofertar firmar celebrar serem sera serao financiados financiado financiamento incentiva apoiar " +
    "selecionar seleciona receber contratar contratacao interessados interessadas aberto aberta abertas abertos " +
    "registro cadastro cadastramento habilitacao chamar visa tem ter deverao poderao " +
    "area areas categoria categorias grande grandes pequenos pequenas pequeno pequena copias call for the and of foundation"
  ).split(/\s+/),
);

/** Liga as duas palavras de uma expressão ("formação de professores", "saúde e bem-estar"). */
const LIGA = new Set(["de", "da", "do", "das", "dos", "e"]);

const PALAVRA = /[a-zà-öø-ÿ][a-zà-öø-ÿ0-9-]*/g;

const util = (p: string) => {
  const k = semAcento(p);
  return k.length >= 4 && !VAZIAS.has(k) && !/^\d/.test(k);
};

/** Expressões de um título: palavras soltas e pares (com ou sem "de/e" no meio). Forma original em minúsculas. */
function expressoes(titulo: string): string[] {
  const p = titulo.toLowerCase().match(PALAVRA) ?? [];
  if (/(…|\.\.\.)\s*$/.test(titulo)) p.pop(); // título cortado: a última palavra veio pela metade
  const saida: string[] = [];
  for (let i = 0; i < p.length; i++) {
    if (!util(p[i])) continue;
    saida.push(p[i]);
    if (i + 1 < p.length && util(p[i + 1])) saida.push(`${p[i]} ${p[i + 1]}`);
    if (i + 2 < p.length && LIGA.has(p[i + 1]) && util(p[i + 2])) saida.push(`${p[i]} ${p[i + 1]} ${p[i + 2]}`);
  }
  return saida;
}

/** Casa com alguma linha de atuação do perfil (src/lib/perfil.ts)? */
export const doPerfil = (chave: string) => LINHAS.some((l) => l.termos.test(chave));

/** Todas as chaves que aparecem nos documentos (para saber se um termo de fora também aparece no radar). */
export function chavesDe(docs: Documento[]): Set<string> {
  return new Set(docs.flatMap((d) => expressoes(d.titulo).map(semAcento)));
}

/**
 * As `limite` expressões que aparecem em mais editais (mínimo `minimo`). `noRadar` = chaves dos editais do
 * radar: um termo de fora que também aparece lá ganha a classe "radar" (vizinho do que já prospectamos).
 */
export function termos(docs: Documento[], { limite = 45, minimo = 2, noRadar }: { limite?: number; minimo?: number; noRadar?: Set<string> } = {}): Termo[] {
  const ids = new Map<string, Set<string>>();
  const formas = new Map<string, Map<string, number>>();
  for (const d of docs) {
    for (const e of new Set(expressoes(d.titulo))) {
      const k = semAcento(e);
      (ids.get(k) ?? ids.set(k, new Set()).get(k)!).add(d.id);
      const f = formas.get(k) ?? formas.set(k, new Map()).get(k)!;
      f.set(e, (f.get(e) ?? 0) + 1);
    }
  }
  const frequentes = [...ids.entries()].filter(([, s]) => s.size >= minimo);
  const tamanho = (k: string) => ids.get(k)!.size;

  // Expressão de 2+ palavras: fica se não for só a sombra de uma maior ("formação de" dentro de "formação de professores").
  const compostas = frequentes.filter(([k]) => k.includes(" ")).sort((a, b) => b[1].size - a[1].size || b[0].length - a[0].length);
  const escolhidas: string[] = [];
  for (const [k, s] of compostas) {
    // Par que repete o mesmo conjunto de editais de uma expressão já escolhida (ex.: "educação básica" e
    // "rede de educação básica"): fica só a primeira.
    const palavras = k.split(" ").filter((p) => !LIGA.has(p));
    const repetida = escolhidas.some((e) => {
      if (!palavras.some((p) => e.split(" ").includes(p))) return false;
      const outra = ids.get(e)!;
      return [...s].filter((id) => outra.has(id)).length >= s.size * 0.8;
    });
    if (!repetida) escolhidas.push(k);
  }
  // Palavra solta: some quando 60% ou mais dos editais dela já estão numa expressão escolhida que a contém.
  const soltas = frequentes
    .filter(([k]) => !k.includes(" "))
    .filter(([k, s]) => {
      const cobertos = new Set(escolhidas.filter((e) => e.split(" ").includes(k)).flatMap((e) => [...ids.get(e)!]));
      return [...s].filter((id) => cobertos.has(id)).length < s.size * 0.6;
    })
    .map(([k]) => k);

  return [...escolhidas, ...soltas]
    .sort((a, b) => tamanho(b) - tamanho(a) || a.localeCompare(b))
    .slice(0, limite)
    .map((k) => {
      const rotulo = [...formas.get(k)!.entries()].sort((a, b) => b[1] - a[1])[0][0];
      const classe: Classe = doPerfil(k) ? "perfil" : noRadar?.has(k) ? "radar" : "outros";
      return { chave: k, rotulo, ids: [...ids.get(k)!], classe };
    });
}
