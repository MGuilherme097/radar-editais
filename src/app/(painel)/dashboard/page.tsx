import Link from "next/link";
import { connection } from "next/server";
import FaixaTitulo from "@/components/FaixaTitulo";
import { IconeGrade, IconeGrafico } from "@/components/Icones";
import { carregarDashboard } from "@/lib/painelDados";
import { dataBr, reais } from "@/lib/radar";

const numero = (n: number) => n.toLocaleString("pt-BR");

/** Escolha entre as duas telas do Dashboard. */
export default async function PaginaDashboard() {
  await connection(); // lê os dados a cada acesso, não no build
  const { radar, gestao, coleta } = await carregarDashboard();
  const inlabs = coleta?.inlabs;

  const botoes = [
    {
      href: "/dashboard/oportunidades",
      titulo: "Oportunidades do radar",
      texto: "Editais abertos por tema, estado, prazo e fonte, e editais prospectados por ano.",
      resumo: `${numero(radar.abertas)} abertas · ${numero(radar.novasSemana)} novas na semana`,
      Icone: IconeGrade,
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
        <div className="grid gap-4 md:grid-cols-2">
          {botoes.map(({ href, titulo, texto, resumo, Icone }) => (
            <Link
              key={href}
              href={href}
              className="group grid gap-3 rounded-2xl border border-linha bg-superficie p-6 transition-colors hover:border-azul hover:bg-azul-claro"
            >
              <Icone className="size-9 text-azul" />
              <span className="text-xl font-extrabold text-azul">{titulo}</span>
              <span className="text-sm text-suave">{texto}</span>
              <span className="text-sm font-semibold tabular-nums text-tinta">{resumo}</span>
              <span className="text-sm font-semibold text-magenta group-hover:underline">Abrir →</span>
            </Link>
          ))}
        </div>

        {inlabs && (
          <p
            role="status"
            className={`rounded-xl border px-4 py-2.5 text-sm ${
              inlabs.noAr ? "border-ok bg-ok-claro text-ok" : "border-linha bg-superficie text-suave"
            }`}
          >
            <b>INLABS (Diário Oficial da União):</b> {inlabs.detalhe}
            {coleta && ` · checado em ${dataBr(coleta.em)}`}
            {inlabs.noAr && " · cadastro em inlabs.in.gov.br, com e-mail institucional."}
          </p>
        )}
      </main>
    </>
  );
}
