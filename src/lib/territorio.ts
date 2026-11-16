// Territórios de atuação do Instituto em 2027 e descoberta do estado (UF) de um edital.
//
// O estado sai de: sigla junto da cidade ("Crato/CE", "TUBARÃO SC - ..."), nome do estado
// ("Santa Catarina", "do Pará") ou nome da cidade depois de "Prefeitura/Município/CMDCA de ...".
// Na dúvida (nenhum estado achado, ou cidade com nome repetido em vários estados) o edital FICA.
//
// Só roda no servidor e nos scripts (a tabela de municípios tem ~70 KB): não importar em componente "use client".
// Este arquivo não importa nada do Next, para também rodar direto no Node (testes e scripts).
import { ESTADOS_ATUACAO } from "./estadosAtuacao.ts";
import { MUNICIPIOS_POR_UF } from "./municipios.ts";

export const TERRITORIOS = ESTADOS_ATUACAO.map((e) => e.uf);

export const NOME_UF: Record<string, string> = {
  AC: "Acre", AL: "Alagoas", AM: "Amazonas", AP: "Amapá", BA: "Bahia", CE: "Ceará", DF: "Distrito Federal",
  ES: "Espírito Santo", GO: "Goiás", MA: "Maranhão", MG: "Minas Gerais", MS: "Mato Grosso do Sul",
  MT: "Mato Grosso", PA: "Pará", PB: "Paraíba", PE: "Pernambuco", PI: "Piauí", PR: "Paraná",
  RJ: "Rio de Janeiro", RN: "Rio Grande do Norte", RO: "Rondônia", RR: "Roraima", RS: "Rio Grande do Sul",
  SC: "Santa Catarina", SE: "Sergipe", SP: "São Paulo", TO: "Tocantins",
};
const SIGLAS = Object.keys(NOME_UF);

