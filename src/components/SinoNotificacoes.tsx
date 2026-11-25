"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { IconeSino } from "@/components/Icones";
import { dataBr } from "@/lib/radar";

/** Proposta nova que aparece no sino (vem de /api/notificacoes). */
export type Notificacao = { id: string; titulo: string; financiador: string; coletadoEm: string };

// O "já vi" fica só neste navegador: a equipe entra com uma senha só, sem usuário.
const CHAVE_VISTO = "radar:notificacoes-vistas-ate";

function lerVisto(): string {
  try {
    return localStorage.getItem(CHAVE_VISTO) ?? "";
  } catch {
    return "";
  }
}

function gravarVisto(iso: string) {
  try {
    localStorage.setItem(CHAVE_VISTO, iso);
  } catch {
    // Navegador sem armazenamento: o contador só não lembra o que já foi visto.
  }
}

/** Sino no topo: lista as propostas novas da coleta, com contador das que ainda não foram vistas. */
export default function SinoNotificacoes() {
  const [itens, setItens] = useState<Notificacao[] | null>(null);
  const [vistoAte, setVistoAte] = useState("");
  const [aberto, setAberto] = useState(false);
  const caixa = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/notificacoes", { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<Notificacao[]>) : []))
      .then((lista) => {
        setVistoAte(lerVisto());
        setItens(lista);
      })
      .catch(() => setItens([]));
  }, []);

  // Fecha com Esc ou clique fora.
  useEffect(() => {
    if (!aberto) return;
    const fora = (e: MouseEvent) => {
      if (caixa.current && !caixa.current.contains(e.target as Node)) setAberto(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setAberto(false);
    document.addEventListener("mousedown", fora);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", fora);
      document.removeEventListener("keydown", esc);
    };
  }, [aberto]);

  const naoVistas = (itens ?? []).filter((n) => n.coletadoEm > vistoAte).length;

  function alternar() {
    const abrir = !aberto;
    setAberto(abrir);
    // Ao abrir, o que está na lista passa a contar como visto (o destaque some na próxima abertura).
    if (abrir && itens?.length) gravarVisto(itens[0].coletadoEm > vistoAte ? itens[0].coletadoEm : vistoAte);
    if (!abrir) setVistoAte(lerVisto());
  }

  return (
    <div ref={caixa} className="relative">
      <button
        type="button"
        onClick={alternar}
        aria-expanded={aberto}
        aria-label={naoVistas ? `Notificações: ${naoVistas} propostas novas` : "Notificações"}
        className="relative flex size-9 items-center justify-center rounded-full text-suave transition-colors hover:bg-azul-claro hover:text-azul"
      >
        <IconeSino className="size-6" />
        {naoVistas > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-magenta px-1 text-[11px] font-bold leading-none text-white">
            {naoVistas > 9 ? "9+" : naoVistas}
          </span>
        )}
      </button>

      {aberto && (
        // No celular o sino não fica colado na borda direita (tem o nome e o "sair" ao lado),
        // então a caixa ancorada nele vazava pela esquerda: ali ela fica presa à tela, não ao sino.
        <div className="absolute right-0 top-11 z-30 w-[22rem] overflow-hidden max-sm:fixed max-sm:inset-x-4 max-sm:top-16 max-sm:w-auto rounded-xl border border-linha bg-superficie shadow-lg">
          <div className="border-b border-linha px-4 py-3">
            <p className="text-sm font-bold text-tinta">Propostas novas</p>
            <p className="text-xs text-suave">Encontradas pelo radar nos últimos 7 dias</p>
          </div>
          {itens == null ? (
            <p className="px-4 py-6 text-center text-sm text-suave">Carregando…</p>
          ) : itens.length === 0 ? (
            <p className="px-4 py-6 text-center text-sm text-suave">Nenhuma proposta nova por enquanto.</p>
          ) : (
            <ul className="max-h-[60vh] divide-y divide-linha overflow-y-auto">
              {itens.map((n) => {
                const nova = n.coletadoEm > vistoAte;
                return (
                  <li key={n.id}>
                    <Link
                      href={`/editais/${n.id}`}
                      onClick={() => setAberto(false)}
                      className={`flex gap-3 px-4 py-3 transition-colors hover:bg-azul-claro ${nova ? "bg-azul-claro/40" : ""}`}
                    >
                      <span
                        aria-hidden
                        className={`mt-1.5 size-2 shrink-0 rounded-full ${nova ? "bg-magenta" : "bg-transparent"}`}
                      />
                      <span className="min-w-0">
                        <span className="line-clamp-2 text-sm font-semibold text-tinta">{n.titulo}</span>
                        <span className="mt-0.5 block truncate text-xs text-suave">
                          {n.financiador ? `${n.financiador} · ` : ""}
                          {dataBr(n.coletadoEm)}
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
