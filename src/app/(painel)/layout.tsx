import type { ReactNode } from "react";
import Link from "next/link";
import BotaoTema from "@/components/BotaoTema";
import MenuLateral from "@/components/MenuLateral";
import SinoNotificacoes from "@/components/SinoNotificacoes";
import BotaoModo from "@/components/BotaoModo";
import { lerModo } from "@/lib/modo";
import { senhaConfigurada } from "@/lib/sessao";

/** Casca do painel: barra de topo + menu lateral. */
export default async function LayoutPainel({ children }: { children: ReactNode }) {
  const modo = await lerModo();
  return (
    <>
      {/* Altura fixa (h-14): o menu lateral gruda logo abaixo dela. */}
      <header className="sticky top-0 z-20 h-14 border-b print:hidden border-linha bg-superficie">
        <div className="flex h-full items-center justify-between gap-4 px-4 md:px-6">
          <Link href="/" className="flex items-center gap-3" aria-label="Radar de Editais do Instituto Ânima: início">
            {/* Logo oficial, do site do Instituto; no modo escuro, a versão negativa (letras claras). */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-instituto-anima.svg" alt="Instituto Ânima" width={151} height={20} className="h-4 w-auto sm:h-5 dark:hidden" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-instituto-anima-negativo.svg" alt="Instituto Ânima" width={151} height={20} className="hidden h-4 w-auto sm:h-5 dark:block" />
            <span aria-hidden className="h-6 w-px bg-linha" />
            <span className="text-xl font-extrabold tracking-tight text-tinta">
              radar<span className="text-ciano">.</span>
            </span>
          </Link>
          <div className="flex items-center gap-2 sm:gap-4">
            {modo.dono && <BotaoModo previa={modo.previa} />}
            <BotaoTema />
            <SinoNotificacoes />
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
