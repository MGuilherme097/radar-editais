// Editais que as fontes leram e a régua do perfil recusou (desde 15/12/2026).
// Alimentam a camada "Ficou de fora" do Mapa de temas: o que os financiadores estão pedindo e o radar não pega.
// Só entram avisos que já passaram pelo filtro de cada fonte (é edital/chamamento aberto para OSC); as notícias
// dos portais ficam de fora porque trazem de tudo (relatório, evento, entrevista).
//
// Sem dependência de servidor: as fontes anotam aqui durante a coleta e lib/coleta.ts recolhe no fim.
import { motivoForaDoPerfil } from "./perfil.ts";

export type Recusa = {
  titulo: string;
  fonte: string;
  /** "fora do perfil: <motivo>" (régua de exclusão) ou "nenhuma linha do perfil". */
  motivo: string;
  link: string | null;
};

/** Guardado no armazenamento: a mesma recusa vista em várias coletas vira uma linha só. */
export type RecusaGuardada = Recusa & { primeiraVez: string; ultimaVez: string };

/** Por quanto tempo uma recusa fica (contado da última vez que a fonte ainda listava o edital). */
export const DIAS_RECUSAS = 30;

let anotadas: Recusa[] = [];

/** A régua do perfil recusou: guarda o motivo legível. `texto` = o que foi triado (título e objeto). */
export function anotarRecusa(fonte: string, titulo: string, texto: string, link: string | null = null) {
  const fora = motivoForaDoPerfil(texto);
  anotadas.push({
    fonte,
    titulo: titulo.replace(/\s+/g, " ").trim().slice(0, 220),
    motivo: fora ? `fora do perfil: ${fora}` : "nenhuma linha do perfil",
    link,
  });
}

/** Começa uma coleta do zero e devolve o que foi anotado até aqui (o que sobrou de uma coleta anterior some). */
export function recolherRecusas(): Recusa[] {
  const saida = anotadas;
  anotadas = [];
  return saida;
}
