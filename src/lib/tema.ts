/** Escolha de cada pessoa (claro/escuro), só neste navegador. Sem escolha, segue o tema do sistema. */
export const CHAVE_TEMA = "radar:tema";

/**
 * Roda no <head> antes da página aparecer, para não piscar branco no modo escuro.
 * Fica em texto porque vai inline no layout raiz.
 */
export const SCRIPT_TEMA = `(function(){try{var t=localStorage.getItem("${CHAVE_TEMA}");var e=t?t==="escuro":matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.dataset.tema=e?"escuro":"claro"}catch(_){}})()`;
