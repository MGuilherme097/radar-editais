import Link from "next/link";
import { connection } from "next/server";
import FaixaTitulo from "@/components/FaixaTitulo";
import { IconeBussola, IconeGrade, IconeGrafico } from "@/components/Icones";
import { carregarDashboard } from "@/lib/painelDados";
import { reais } from "@/lib/radar";

const numero = (n: number) => n.toLocaleString("pt-BR");

/** Escolha entre as telas do Dashboard. */
export default async function PaginaDashboard() {
  await connection(); // lê os dados a cada acesso, não no build
  const { radar, gestao } = await carregarDashboard();

  const botoes = [
    {
      href: "/dashboard/oportunidades",
      titulo: "Oportunidades do radar",
      texto: "Editais abertos por tema, estado, prazo e fonte, e editais prospectados por ano.",
      resumo: `${numero(radar.abertas)} abertas · ${numero(radar.novasSemana)} novas na semana`,
      Icone: IconeGrade,
    },
    {
      href: "/dashboard/temas",
      titulo: "Mapa de temas",
      texto: "Os temas que mais aparecem nos editais: os do radar e os que a triagem deixou de fora.",
      resumo: "Para achar temas novos de prospecção",
      Icone: IconeBussola,
    },
    {
      href: "/dashboard/gestao",
      titulo: "Gestão interna",
      texto: "Prospectados, submetidos e aprovados, taxa de aprovação e valor captado.",
      resumo: `${numero(gestao.aprovados)} aprovados · ${reais(gestao.captado)} captados`,
      Icone: IconeGrafico,
    },
  ];

  return (
    <>
      <FaixaTitulo titulo="Dashboard de editais" />
      <main className="mx-auto grid max-w-5xl gap-6 px-4 py-8 md:px-8">
        <div className="grid gap-4 md:grid-cols-3">
          {botoes.map(({ href, titulo, texto, resumo, Icone }) => (
            <Link
              key={href}
              href={href}
              className="group grid gap-3 rounded-folha border border-linha bg-superficie p-6 transition-colors hover:border-azul hover:bg-azul-claro"
            >
              <Icone className="size-9 text-azul" />
              <span className="text-xl font-extrabold text-azul">{titulo}</span>
              <span className="text-sm text-suave">{texto}</span>
              <span className="text-sm font-semibold tabular-nums text-tinta">{resumo}</span>
              <span className="text-sm font-semibold text-magenta group-hover:underline">Abrir →</span>
            </Link>
          ))}
        </div>
      </main>
    </>
  );
}