/** Minúsculas e sem acento, mantendo o mesmo tamanho do texto (os índices batem com o original). */
const normal = (s: string) =>
  [...s].map((c) => (c.normalize("NFD")[0] ?? c).toLowerCase()).join("").replace(/[’`]/g, "'");

/** Nomes de estado por extenso (sem acento). "Pará" é tratado à parte: sem acento vira a preposição "para". */
const ESTADOS: [RegExp, string][] = Object.entries(NOME_UF)
  .filter(([uf]) => uf !== "PA" && uf !== "AC") // "acre" também é medida de área: só com "Estado do Acre"
  .sort((a, b) => b[1].length - a[1].length) // "Mato Grosso do Sul" antes de "Mato Grosso"
  .map(([uf, nome]) => [new RegExp(`(?<![a-z-])${normal(nome)}(?![a-z-])`), uf]);
const PARA = /(?<![\p{L}-])par[áÁ](?![\p{L}-])/iu;
const ACRE = /estado do acre/;

/** "Crato/CE", "Crato-CE", "(MG)", "TUBARÃO SC - CHAMAMENTO". Só em maiúsculas, sempre colada a um separador. */
const SIGLA = new RegExp(`(?:[/(]|\\p{L}-|\\s[-–]\\s?)(${SIGLAS.join("|")})(?![\\p{L}\\d])|\\s(${SIGLAS.join("|")})\\s[-–]\\s`, "gu");

/** Nome de cidade (sem acento) -> estados onde existe uma cidade com esse nome. */
const CIDADES = new Map<string, Set<string>>();
for (const [uf, nomes] of Object.entries(MUNICIPIOS_POR_UF)) {
  for (const nome of nomes.split(";")) {
    const n = normal(nome);
    if (!CIDADES.has(n)) CIDADES.set(n, new Set());
    CIDADES.get(n)!.add(uf);
  }
}
const MAX_PALAVRAS_CIDADE = 6;

/** Cidades com nome de palavra comum ("edital de Natal" pode ser campanha de Natal). */
const NAO_E_CIDADE = new Set(["natal", "esperanca", "vitoria", "serra", "bonito", "sucesso", "liberdade", "progresso"]);

/** Só procura cidade em texto de órgão municipal (evita achar cidade em nome de projeto). */
const MUNICIPAL = /\b(municip\w*|prefeitura|cmdca|cmdpi|cmdi|cmas|fumcad|camara de vereadores)\b/;

/** "FRANCO DA ROCHA" -> "Franco da Rocha" (nomes em minúsculas/misturados ficam como vieram). */
const bonito = (s: string) =>
  s !== s.toUpperCase()
    ? s
    : s.toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (_, sep: string, l: string) => sep + l.toUpperCase())
        .replace(/ (Da|De|Do|Das|Dos|E)(?= )/g, (p) => p.toLowerCase());

function cidades(original: string, n: string): { cidade: string; ufs: Set<string> }[] {
  if (!MUNICIPAL.test(n)) return [];
  const achadas: { cidade: string; ufs: Set<string> }[] = [];
  // Candidato: começa depois de "de/do/da/dos/das/em", "/" ou "-" e com letra maiúscula no original.
  for (const m of n.matchAll(/(?:\b(?:de|do|da|dos|das|em|cmdca|cmdpi)\s+|[/–-]\s*)(?=[a-z])/g)) {
    const ini = m.index + m[0].length;
    if (original[ini] !== original[ini].toUpperCase()) continue;
    if (/estado\s+d[eo]\s+$/.test(n.slice(Math.max(0, ini - 12), ini))) continue; // "Estado de São Paulo" não é a cidade
    // Para na pontuação ("Joinville / Secretaria", "Crato/CE", "Maceió, AL").
    const trecho = n.slice(ini).split(/[/(),;:|–.]|\s-\s/)[0];
    const palavras = trecho.trim().split(/\s+/).slice(0, MAX_PALAVRAS_CIDADE);
    for (let k = palavras.length; k >= 1; k--) {
      const junto = palavras.slice(0, k).join(" ");
      const nome = CIDADES.has(junto) ? junto : junto.replace(/-[a-z]{2}$/, ""); // "crato-ce"
      const ufs = CIDADES.get(nome);
      if (ufs && !NAO_E_CIDADE.has(nome)) {
        achadas.push({ cidade: bonito(original.slice(ini, ini + nome.length)), ufs });
        break;
      }
    }
  }
  return achadas;
}

export type Lugar = {
  /** Estados com certeza citados no edital (vazio = não deu para saber). */
  ufs: string[];
  /** "Joinville/SC", "Minas Gerais"... para preencher o campo Local quando a fonte não traz. */
  rotulo: string;
  nacional: boolean;
};

type Base = { titulo: string; financiador: string; local: string };

export function lugarDe(o: Base): Lugar {
  const original = `${o.local} | ${o.titulo} | ${o.financiador}`;
  const n = normal(original);
  const nacional = /^nacional$/i.test(o.local.trim()) || /^brasil\s*[-–]/.test(normal(o.titulo.trim()));
  const ufs = new Set<string>();
  let rotulo = "";

  for (const m of original.matchAll(SIGLA)) ufs.add(m[1] ?? m[2]);
  for (const [re, uf] of ESTADOS) if (re.test(n)) { ufs.add(uf); rotulo ||= NOME_UF[uf]; }
  if (PARA.test(original)) { ufs.add("PA"); rotulo ||= "Pará"; }
  if (ACRE.test(n)) { ufs.add("AC"); rotulo ||= "Acre"; }

  for (const c of cidades(original, n)) {
    // Cidade de nome repetido: vale o estado que o texto já confirmou; se nenhum, não decide.
    const confirmadas = [...c.ufs].filter((uf) => ufs.has(uf));
    if (c.ufs.size === 1) {
      const uf = [...c.ufs][0];
      // O texto já diz o estado e a cidade é de outro: era palavra, não cidade ("Estância Turística de ...", em SP).
      if (ufs.size && !ufs.has(uf)) continue;
      ufs.add(uf);
      rotulo = `${c.cidade}/${uf}`;
      break;
    }
    if (confirmadas.length === 1) {
      rotulo = `${c.cidade}/${confirmadas[0]}`;
      break;
    }
  }
  if (!rotulo && ufs.size === 1) rotulo = NOME_UF[[...ufs][0]];
  return { ufs: [...ufs], rotulo, nacional };
}

const NOS_TERRITORIOS = new Set<string>(TERRITORIOS);

/** Edital de um estado (ou cidade) onde o Instituto não atua. Sem estado identificado = fica. */
export function foraDoTerritorio(o: Base): boolean {
  const l = lugarDe(o);
  return !l.nacional && l.ufs.length > 0 && !l.ufs.some((uf) => NOS_TERRITORIOS.has(uf));
}

/** Preenche o Local (quando vazio) e os estados identificados, para o filtro por estado. */
export function comLugar<T extends Base>(o: T): T & { ufs: string[] } {
  const l = lugarDe(o);
  return { ...o, local: o.local || (l.nacional ? "Nacional" : l.rotulo), ufs: l.nacional ? [] : l.ufs };
}
