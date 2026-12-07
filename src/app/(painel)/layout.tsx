import type { ReactNode } from "react";
import Link from "next/link";
import MenuLateral from "@/components/MenuLateral";
import SinoNotificacoes from "@/components/SinoNotificacoes";
import { senhaConfigurada } from "@/lib/sessao";

/** Casca do painel: barra de topo + menu lateral. */
export default function LayoutPainel({ children }: { children: ReactNode }) {
  return (
    <>
      {/* Altura fixa (h-14): o menu lateral gruda logo abaixo dela. */}
      <header className="sticky top-0 z-20 h-14 border-b print:hidden border-linha bg-superficie">
        <div className="flex h-full items-center justify-between gap-4 px-4 md:px-6">
          <Link href="/" className="flex items-baseline gap-2">
            <span className="text-xl font-extrabold tracking-tight text-azul">
              radar<span className="text-magenta">.</span>
            </span>
            <span className="text-sm font-semibold text-tinta max-sm:hidden">Radar de Editais</span>
          </Link>
          <div className="flex items-center gap-4">
            <SinoNotificacoes />
            <span className="text-xs font-bold uppercase tracking-widest text-magenta">Instituto Ânima</span>
            {senhaConfigurada() && (
              <form method="post" action="/api/sair">
                <button type="submit" className="text-xs font-semibold text-suave hover:text-azul">
                  Sair
                </button>
              </form>
            )}
          </div>
        </div>
      </header>
      <div className="flex flex-1 max-md:flex-col">
        <MenuLateral />
        {/* No celular, folga embaixo para o conteúdo não ficar atrás do menu do rodapé. */}
        <div className="min-w-0 flex-1 max-md:pb-[calc(4.5rem+env(safe-area-inset-bottom))] print:pb-0">{children}</div>
      </div>
    </>
  );
}
