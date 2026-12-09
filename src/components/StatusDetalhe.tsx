"use client";

import { useState } from "react";
import BotaoDesfazerDescarte from "@/components/BotaoDesfazerDescarte";
import StatusControle from "@/components/StatusControle";
import { dataBr, reais } from "@/lib/radar";
import type { Acompanhamento } from "@/types/oportunidade";

/** "R$ 150.000,50" / "150000" / "150.000" -> 150000.5 (null se inválido). */
function lerReais(txt: string): number | null {
  const limpo = txt.replace(/[^\d,.]/g, "");
  if (!limpo) return null;
  // Formato brasileiro: ponto separa milhar, vírgula separa centavos.
  const n = Number(limpo.replace(/\./g, "").replace(",", "."));
  return Number.isFinite(n) && n >= 0 ? n : null;
}

/** Caixa de status da página do edital (guarda o estado localmente após salvar). */
export default function StatusDetalhe({ id, titulo, inicial }: { id: string; titulo: string; inicial?: Acompanhamento }) {
  const [acomp, setAcomp] = useState(inicial);
  const [valor, setValor] = useState(inicial?.valorCaptado != null ? String(inicial.valorCaptado).replace(".", ",") : "");
  const [salvando, setSalvando] = useState(false);
  const [aviso, setAviso] = useState("");

  async function salvarValor(e: React.FormEvent) {
    e.preventDefault();
    const n = lerReais(valor);
    if (valor.trim() && n == null) {
      setAviso("Valor inválido. Use só números, ex.: 150.000,00");
      return;
    }
    setSalvando(true);
    setAviso("");
    try {
      const r = await fetch("/api/acompanhamento", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: "Aprovada", valorCaptado: n }),
      });
      if (!r.ok) throw new Error((await r.json()).erro ?? "Falha ao salvar");
      setAcomp((await r.json())[id]);
      setAviso("Valor salvo.");
    } catch {
      setAviso("Não foi possível salvar. Tente de novo.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="grid gap-2">
      <StatusControle
        id={id}
        titulo={titulo}
        status={acomp?.status ?? "Nova"}
        onSalvo={(mapa) => setAcomp(mapa[id])}
      />
      {acomp?.em && <p className="text-xs text-suave">Atualizado em {dataBr(acomp.em)}</p>}
      {acomp?.status === "Aprovada" && (
        <form onSubmit={salvarValor} className="grid gap-1 rounded-xl bg-ok-claro p-3">
          <label htmlFor={`valor-${id}`} className="text-xs font-semibold text-ok">
            Valor captado (R$)
          </label>
          <div className="flex gap-2">
            <input
              id={`valor-${id}`}
              inputMode="decimal"
              value={valor}
              onChange={(e) => setValor(e.target.value)}
              placeholder="Ex.: 150.000,00"
              className="min-w-0 flex-1 rounded-lg border border-linha bg-superficie px-2.5 py-1.5 text-sm text-tinta tabular-nums"
            />
            <button
              type="submit"
              disabled={salvando}
              className="rounded-botao bg-azul px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-60"
            >
              Salvar
            </button>
          </div>
          <p className="text-xs text-suave" aria-live="polite">
            {aviso || (acomp.valorCaptado != null ? `Registrado: ${reais(acomp.valorCaptado)}` : "Entra no total captado do dashboard.")}
          </p>
        </form>
      )}
      {acomp?.status === "Descartada" && (
        <>
          {acomp.motivoDescarte && (
            <p className="border-l-2 border-linha pl-2 text-sm text-suave">
              <b className="text-tinta">Motivo do descarte: </b>
              {acomp.motivoDescarte}
            </p>
          )}
          <BotaoDesfazerDescarte id={id} statusAnterior={acomp.statusAnterior} onDesfeito={(mapa) => setAcomp(mapa[id])} />
        </>
      )}
    </div>
  );
}
