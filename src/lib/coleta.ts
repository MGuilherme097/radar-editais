// Coleta diária: busca no Prosas, tria e grava só o que é novo.
import {
  gravarColeta,
  lerAcompanhamento,
  lerOportunidades,
  registrarFalhaColeta,
  type InfoColeta,
} from "@/lib/armazenamento";
import { listarAbertosProsas, paraOportunidade, triar } from "@/lib/coletaProsas";
import { duplicadas, saiDoRadar, statusDe } from "@/lib/radar";
import type { Oportunidade } from "@/types/oportunidade";

export type ResultadoColeta = InfoColeta & { titulosNovos: string[]; prazosAtualizados: number };

export async function executarColeta({ simular = false } = {}): Promise<ResultadoColeta> {
  const em = new Date().toISOString();
  const clientId = process.env.PROSAS_CLIENT_ID;
  try {
    if (!clientId) throw new Error("PROSAS_CLIENT_ID não configurado.");
    const [abertos, atuais, acompanhamento] = await Promise.all([
      listarAbertosProsas(clientId),
      lerOportunidades(),
      lerAcompanhamento(),
    ]);
    const porId = new Map(atuais.map((o) => [o.id, o]));

    const novas: Oportunidade[] = [];
    const prazos: Record<string, Pick<Oportunidade, "prazo" | "inscricoesContinuas">> = {};
    let aprovados = 0;
    for (const e of abertos) {
      const id = `prosas-${e.id}`;
      const existente = porId.get(id);
      if (existente) {
        // Prorrogações: o prazo do Prosas vale mais que o guardado.
        if (e.prazo && e.prazo !== existente.prazo) prazos[id] = { prazo: e.prazo, inscricoesContinuas: false };
        continue;
      }
      const t = triar(e);
      if (!t) continue;
      aprovados++;
      novas.push(paraOportunidade(e, t, em));
    }

    // Encerrados saem (prorrogados no Prosas já ganharam prazo novo acima e ficam).
    const remover = new Set(
      atuais
        .filter((o) => !prazos[o.id] && saiDoRadar(o, statusDe(acompanhamento, o.id)))
        .map((o) => o.id),
    );

    // O mesmo edital por duas fontes (ex.: cadastrado pela equipe e achado no Prosas): fica uma cópia só.
    const ficam = atuais.filter((o) => !remover.has(o.id)).map((o) => (prazos[o.id] ? { ...o, ...prazos[o.id] } : o));
    const copias = duplicadas([...ficam, ...novas], acompanhamento);
    for (const id of copias) if (porId.has(id)) remover.add(id);
    const entram = novas.filter((o) => !copias.has(o.id));

    const info: InfoColeta = { em, abertos: abertos.length, aprovados, novos: entram.length, removidos: remover.size };
    if (!simular) await gravarColeta(entram, prazos, info, remover);
    return { ...info, titulosNovos: entram.map((o) => o.titulo), prazosAtualizados: Object.keys(prazos).length };
  } catch (e) {
    const info: InfoColeta = { em, abertos: 0, aprovados: 0, novos: 0, erro: e instanceof Error ? e.message : String(e) };
    if (!simular) await registrarFalhaColeta(info).catch(() => undefined);
    return { ...info, titulosNovos: [], prazosAtualizados: 0 };
  }
}
