"use client";

import { useMemo, useState } from "react";
import { COR_CLASSE } from "@/components/SeloAderencia";
import {
  CLASSES,
  CRITERIOS,
  MODALIDADES,
  modalidadeDe,
  pontuar,
  sugestoes,
  type Modalidade,
  type Notas,
} from "@/lib/matriz";
import { dataBr } from "@/lib/radar";
import type { Acompanhamento, Oportunidade } from "@/types/oportunidade";

const ROTULOS = ["Nada", "Muito pouco", "Pouco", "Razoável", "Bem", "Totalmente"];

/** Matriz de aderência da página do edital: 7 critérios de 0 a 5, com sugestões automáticas. */
export default function MatrizAderencia({ o, inicial }: { o: Oportunidade; inicial?: Acompanhamento }) {
  const [notas, setNotas] = useState<Notas>(inicial?.matriz?.notas ?? {});
  const [modalidade, setModalidade] = useState<Modalidade>(modalidadeDe(o, inicial));
  const [salvoEm, setSalvoEm] = useState(inicial?.matriz?.em ?? "");
  const [mudou, setMudou] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [aviso, setAviso] = useState("");

  const sug = useMemo(() => sugestoes(o, modalidade), [o, modalidade]);
  const r = pontuar(notas);
  const faltamSugeridas = CRITERIOS.filter((c) => notas[c.id] == null && sug[c.id] != null);

  const marcar = (id: keyof Notas, n: number | undefined) => {
    setNotas((atual) => ({ ...atual, [id]: n }));
    setMudou(true);
    setAviso("");
  };

  async function salvar() {
    setSalvando(true);
    setAviso("");
    try {
      const resp = await fetch("/api/matriz", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: o.id, notas, modalidade }),
      });
      const corpo = await resp.json();
      if (!resp.ok) throw new Error(corpo.erro ?? "Falha ao salvar");
      setSalvoEm(corpo[o.id]?.matriz?.em ?? new Date().toISOString());
      setMudou(false);
      setAviso("Matriz salva.");
    } catch (e) {
      setAviso(e instanceof Error ? e.message : "Não foi possível salvar. Tente de novo.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="grid gap-5">
      <label className="grid gap-1 text-sm">
        <span className="font-semibold text-tinta">Modalidade</span>
        <select
          value={modalidade}
          onChange={(e) => {
            setModalidade(e.target.value as Modalidade);
            setMudou(true);
          }}
          className="max-w-sm rounded-lg border border-linha bg-superficie px-2.5 py-1.5 text-sm text-tinta"
        >
          {Object.entries(MODALIDADES).map(([id, m]) => (
            <option key={id} value={id}>
              {m.nome}
            </option>
          ))}
        </select>
        <span className="text-xs text-suave">{MODALIDADES[modalidade].dica}</span>
      </label>

      <ol className="grid gap-4">
        {CRITERIOS.map((c) => {
          const v = notas[c.id];
          const s = sug[c.id];
          return (
            <li key={c.id} className="grid gap-1.5">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <span className="text-sm font-bold text-tinta">
                  {c.nome} <span className="font-normal text-suave">· peso {c.peso}</span>
                </span>
                {v == null && s != null && (
                  <button type="button" onClick={() => marcar(c.id, s)} className="text-xs font-semibold text-azul underline">
                    Usar sugestão: {s} ({ROTULOS[s].toLowerCase()})
                  </button>
                )}
              </div>
              <p className="text-xs text-suave">{c.pergunta}</p>
              <div role="radiogroup" aria-label={c.nome} className="flex flex-wrap gap-1">
                {[0, 1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    role="radio"
                    aria-checked={v === n}
                    title={ROTULOS[n]}
                    onClick={() => marcar(c.id, v === n ? undefined : n)}
                    className={`h-9 min-w-9 rounded-lg border px-2 text-sm font-bold tabular-nums transition ${
                      v === n
                        ? "border-azul bg-azul text-white"
                        : s === n && v == null
                          ? "border-dashed border-azul text-azul"
                          : "border-linha text-tinta hover:border-azul/50"
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </li>
          );
        })}
      </ol>

      {faltamSugeridas.length > 0 && (
        <button
          type="button"
          onClick={() => {
            setNotas((atual) => ({ ...atual, ...Object.fromEntries(faltamSugeridas.map((c) => [c.id, sug[c.id]])) }));
            setMudou(true);
          }}
          className="justify-self-start text-sm font-semibold text-azul underline"
        >
          Usar as {faltamSugeridas.length} sugestões que faltam
        </button>
      )}

      <div className="grid gap-2 rounded-xl bg-fundo p-4" aria-live="polite">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-3xl font-extrabold tabular-nums text-tinta">
            {r.pontos}
            <span className="text-base font-semibold text-suave">/100</span>
          </span>
          {r.classe ? (
            <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${COR_CLASSE[r.classe]}`}>{CLASSES[r.classe].nome}</span>
          ) : (
            <span className="text-sm text-suave">
              {r.preenchidos} de {CRITERIOS.length} critérios: a classificação sai com todos preenchidos.
            </span>
          )}
        </div>
        {r.classe && <p className="text-sm text-tinta">{CLASSES[r.classe].encaminhamento}</p>}
        <p className="text-xs text-suave">
          75 ou mais: alta prioridade · 60 a 74: potencial · abaixo de 60: baixa · elegibilidade 0: inelegível.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={salvar}
          disabled={salvando || !mudou}
          className="rounded-botao bg-azul px-5 py-2.5 text-sm font-bold text-white hover:bg-azul-escuro disabled:opacity-50"
        >
          {salvando ? "Salvando…" : "Salvar matriz"}
        </button>
        {aviso && <span className="text-sm text-suave">{aviso}</span>}
        {!aviso && salvoEm && !mudou && <span className="text-xs text-suave">Salva em {dataBr(salvoEm)}</span>}
      </div>
    </div>
  );
}
