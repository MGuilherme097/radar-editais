// Coleta diária: busca em todas as fontes, tria e grava só o que é novo.
// Cada fonte roda separada: se uma falhar, as outras seguem e a falha aparece no topo do app.
import {
  gravarColeta,
  lerAcompanhamento,
  lerOportunidades,
  registrarFalhaColeta,
  type InfoColeta,
} from "@/lib/armazenamento";
import { coletarObservatorio, FONTE_OBSERVATORIO } from "@/lib/coletaObservatorio";
import { listarAbertosProsas, paraOportunidade, triar } from "@/lib/coletaProsas";
import { duplicadas, saiDoRadar, statusDe } from "@/lib/radar";
import type { Oportunidade } from "@/types/oportunidade";

export type ResultadoColeta = InfoColeta & { titulosNovos: string[]; prazosAtualizados: number };

type Prazos = Record<string, Pick<Oportunidade, "prazo" | "inscricoesContinuas">>;
type Colhido = { fonte: string; vistos: number; candidatas: Oportunidade[]; prazos: Prazos };

async function doProsas(porId: Map<string, Oportunidade>, em: string): Promise<Colhido> {
  const clientId = process.env.PROSAS_CLIENT_ID;
  if (!clientId) throw new Error("PROSAS_CLIENT_ID não configurado.");
  const abertos = await listarAbertosProsas(clientId);
  const candidatas: Oportunidade[] = [];
  const prazos: Prazos = {};
  for (const e of abertos) {
    const id = `prosas-${e.id}`;
    const existente = porId.get(id);
    if (existente) {
      // Prorrogações: o prazo do Prosas vale mais que o guardado.
      if (e.prazo && e.prazo !== existente.prazo) prazos[id] = { prazo: e.prazo, inscricoesContinuas: false };
      continue;
    }
    const t = triar(e);
    if (t) candidatas.push(paraOportunidade(e, t, em));
  }
  return { fonte: "Prosas", vistos: abertos.length, candidatas, prazos };
}

async function doObservatorio(porId: Map<string, Oportunidade>, em: string): Promise<Colhido> {
  const r = await coletarObservatorio(new Set(porId.keys()), em);
  return { fonte: FONTE_OBSERVATORIO, vistos: r.lidos, candidatas: r.candidatas, prazos: {} };
}

const FONTES = [doProsas, doObservatorio];
const NOMES = ["Prosas", FONTE_OBSERVATORIO];

export async function executarColeta({ simular = false } = {}): Promise<ResultadoColeta> {
  const em = new Date().toISOString();
  try {
    const [atuais, acompanhamento] = await Promise.all([lerOportunidades(), lerAcompanhamento()]);
    const porId = new Map(atuais.map((o) => [o.id, o]));

    const resultados = await Promise.allSettled(FONTES.map((f) => f(porId, em)));
    const colhidos = resultados.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
    const falhas = resultados.flatMap((r, i) =>
      r.status === "rejected" ? [`${NOMES[i]}: ${r.reason instanceof Error ? r.reason.message : String(r.reason)}`] : [],
    );
    if (!colhidos.length) throw new Error(falhas.join(" · "));

    const prazos: Prazos = Object.assign({}, ...colhidos.map((c) => c.prazos));
    const novas = colhidos.flatMap((c) => c.candidatas);

    // Encerrados saem (prorrogados já ganharam prazo novo acima e ficam).
    const remover = new Set(
      atuais.filter((o) => !prazos[o.id] && saiDoRadar(o, statusDe(acompanhamento, o.id))).map((o) => o.id),
    );

    // O mesmo edital por duas fontes: fica uma cópia só.
    const ficam = atuais.filter((o) => !remover.has(o.id)).map((o) => (prazos[o.id] ? { ...o, ...prazos[o.id] } : o));
    const copias = duplicadas([...ficam, ...novas], acompanhamento);
    for (const id of copias) if (porId.has(id)) remover.add(id);
    const entram = novas.filter((o) => !copias.has(o.id));

    const info: InfoColeta = {
      em,
      abertos: colhidos.reduce((s, c) => s + c.vistos, 0),
      aprovados: novas.length,
      novos: entram.length,
      removidos: remover.size,
      ...(falhas.length ? { falhas } : {}),
    };
    if (!simular) await gravarColeta(entram, prazos, info, remover);
    return { ...info, titulosNovos: entram.map((o) => o.titulo), prazosAtualizados: Object.keys(prazos).length };
  } catch (e) {
    const info: InfoColeta = { em, abertos: 0, aprovados: 0, novos: 0, erro: e instanceof Error ? e.message : String(e) };
    if (!simular) await registrarFalhaColeta(info).catch(() => undefined);
    return { ...info, titulosNovos: [], prazosAtualizados: 0 };
  }
}
