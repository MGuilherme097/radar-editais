import { connection } from "next/server";
import AbasDashboard from "@/components/AbasDashboard";
import FaixaTitulo from "@/components/FaixaTitulo";
import MapaTemas, { type DocMapa } from "@/components/MapaTemas";
import { lerAcompanhamento, lerOportunidades, lerPares, lerRecusas } from "@/lib/armazenamento";
import { noRadar } from "@/lib/painelDados";
import { dataBr } from "@/lib/radar";

export default async function DashboardTemas() {
  await connection(); // lê os dados a cada acesso, não no build
  const [todas, acomp, pares, recusas] = await Promise.all([
    lerOportunidades(),
    lerAcompanhamento(),
    lerPares(),
    lerRecusas().catch(() => []),
  ]);

  const radar: DocMapa[] = noRadar(todas, acomp, pares).map((o) => ({
    id: o.id,
    titulo: o.titulo,
    fonte: o.fonte,
    link: `/editais/${encodeURIComponent(o.id)}`,
  }));
  const fora: DocMapa[] = recusas.map((r, i) => ({ id: `r${i}`, titulo: r.titulo, fonte: r.fonte, link: r.link, motivo: r.motivo }));
  const primeira = recusas.reduce<string | null>((m, r) => (!m || r.primeiraVez < m ? r.primeiraVez : m), null);

  return (
    <>
      <FaixaTitulo titulo="Dashboard: mapa de temas" />
      <main className="mx-auto grid max-w-7xl gap-6 px-4 py-6 md:px-8">
        <AbasDashboard ativa="temas" />
        <MapaTemas radar={radar} fora={fora} desde={primeira ? dataBr(primeira) : null} />
      </main>
    </>
  );
}
