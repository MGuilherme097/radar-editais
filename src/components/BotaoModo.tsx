"use client";

import { useState } from "react";

/**
 * Selo no topo, só para o proprietário (lib/modo.ts).
 * Alterna entre o modo dev (avisos técnicos visíveis) e "ver como a equipe".
 */
export default function BotaoModo({ previa }: { previa: boolean }) {
  const [trocando, setTrocando] = useState(false);

  async function alternar() {
    setTrocando(true);
    const r = await fetch("/api/modo", { method: "POST" }).catch(() => null);
    // Recarrega a página inteira: o sino só busca os avisos ao montar.
    if (r?.ok) window.location.reload();
    else setTrocando(false);
  }

  return (
    <button
      type="button"
      onClick={alternar}
      disabled={trocando}
      title={previa ? "Voltar a ver os avisos técnicos" : "Esconder os avisos técnicos e ver a tela como a equipe vê"}
      className={`rounded-full border px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide transition-colors disabled:opacity-60 ${
        previa
          ? "border-linha text-suave hover:border-azul hover:text-azul"
          : "border-magenta/40 bg-magenta/10 text-magenta hover:bg-magenta/20"
      }`}
    >
      {previa ? "Vendo como equipe" : "Modo dev"}
    </button>
  );
}
