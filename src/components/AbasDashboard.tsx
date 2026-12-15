import Link from "next/link";

const ABAS = [
  { chave: "oportunidades", href: "/dashboard/oportunidades", rotulo: "Oportunidades do radar" },
  { chave: "temas", href: "/dashboard/temas", rotulo: "Mapa de temas" },
  { chave: "gestao", href: "/dashboard/gestao", rotulo: "Gestão interna" },
] as const;

/** Troca entre as telas do Dashboard e volta para a escolha. */
export default function AbasDashboard({ ativa }: { ativa: (typeof ABAS)[number]["chave"] }) {
  return (
    <nav aria-label="Telas do dashboard" className="flex flex-wrap items-center gap-2">
      <Link href="/dashboard" className="mr-2 text-sm font-semibold text-suave hover:text-azul">
        ← Dashboard
      </Link>
      {ABAS.map((a) => (
        <Link
          key={a.chave}
          href={a.href}
          aria-current={a.chave === ativa ? "page" : undefined}
          className={`rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors ${
            a.chave === ativa
              ? "border-azul bg-azul text-white"
              : "border-linha bg-superficie text-tinta hover:border-azul hover:text-azul"
          }`}
        >
          {a.rotulo}
        </Link>
      ))}
    </nav>
  );
}
