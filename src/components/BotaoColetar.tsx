"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { InfoColeta } from "@/lib/armazenamento";
import { alertaFontes, MIN_PARADA } from "@/lib/saudeFontes";

const dataHora = (iso: string) =>
  new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

/**
 * Rodapé discreto da Central de editais: quando foi a última busca automática
 * e um atalho para buscar agora.
 * No modo proprietário (dev) mostra também as falhas da coleta e a tabela das fontes (lib/modo.ts).
 */
export default function BotaoColetar({ ultima, dev }: { ultima: InfoColeta | null; dev: boolean }) {
  const router = useRouter();
  const [rodando, setRodando] = useState(false);
  const [aviso, setAviso] = useState("");
  const [verFontes, setVerFontes] = useState(false);
  // Mesma regra do alerta no sino (lib/saudeFontes.ts).
  const alerta = dev ? alertaFontes(ultima) : null;
  const problemas = alerta?.problemas.length ?? 0;
  const detalheProblemas = alerta?.problemas.join("\n") ?? "";

  // "Ver todas as fontes" no sino leva para /#fontes: chega com a tabela aberta.
  useEffect(() => {
    if (!dev) return;
    const abrirSeHash = () => {
      if (window.location.hash === "#fontes") setVerFontes(true);
    };
    abrirSeHash();
    window.addEventListener("hashchange", abrirSeHash);
    return () => window.removeEventListener("hashchange", abrirSeHash);
  }, [dev]);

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
      // A equipe não precisa do detalhe técnico; o proprietário sim.
      setAviso(dev && e instanceof Error ? e.message : "Não foi possível buscar agora. Tente de novo mais tarde.");
    } finally {
      setRodando(false);
    }
  }

  const ok = ultima && !ultima.erro && !problemas;

  return (
    <footer id="fontes" className="mt-12 scroll-mt-24 border-t border-linha pt-3 text-xs text-suave">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="flex items-center gap-1.5">
          {dev && (
            <span aria-hidden className={`size-1.5 rounded-full ${ok ? "bg-ok" : ultima ? "bg-urgente" : "bg-linha"}`} />
          )}
          {ultima ? (
            ultima.erro ? (
              dev ? (
                <>
                  Atualizado em {dataHora(ultima.em)}
                  <span className="text-urgente"> · a busca falhou ({ultima.erro})</span>
                </>
              ) : (
                <>Última busca em {dataHora(ultima.em)}</>
              )
            ) : (
              <>
                Atualizado em {dataHora(ultima.em)} · {ultima.novos === 1 ? "1 novo" : `${ultima.novos} novos`}
              </>
            )
          ) : (
            "Busca automática todo dia pela manhã"
          )}
        </span>
        {problemas > 0 && (
          <span className="text-urgente" title={detalheProblemas}>
            {problemas === 1 ? "1 fonte com problema" : `${problemas} fontes com problema`}
          </span>
        )}
        {aviso && (
          <span className="font-semibold text-azul" aria-live="polite">
            {aviso}
          </span>
        )}
        <span className="ml-auto flex items-center gap-3">
          {dev && ultima?.porFonte?.length ? (
            <button
              type="button"
              onClick={() => setVerFontes((v) => !v)}
              aria-expanded={verFontes}
              className="hover:text-tinta hover:underline underline-offset-2"
            >
              {verFontes ? "Ocultar fontes" : "Fontes"}
            </button>
          ) : null}
          <button
            type="button"
            onClick={coletar}
            disabled={rodando}
            className="flex items-center gap-1 font-semibold text-azul hover:underline underline-offset-2 disabled:opacity-60"
          >
            <span aria-hidden className={rodando ? "inline-block animate-spin" : ""}>
              ↻
            </span>
            {rodando ? "Buscando…" : "Buscar agora"}
          </button>
        </span>
      </div>

      {dev && verFontes && ultima?.porFonte?.length ? (
        <div className="mt-3 overflow-x-auto rounded-xl border border-linha bg-superficie px-3 py-2">
          <table className="w-full text-left">
            <thead>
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
      ) : null}
    </footer>
  );
}
