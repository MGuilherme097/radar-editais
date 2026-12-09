import FolhasMarca from "@/components/FolhasMarca";

/** Faixa de título das telas: gradiente marinho→roxo da marca, com as folhas do Instituto à direita. */
export default function FaixaTitulo({ titulo }: { titulo: string }) {
  return (
    <div className="relative overflow-hidden bg-marca">
      <FolhasMarca />
      <div className="relative mx-auto max-w-7xl px-4 py-6 md:px-8">
        <h1 className="text-xl font-bold text-white text-balance md:text-2xl">{titulo}</h1>
      </div>
      <div className="relative h-[3px] bg-folha" />
    </div>
  );
}
