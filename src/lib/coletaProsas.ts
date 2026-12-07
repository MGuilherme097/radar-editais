// Coleta de editais abertos no Prosas e triagem por palavras-chave (sem IA).
//
// API NÃO OFICIAL: é a mesma que o site do Prosas usa no navegador (token "public",
// sem login). Pode mudar ou ser bloqueada sem aviso. Consultar no máximo uma vez por dia.
// O client_id fica em PROSAS_CLIENT_ID (.env.local e Vercel), fora do Git.
//
// Este arquivo não importa nada do Next, para também rodar direto no Node (testes e scripts).
import type { Oportunidade } from "../types/oportunidade";
import { motivoForaDoPerfil, triarPeloPerfil, type Triagem } from "./perfil.ts";

const TOKEN_URL = "https://prosas.com.br/auth/oauth2/token";
const LISTA_URL =
  // sort=id: sem ordem fixa a API embaralha as páginas, repete editais e pula outros (07/12/2026: 3 repetidos e 3 perdidos em 493).
  "https://prosas.com.br/selecao/api/v2/third_party/oportunidades/inscricoes_abertas?include=area_interesses,incentivador&sort=id";

type ItemProsas = {
  id: string;
  attributes: {
    nome?: string;
    nome_empresa?: string;
    encerramento_das_inscricoes?: string | null;
    inicio_inscricoes?: string | null;
    prazo?: string;
  };
  relationships?: { area_interesses?: { data?: { id: string }[] } };
};

export type EditalProsas = {
  id: string;
  titulo: string;
  financiador: string;
  prazo: string | null;
  inicio: string | null;
  prazoDefinido: boolean;
  areas: string[];
};

/** Áreas do Prosas: 1 Educação, 2 Formação para o trabalho. */
const AREAS_EDUCACAO = ["1", "2"];

async function obterToken(clientId: string) {
  const r = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ grant_type: "client_credentials", client_id: clientId, scope: "public" }),
    cache: "no-store",
  });
  const j = (await r.json().catch(() => ({}))) as { access_token?: string };
  if (!j.access_token) throw new Error(`Prosas não liberou o token (HTTP ${r.status}). O client_id pode ter mudado.`);
  return j.access_token;
}

/** Todos os editais com inscrições abertas (hoje ~400, em páginas de 100). */
export async function listarAbertosProsas(clientId: string): Promise<EditalProsas[]> {
  const token = await obterToken(clientId);
  const editais: EditalProsas[] = [];
  const vistos = new Set<string>();
  let pagina = 1;
  let ultima = 1;
  do {
    const r = await fetch(`${LISTA_URL}&page[page]=${pagina}&page[size]=100`, {
      headers: { authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!r.ok) throw new Error(`Prosas respondeu ${r.status} na página ${pagina}`);
    const j = (await r.json()) as { data?: ItemProsas[]; links?: { last?: number | string } };
    ultima = Math.min(Number(j.links?.last ?? 1) || 1, 20); // trava de segurança
    for (const item of j.data ?? []) {
      const a = item.attributes;
      if (!a.nome || vistos.has(String(item.id))) continue;
      vistos.add(String(item.id));
      editais.push({
        id: String(item.id),
        titulo: a.nome.replace(/\s+/g, " ").trim(),
        financiador: (a.nome_empresa ?? "").replace(/\s+/g, " ").trim(),
        prazo: a.encerramento_das_inscricoes ? a.encerramento_das_inscricoes.slice(0, 10) : null,
        inicio: a.inicio_inscricoes ? a.inicio_inscricoes.slice(0, 10) : null,
        prazoDefinido: a.prazo === "definido",
        areas: (item.relationships?.area_interesses?.data ?? []).map((x) => x.id),
      });
    }
    pagina++;
  } while (pagina <= ultima);
  return editais;
}

// ---------- Triagem ----------
// A régua é o perfil do Instituto (src/lib/perfil.ts). Aqui só o que é específico do Prosas.

const semAcento = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export type { Triagem };

/** null = fora do perfil. Área de educação no Prosas vale +1 na nota. */
export function triar(e: EditalProsas): Triagem {
  return triarTexto(e.titulo, e.financiador, e.areas);
}

/** O título diz que está fora do perfil (mesmo que seja para OSC). */
export const excluido = (titulo: string) => motivoForaDoPerfil(titulo) !== null;

/** Triagem de qualquer fonte: título; extra = financiador e resumo, quando houver. Áreas = ids de área do Prosas. */
export function triarTexto(titulo: string, extra = "", areas: string[] = []): Triagem {
  return triarPeloPerfil(titulo, extra, areas.some((a) => AREAS_EDUCACAO.includes(a)) ? 1 : 0);
}

// ---------- Conversão para o formato do radar ----------

const TIPOS = /^(chamamento publico|chamada publica|edital|fomento|bolsa|premiacao|premio|credenciamento|selecao)$/;

/** "POMERODE  SC - CHAMAMENTO PÚBLICO - ..." -> local "Pomerode SC", tipo "Chamamento público". */
function localETipo(titulo: string) {
  const partes = titulo.split(" - ").map((p) => p.trim());
  if (partes.length < 3 || !TIPOS.test(semAcento(partes[1]).toLowerCase())) return { local: "", tipo: "" };
  const capitalizar = (s: string) =>
    s.toLowerCase().replace(/(^|\s)(\p{L})/gu, (_, esp: string, l: string) => esp + l.toUpperCase()).replace(/\b(Sc|Sp|Rj|Mg|Rs|Pr|Ba|Pe|Ce|Go|Df|Es|Pa|Am|Ma|Pb|Rn|Al|Se|Pi|Mt|Ms|To|Ro|Ac|Ap|Rr)\b/g, (uf) => uf.toUpperCase());
  const tipo = partes[1].charAt(0).toUpperCase() + partes[1].slice(1).toLowerCase();
  return { local: partes[0] === "BRASIL" ? "Nacional" : capitalizar(partes[0]), tipo };
}

export function paraOportunidade(e: EditalProsas, t: NonNullable<Triagem>, agora: string): Oportunidade {
  const { local, tipo } = localETipo(e.titulo);
  return {
    id: `prosas-${e.id}`,
    titulo: e.titulo,
    financiador: e.financiador,
    fonte: "Prosas — Central de Editais",
    link: `https://produtos.prosas.com.br/editais/edital?edital_id=${e.id}`,
    tema: t.tema,
    local,
    tipo,
    prazo: e.prazo,
    inscricoesContinuas: !e.prazo && !e.prazoDefinido,
    publicado: e.inicio,
    coletadoEm: agora,
    valorPorProjeto: null,
    valorTotal: null,
    objetivo: "",
    quemPode: "",
    contrapartida: "",
    pontosAtencao: [],
    proximoPasso: "",
    fonteResumo: "",
    motivoTriagem: t.motivo,
    nota: t.nota,
    excecaoPorte: null,
  };
}
