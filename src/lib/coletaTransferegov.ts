// Chamamentos públicos federais para OSCs, pela API de dados abertos do Transferegov
// (módulo Discricionárias). Oficial, sem chave nem login, licença ODbL. Verificado em 11/11/2026.
//
// A API repete o mesmo programa uma vez por natureza jurídica e qualificação: deduplicar por id_programa.
// Não traz valor nem link para o PDF do edital; o cartão leva ao Transferegov com o código do programa.
//
// Este arquivo não importa nada do Next, para também rodar direto no Node (testes e scripts).
import type { Oportunidade } from "../types/oportunidade";
import { excluido, triarTexto } from "./coletaProsas.ts";
import { anotarRecusa } from "./recusas.ts";

export const FONTE_TRANSFEREGOV = "Transferegov — chamamentos federais";
const API = "https://api-publica.transferegov.gestao.gov.br/discricionarias/todos-programas";
const PORTAL = "https://www.gov.br/transferegov/pt-br";
const AGENTE = "RadarEditais/1.0 (Instituto Anima; uso interno, 1x ao dia)";

type Programa = {
  id_programa: number;
  cod_programa: string;
  nome_programa: string;
  desc_orgao_sup_programa?: string;
  orgao_executor?: string;
  sit_programa?: string;
  data_disponibilizacao?: string | null;
  dt_prog_ini_receb_prop?: string | null;
  dt_prog_fim_receb_prop?: string | null;
  descricao?: string | null;
  natureza_juridica_programa?: string;
  uf_programa?: string | null;
};

/** "MINISTERIO DA EDUCACAO" -> "Ministerio da Educacao". */
const capitalizar = (s: string) =>
  s.toLowerCase().replace(/(^|\s)(\p{L})/gu, (_, esp: string, l: string) => esp + l.toUpperCase())
    .replace(/\b(Da|De|Do|Das|Dos|E)\b/g, (p) => p.toLowerCase());

async function pagina(ano: number, n: number): Promise<{ data: Programa[]; total_pages: number }> {
  const url = `${API}?ano_programa=${ano}&chamamento_projeto=SIM&qualificacao_proposta=${encodeURIComponent("Proposta Voluntária")}&tamanho_da_pagina=200&pagina=${n}`;
  for (let tentativa = 1; ; tentativa++) {
    const r = await fetch(url, { headers: { "user-agent": AGENTE }, cache: "no-store" });
    if (r.ok) return r.json();
    // A API às vezes devolve 500: tenta de novo uma vez.
    if (tentativa >= 2) throw new Error(`Transferegov respondeu ${r.status}`);
  }
}

export async function coletarTransferegov(conhecidos: Set<string>, agora: string) {
  const hoje = agora.slice(0, 10);
  const ano = Number(hoje.slice(0, 4));
  const porId = new Map<number, Programa>();
  for (const a of [ano, ano + 1]) {
    let n = 1;
    let total = 1;
    do {
      const r = await pagina(a, n);
      total = Math.min(r.total_pages || 1, 5); // trava de segurança
      for (const p of r.data ?? []) {
        if (!/sociedade civil/i.test(p.natureza_juridica_programa ?? "")) continue;
        porId.set(p.id_programa, p);
      }
      n++;
    } while (n <= total);
  }

  const abertos = [...porId.values()].filter(
    (p) => (p.dt_prog_fim_receb_prop ?? "") >= hoje && (p.dt_prog_ini_receb_prop ?? "") <= hoje,
  );
  const candidatas: Oportunidade[] = [];
  for (const p of abertos) {
    const id = `tgov-${p.id_programa}`;
    if (conhecidos.has(id)) continue;
    const orgao = capitalizar(p.desc_orgao_sup_programa ?? "");
    const executor = p.orgao_executor && p.orgao_executor !== p.desc_orgao_sup_programa ? capitalizar(p.orgao_executor) : "";
    const descricao = (p.descricao ?? "").replace(/\s+/g, " ").trim();
    // O tema tem de estar no nome do programa: descrições longas citam "capacitação" em quase tudo.
    // A descrição só serve para confirmar exclusões (ex.: cadeia produtiva, restauração ambiental).
    const t = triarTexto(p.nome_programa);
    if (!t) anotarRecusa(FONTE_TRANSFEREGOV, p.nome_programa, p.nome_programa, PORTAL);
    if (!t || t.tema === "Outros" || excluido(descricao.slice(0, 800))) continue;
    candidatas.push({
      id,
      titulo: p.nome_programa.replace(/\s+/g, " ").trim(),
      financiador: executor ? `${orgao} (${executor})` : orgao,
      fonte: FONTE_TRANSFEREGOV,
      link: PORTAL,
      tema: t.tema,
      local: p.uf_programa ? p.uf_programa : "Nacional",
      tipo: "Chamamento público",
      prazo: p.dt_prog_fim_receb_prop!.slice(0, 10),
      inscricoesContinuas: false,
      publicado: p.dt_prog_ini_receb_prop?.slice(0, 10) ?? p.data_disponibilizacao?.slice(0, 10) ?? null,
      coletadoEm: agora,
      valorPorProjeto: null,
      valorTotal: null,
      objetivo: descricao.slice(0, 600),
      quemPode: "Organizações da sociedade civil (proposta voluntária via Transferegov).",
      contrapartida: "",
      pontosAtencao: ["Exige cadastro da OSC no Transferegov para enviar a proposta."],
      proximoPasso: `No Transferegov, consultar o programa de código ${p.cod_programa} e ler o edital do chamamento.`,
      fonteResumo: `API de dados abertos do Transferegov, programa ${p.cod_programa}`,
      motivoTriagem: t.motivo,
      nota: t.nota,
      excecaoPorte: null,
    });
  }
  return { lidos: abertos.length, candidatas };
}
