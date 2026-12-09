/**
 * Folhas diagonais da identidade do Instituto (como a ilustração do topo do site):
 * uma folha cheia em gradiente roxo→ciano e uma só de contorno ciano. Só decoração.
 * Vai dentro de um bloco com `relative overflow-hidden`.
 */
export default function FolhasMarca() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 w-[min(560px,70%)] overflow-hidden print:hidden">
      <div className="absolute -right-10 -top-16 h-40 w-[26rem] -rotate-[24deg] bg-folha opacity-70 [border-radius:120px_18px_120px_18px] md:h-48" />
      <div className="absolute bottom-[-2.5rem] right-48 h-20 w-44 -rotate-[24deg] border border-ciano/70 [border-radius:60px_10px_60px_10px] max-md:hidden" />
    </div>
  );
}
