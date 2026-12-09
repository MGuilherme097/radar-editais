"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { dataBr } from "@/lib/radar";

export type LadoPar = { id: string; titulo: string; fonte: string; prazo: string | null; financiador: string };
export type ParSugerido = { a: LadoPar; b: LadoPar; motivo: string };

/** Envia a decisão da equipe sobre dois editais (POST) ou desfaz (DELETE). Devolve a mensagem de erro, se houver. */
export async function decidirPar(a: string, b: string, mesmo: boolean | null): Promise<string | null> {
  try {
    const r = await fetch("/api/pares", {
      method: mesmo === null ? "DELETE" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(mesmo === null ? { a, b } : { a, b, mesmo }),
    });
    if (r.ok) return null;
    const j = (await r.json().catch(() => ({}))) as { erro?: string };
    return j.erro ?? "Não foi possível salvar. Tente de novo.";
  } catch {
    return "Não foi possível salvar. Tente de novo.";
  }
}

function Lado({ l }: { l: LadoPar }) {
  return (
    <div className="grid min-w-0 gap-0.5">
      <Link href={`/editais/${l.id}`} className="line-clamp-2 font-semibold text-tinta hover:text-azul">
        {l.titulo}
      </Link>
      <span className="text-xs text-suave">
        {l.fonte} · {l.prazo ? `prazo ${dataBr(l.prazo)}` : "sem prazo"}
        {l.financiador ? ` · ${l.financiador}` : ""}
      </span>
    </div>
  );
}

/** Pares parecidos que a regra automática não juntou: a equipe decide com um clique (camada 4). */
export default function PossiveisCopias({ pares }: { pares: ParSugerido[] }) {
  const router = useRouter();
  const [salvando, setSalvando] = useState<string | null>(null);
  const [erro, setErro] = useState("");
  const [decididos, setDecididos] = useState<Set<string>>(new Set());
  const visiveis = pares.filter((p) => !decididos.has(`${p.a.id}|${p.b.id}`));
  if (!visiveis.length) return null;

  async function decidir(p: ParSugerido, mesmo: boolean) {
    const k = `${p.a.id}|${p.b.id}`;
    setSalvando(k);
    setErro("");
    const falha = await decidirPar(p.a.id, p.b.id, mesmo);
    setSalvando(null);
    if (falha) return setErro(falha);
    setDecididos((d) => new Set(d).add(k));
    if (mesmo) router.refresh(); // a cópia sai da lista
  }

  return (
    <details className="mb-4 rounded-folha border border-breve/40 bg-breve-claro/40 p-4">
      <summary className="cursor-pointer text-sm font-semibold text-tinta">
        Possíveis cópias ({visiveis.length}): editais parecidos que podem ser o mesmo vindo de fontes diferentes
      </summary>
      <p className="mt-2 text-sm text-suave">
        A decisão vale para as próximas coletas. “É o mesmo edital” deixa uma cópia só no radar; “São diferentes” para de
        sugerir o par. Dá para desfazer na página do edital.
      </p>
      {erro && <p className="mt-2 text-sm text-urgente">{erro}</p>}
      <ul className="mt-3 grid gap-3">
        {visiveis.map((p) => {
          const k = `${p.a.id}|${p.b.id}`;
          return (
            <li key={k} className="grid gap-3 rounded-xl border border-linha bg-superficie p-3 text-sm">
              <div className="grid gap-3 md:grid-cols-2">
                <Lado l={p.a} />
                <Lado l={p.b} />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="mr-auto text-xs text-suave">Por quê: {p.motivo}</span>
                <button
                  type="button"
                  disabled={salvando === k}
                  onClick={() => decidir(p, true)}
                  className="rounded-botao bg-azul px-3 py-1.5 font-semibold text-white hover:bg-azul-escuro disabled:opacity-60"
                >
                  É o mesmo edital
                </button>
                <button
                  type="button"
                  disabled={salvando === k}
                  onClick={() => decidir(p, false)}
                  className="rounded-botao border border-linha px-3 py-1.5 font-semibold text-tinta hover:border-azul/40 disabled:opacity-60"
                >
                  São diferentes
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </details>
  );
}
