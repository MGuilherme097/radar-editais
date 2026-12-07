"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { InfoColeta } from "@/lib/armazenamento";

const dataHora = (iso: string) =>
  new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

/** Coletas seguidas sem ler nada a partir das quais a fonte aparece como parada. */
const MIN_PARADA = 3;

/** Mostra a última coleta automática e permite rodar uma agora. */
export default function BotaoColetar({ ultima }: { ultima: InfoColeta | null }) {
  const router = useRouter();
  const [rodando, setRodando] = useState(false);
  const [aviso, setAviso] = useState("");
  const paradas = (ultima?.porFonte ?? []).filter((f) => f.semLeitura >= MIN_PARADA);

  async function coletar() {
    setRodando(true);
    setAviso("");
    try {
      const r = await fetch("/api/coleta", { method: "POST" });
      const j = (await r.json()) as InfoColeta;
      if (!r.ok || j.erro) throw new Error(j.erro ?? "Falha na busca");
      setAviso(j.novos ? `${j.novos} edital(is) novo(s) no radar.` : "Nenhum edital novo desde a última busca.");
      router.refresh();
    } catch (e) {
      setAviso(e instanceof Error ? e.message : "Falha na busca");
    } finally {
      setRodando(false);
    }
  }

  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-linha bg-superficie px-4 py-3 text-sm">
      <p className="text-suave">
        {ultima ? (
          <>
            Última busca: <b className="text-tinta">{dataHora(ultima.em)}</b>
            {ultima.erro ? (
              <span className="text-urgente"> · falhou ({ultima.erro})</span>
            ) : (
              <> · {ultima.novos === 1 ? "1 edital novo" : `${ultima.novos} editais novos`}</>
            )}
            {ultima.falhas?.length ? (
              <span className="text-urgente" title={ultima.falhas.join("\n")}>
                {" "}
                · {ultima.falhas.length === 1 ? "1 fonte falhou" : `${ultima.falhas.length} fontes falharam`}
              </span>
            ) : null}
            {paradas.length ? (
              <span className="text-urgente" title={paradas.map((f) => `${f.fonte}: ${f.semLeitura} coletas`).join("\n")}>
                {" "}
                · {paradas.length === 1 ? "1 fonte sem dados" : `${paradas.length} fontes sem dados`} há {MIN_PARADA}+ coletas
              </span>
            ) : null}
          </>
        ) : (
          "Busca automática todo dia pela manhã."
        )}
        {aviso && <span className="ml-2 font-semibold text-azul">{aviso}</span>}
      </p>
      {ultima?.porFonte?.length ? (
        <details className="order-last w-full">
          <summary className="cursor-pointer text-suave">Ver por fonte</summary>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full text-left">
              <thead className="text-suave">
                <tr>
                  <th className="py-1 pr-3 font-normal">Fonte</th>
                  <th className="py-1 pr-3 text-right font-normal">Lidos</th>
                  <th className="py-1 pr-3 text-right font-normal">Na triagem</th>
                  <th className="py-1 pr-3 text-right font-normal">Novos</th>
                  <th className="py-1 font-normal">Situação</th>
                </tr>
              </thead>
              <tbody>
                {ultima.porFonte.map((f) => (
                  <tr key={f.fonte} className="border-t border-linha">
                    <td className="py-1 pr-3 text-tinta">{f.fonte}</td>
                    <td className="py-1 pr-3 text-right">{f.lidos}</td>
                    <td className="py-1 pr-3 text-right">{f.aprovados}</td>
                    <td className="py-1 pr-3 text-right">{f.novos}</td>
                    <td className={`py-1 ${f.semLeitura >= MIN_PARADA || f.falhou ? "text-urgente" : ""}`}>
                      {f.falhou ? "falhou" : f.lidos ? "ok" : "nada lido"}
                      {f.semLeitura > 1 ? ` (${f.semLeitura} coletas seguidas)` : ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      ) : null}
      <button
        type="button"
        onClick={coletar}
        disabled={rodando}
        className="rounded-lg border border-azul px-3 py-1.5 font-semibold text-azul hover:bg-azul-claro disabled:opacity-60"
      >
        {rodando ? "Buscando…" : "Buscar novos editais"}
      </button>
    </div>
  );
}
