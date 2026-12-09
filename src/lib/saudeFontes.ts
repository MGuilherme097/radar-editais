import type { InfoColeta } from "@/lib/armazenamento";

/** Coletas seguidas sem ler nada a partir das quais a fonte aparece como parada. */
export const MIN_PARADA = 3;

/** Alerta das fontes da última coleta (mesma regra no rodapé da Central e no sino). */
export type AlertaFontes = {
  /** Quando foi a coleta: o "já vi" do sino é por coleta. */
  em: string;
  /** A coleta inteira falhou. */
  erro?: string;
  /** Uma linha por fonte com problema, já em texto para a equipe. */
  problemas: string[];
};

/** Fontes que falharam nesta coleta ou estão há MIN_PARADA+ coletas sem ler nada. null = tudo certo. */
export function alertaFontes(ultima: InfoColeta | null): AlertaFontes | null {
  if (!ultima) return null;
  // Já vem como "Fonte: mensagem do erro" (lib/coleta.ts).
  const falhas = ultima.falhas ?? [];
  const paradas = (ultima.porFonte ?? [])
    .filter((f) => f.semLeitura >= MIN_PARADA && !falhas.some((x) => x.startsWith(`${f.fonte}:`)))
    .map((f) => `${f.fonte}: sem dados há ${f.semLeitura} coletas`);
  const problemas = [...falhas, ...paradas];
  if (!ultima.erro && !problemas.length) return null;
  return { em: ultima.em, erro: ultima.erro, problemas };
}
