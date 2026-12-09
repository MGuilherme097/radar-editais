"use client";

import { IconeLua, IconeSol } from "@/components/Icones";
import { CHAVE_TEMA } from "@/lib/tema";

/**
 * Botão sol/lua no topo: alterna claro ↔ escuro e lembra a escolha.
 * Sem estado no React: o tema vive no data-tema do <html> (posto antes da página aparecer,
 * ver lib/tema.ts) e o CSS mostra o ícone certo (variante dark:).
 */
export default function BotaoTema() {
  function alternar() {
    const raiz = document.documentElement;
    const novo = raiz.dataset.tema === "escuro" ? "claro" : "escuro";
    raiz.dataset.tema = novo;
    try {
      localStorage.setItem(CHAVE_TEMA, novo);
    } catch {
      // Navegador sem armazenamento: vale só até recarregar.
    }
  }

  return (
    <button
      type="button"
      onClick={alternar}
      aria-label="Alternar entre modo claro e escuro"
      title="Modo claro / escuro"
      className="flex size-9 items-center justify-center rounded-full text-suave transition-colors hover:bg-azul-claro hover:text-azul"
    >
      <IconeLua className="size-5 dark:hidden" />
      <IconeSol className="hidden size-5 dark:block" />
    </button>
  );
}
