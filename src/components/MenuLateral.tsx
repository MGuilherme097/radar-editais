"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconeBussola, IconeCalendario, IconeGrade, IconeGrafico, IconeLixeira, IconePasta, IconePredio } from "@/components/Icones";

const ITENS = [
  { href: "/", rotulo: "Editais", Icone: IconeGrade, ativo: (p: string) => p === "/" || p.startsWith("/editais") },
  { href: "/cronograma", rotulo: "Cronograma", Icone: IconeCalendario, ativo: (p: string) => p.startsWith("/cronograma") },
  { href: "/perfil", rotulo: "Perfil", Icone: IconeBussola, ativo: (p: string) => p.startsWith("/perfil") },
  { href: "/financiadores", rotulo: "Financiadores", Icone: IconePredio, ativo: (p: string) => p.startsWith("/financiadores") },
  { href: "/repositorio", rotulo: "Repositório", Icone: IconePasta, ativo: (p: string) => p.startsWith("/repositorio") },
  { href: "/dashboard", rotulo: "Dashboard", Icone: IconeGrafico, ativo: (p: string) => p.startsWith("/dashboard") },
  { href: "/descartes", rotulo: "Descartes", Icone: IconeLixeira, ativo: (p: string) => p.startsWith("/descartes") },
];

export default function MenuLateral() {
  const caminho = usePathname();
  return (
    <nav
      aria-label="Menu principal"
      // No computador, coluna grudada abaixo do topo; no celular, barra fixa no rodapé (ao alcance do polegar).
      className="z-10 flex print:hidden shrink-0 gap-1 border-linha bg-superficie max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:border-t max-md:px-1 max-md:pb-[env(safe-area-inset-bottom)] max-md:shadow-[0_-2px_8px_rgba(0,0,0,0.06)] md:sticky md:top-14 md:h-[calc(100dvh-3.5rem)] md:w-24 md:flex-col md:self-start md:border-r md:py-4"
    >
      {ITENS.map(({ href, rotulo, Icone, ativo }) => {
        const marcado = ativo(caminho);
        return (
          <Link
            key={href}
            href={href}
            aria-current={marcado ? "page" : undefined}
            className={`flex min-w-0 flex-col items-center gap-1 px-1 py-2 text-[11px] max-md:flex-1 max-md:px-1 font-medium transition-colors md:mx-1 md:rounded-botao ${
              marcado ? "font-semibold text-azul-escuro md:bg-azul-claro md:shadow-[inset_3px_0_0_var(--color-ciano)]" : "text-suave hover:text-azul"
            }`}
          >
            <Icone className="size-6" />
            <span className="max-w-full truncate max-md:text-[10px]" title={rotulo}>
              {rotulo}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
