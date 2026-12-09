"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { decidirPar } from "@/components/PossiveisCopias";
import { dataBr } from "@/lib/radar";
import type { OutraFonte } from "@/lib/painelDados";

type Opcao = { id: string; titulo: string; fonte: string; prazo: string | null };

type Props = {
  id: string;
  prazo: string | null;
  /** Outras fontes do mesmo edital (pela regra ou pela equipe). */
  outras: OutraFonte[];
  /** Marcados pela equipe como "não é cópia". */
  diferentes: { id: string; titulo: string; fonte: string }[];
  /** Editais do radar que podem ser escolhidos em "É cópia de…". */
  opcoes: Opcao[];
};

const botaoTexto = "text-xs font-semibold text-azul hover:underline disabled:opacity-60";

/** Cópias deste edital em outras fontes e a decisão da equipe (camada 4 da deduplicação). */
export default function CopiasEdital({ id, prazo, outras, diferentes, opcoes }: Props) {
  const router = useRouter();
  const [escolha, setEscolha] = useState("");
  const [filtro, setFiltro] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");

  // Os de mesmo prazo primeiro (cópias quase sempre têm o mesmo), depois pelo título.
  const lista = useMemo(() => {
    const f = filtro.trim().toLowerCase();
    return opcoes
      .filter((o) => !f || `${o.titulo} ${o.fonte}`.toLowerCase().includes(f))
      .sort((a, b) => Number(b.prazo === prazo) - Number(a.prazo === prazo) || a.titulo.localeCompare(b.titulo));
  }, [opcoes, filtro, prazo]);

  async function decidir(outro: string, mesmo: boolean | null, confirmar?: string) {
    if (confirmar && !window.confirm(confirmar)) return;
    setSalvando(true);
    setErro("");
    const falha = await decidirPar(id, outro, mesmo);
    setSalvando(false);
    if (falha) return setErro(falha);
    setEscolha("");
    router.refresh();
  }

  return (
    <div className="grid gap-3 text-sm">
      {outras.length ? (
        <ul className="grid gap-2">
          {outras.map((c) => (
            <li key={c.id} className="grid gap-1 rounded-lg border border-linha p-2.5">
              <a href={c.link} target="_blank" rel="noopener noreferrer" className="line-clamp-2 font-semibold text-tinta hover:text-azul">
                {c.titulo}
              </a>
              <span className="text-xs text-suave">
                {c.fonte} · {c.por === "equipe" ? "confirmado pela equipe" : "juntado automaticamente"}
              </span>
              {c.por === "equipe" ? (
                <button
                  type="button"
                  disabled={salvando}
                  onClick={() => decidir(c.id, null, "Desfazer? Os dois voltam a ser comparados pelas regras automáticas.")}
                  className={`justify-self-start ${botaoTexto}`}
                >
                  ↶ Desfazer
                </button>
              ) : (
                <button
                  type="button"
                  disabled={salvando}
                  onClick={() => decidir(c.id, false, "Marcar como editais diferentes? Os dois voltam a aparecer no radar.")}
                  className={`justify-self-start ${botaoTexto}`}
                >
                  Não é o mesmo edital
                </button>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-suave">Nenhuma outra fonte conhecida para este edital.</p>
      )}

      {diferentes.length > 0 && (
        <div className="grid gap-1">
          <p className="text-xs font-semibold text-suave">Marcados como editais diferentes:</p>
          {diferentes.map((d) => (
            <p key={d.id} className="flex flex-wrap items-baseline gap-x-2 text-xs">
              <Link href={`/editais/${d.id}`} className="text-tinta hover:text-azul">
                {d.titulo}
              </Link>
              <span className="text-suave">({d.fonte})</span>
              <button type="button" disabled={salvando} onClick={() => decidir(d.id, null)} className={botaoTexto}>
                desfazer
              </button>
            </p>
          ))}
        </div>
      )}

      <details className="rounded-lg border border-dashed border-linha p-2.5">
        <summary className="cursor-pointer font-semibold text-tinta">É cópia de outro edital do radar?</summary>
        <div className="mt-2 grid gap-2">
          <input
            type="search"
            value={filtro}
            onChange={(e) => setFiltro(e.target.value)}
            placeholder="Filtrar por título ou fonte"
            aria-label="Filtrar editais"
            className="rounded-lg border border-linha bg-superficie px-2.5 py-1.5"
          />
          <select
            value={escolha}
            onChange={(e) => setEscolha(e.target.value)}
            aria-label="Edital do qual este é cópia"
            className="rounded-lg border border-linha bg-superficie px-2.5 py-1.5"
          >
            <option value="">Escolha o edital…</option>
            {lista.map((o) => (
              <option key={o.id} value={o.id}>
                {o.titulo.slice(0, 90)} ({o.fonte.split(" — ")[0]}
                {o.prazo ? `, ${dataBr(o.prazo)}` : ""})
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={!escolha || salvando}
            onClick={() => decidir(escolha, true)}
            className="justify-self-start rounded-botao bg-azul px-3 py-1.5 font-semibold text-white hover:bg-azul-escuro disabled:opacity-50"
          >
            {salvando ? "Salvando…" : "É o mesmo edital"}
          </button>
          <p className="text-xs text-suave">
            Fica uma cópia só no radar: a que a equipe já acompanha ou, se nenhuma, a de fonte mais completa.
          </p>
        </div>
      </details>
      {erro && <p className="text-xs text-urgente">{erro}</p>}
    </div>
  );
}
