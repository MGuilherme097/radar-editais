"use client";

import Link from "next/link";
import { useState } from "react";
import {
  dataSubmissao,
  ESFORCOS,
  etapasModelo,
  FOLGA_DIAS,
  novoId,
  situacao,
  TIPOS,
  type Esforco,
  type Etapa,
  type TipoEtapa,
} from "@/lib/cronograma";
import { MODALIDADES, modalidadeDe } from "@/lib/matriz";
import { dataBr } from "@/lib/radar";
import type { Acompanhamento, Oportunidade } from "@/types/oportunidade";

const COR_SITUACAO = {
  feita: "text-ok",
  atrasada: "text-urgente font-bold",
  semana: "text-breve font-bold",
  futura: "text-suave",
} as const;

const ROTULO_SITUACAO = { feita: "Feita", atrasada: "Atrasada", semana: "Esta semana", futura: "" } as const;

const campo = "rounded-lg border border-linha bg-superficie px-2 py-1.5 text-sm text-tinta";

/** Cronograma da proposta: etapas com data, tipo (eliminatória ou nota) e esforço. */
export default function EtapasProposta({ o, inicial }: { o: Oportunidade; inicial?: Acompanhamento }) {
  const [etapas, setEtapas] = useState<Etapa[]>(inicial?.etapas ?? []);
  const [mudou, setMudou] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [aviso, setAviso] = useState("");

  const modalidade = modalidadeDe(o, inicial);
  const submissao = dataSubmissao(o.prazo);
  const pendentes = etapas.filter((e) => !e.feita);
  const eliminatoriasPendentes = pendentes.filter((e) => e.tipo === "eliminatoria").length;

  const mudar = (lista: Etapa[]) => {
    setEtapas(lista);
    setMudou(true);
    setAviso("");
  };
  const alterar = (id: string, parte: Partial<Etapa>) => mudar(etapas.map((e) => (e.id === id ? { ...e, ...parte } : e)));

  async function salvar() {
    setSalvando(true);
    setAviso("");
    try {
      const resp = await fetch("/api/etapas", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: o.id, etapas }),
      });
      const corpo = await resp.json();
      if (!resp.ok) throw new Error(corpo.erro ?? "Falha ao salvar");
      setEtapas(corpo[o.id]?.etapas ?? etapas);
      setMudou(false);
      setAviso("Cronograma salvo.");
    } catch (e) {
      setAviso(e instanceof Error ? e.message : "Não foi possível salvar. Tente de novo.");
    } finally {
      setSalvando(false);
    }
  }

  if (etapas.length === 0 && !mudou) {
    return (
      <div className="grid gap-3 text-sm">
        <p className="text-suave">
          Ainda sem cronograma. O modelo para <strong className="text-tinta">{MODALIDADES[modalidade].nome}</strong> traz{" "}
          as etapas típicas com datas contadas para trás a partir de{" "}
          {o.prazo ? (
            <>
              {dataBr(submissao)} ({FOLGA_DIAS} dias antes do prazo de {dataBr(o.prazo)})
            </>
          ) : (
            <>{dataBr(submissao)} (sem prazo no edital: 30 dias a partir de hoje)</>
          )}
          . Depois é só ajustar.
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => mudar(etapasModelo(o.prazo, modalidade))}
            className="rounded-botao bg-azul px-4 py-2 text-sm font-bold text-white hover:bg-azul-escuro"
          >
            Montar cronograma pelo modelo
          </button>
          <button
            type="button"
            onClick={() => mudar([{ id: novoId(), nome: "", tipo: "eliminatoria", esforco: "media", ate: submissao }])}
            className="rounded-botao border border-azul px-4 py-2 text-sm font-semibold text-azul hover:bg-azul-claro"
          >
            Começar do zero
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
        <span>
          <strong className="tabular-nums">{pendentes.length}</strong> de {etapas.length} etapas pendentes
        </span>
        <span className={eliminatoriasPendentes ? "text-urgente" : "text-ok"}>
          <strong className="tabular-nums">{eliminatoriasPendentes}</strong> eliminatórias pendentes
        </span>
        {o.prazo && <span className="text-suave">Prazo oficial: {dataBr(o.prazo)}</span>}
      </div>

      <ol className="grid gap-2">
        {etapas.map((e) => {
          const s = situacao(e);
          const depoisDoPrazo = o.prazo != null && e.ate > o.prazo.slice(0, 10);
          return (
            <li
              key={e.id}
              className={`grid gap-2 rounded-xl border p-3 ${e.feita ? "border-linha bg-fundo" : s === "atrasada" ? "border-urgente/40" : "border-linha"}`}
            >
              <div className="flex items-start gap-2">
                <input
                  type="checkbox"
                  checked={Boolean(e.feita)}
                  onChange={(ev) => alterar(e.id, { feita: ev.target.checked || undefined })}
                  aria-label={`Marcar "${e.nome || "etapa"}" como feita`}
                  className="mt-2 size-4 shrink-0 accent-azul"
                />
                <textarea
                  rows={1}
                  value={e.nome}
                  onChange={(ev) => alterar(e.id, { nome: ev.target.value.replace(/\n/g, " ") })}
                  placeholder="O que precisa ser feito"
                  aria-label="Nome da etapa"
                  className={`${campo} field-sizing-content min-w-0 flex-1 resize-none ${e.feita ? "text-suave line-through" : ""}`}
                />
                <button
                  type="button"
                  onClick={() => mudar(etapas.filter((x) => x.id !== e.id))}
                  aria-label={`Apagar "${e.nome || "etapa"}"`}
                  title="Apagar etapa"
                  className="mt-1 px-1 text-lg leading-none text-suave hover:text-urgente"
                >
                  ×
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2 pl-6 text-sm">
                <select
                  value={e.tipo}
                  onChange={(ev) => alterar(e.id, { tipo: ev.target.value as TipoEtapa })}
                  title={TIPOS[e.tipo].dica}
                  aria-label="Tipo da etapa"
                  className={campo}
                >
                  {Object.entries(TIPOS).map(([id, t]) => (
                    <option key={id} value={id}>
                      {t.curto} {t.nome}
                    </option>
                  ))}
                </select>
                <select
                  value={e.esforco}
                  onChange={(ev) => alterar(e.id, { esforco: ev.target.value as Esforco })}
                  aria-label="Esforço da etapa"
                  className={campo}
                >
                  {Object.entries(ESFORCOS).map(([id, x]) => (
                    <option key={id} value={id}>
                      Esforço {x.nome.toLowerCase()}
                    </option>
                  ))}
                </select>
                <label className="flex items-center gap-1.5">
                  <span className="text-suave">até</span>
                  <input
                    type="date"
                    value={e.ate}
                    onChange={(ev) => ev.target.value && alterar(e.id, { ate: ev.target.value })}
                    className={campo}
                  />
                </label>
                {ROTULO_SITUACAO[s] && <span className={`text-xs ${COR_SITUACAO[s]}`}>{ROTULO_SITUACAO[s]}</span>}
                {depoisDoPrazo && !e.feita && <span className="text-xs font-bold text-urgente">Depois do prazo oficial</span>}
              </div>
            </li>
          );
        })}
      </ol>

      <button
        type="button"
        onClick={() => mudar([...etapas, { id: novoId(), nome: "", tipo: "nota", esforco: "media", ate: submissao }])}
        className="justify-self-start text-sm font-semibold text-azul underline"
      >
        + Acrescentar etapa
      </button>

      <p className="text-xs text-suave">
        ⛔ {TIPOS.eliminatoria.dica} ⭐ {TIPOS.nota.dica} O esforço (leve, média, pesada) serve para o{" "}
        <Link href="/cronograma" className="font-semibold text-azul hover:underline">
          cronograma
        </Link>{" "}
        apontar semanas em que várias propostas disputam a equipe.
      </p>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={salvar}
          disabled={salvando || !mudou || etapas.some((e) => !e.nome.trim())}
          className="rounded-botao bg-azul px-5 py-2.5 text-sm font-bold text-white hover:bg-azul-escuro disabled:opacity-50"
        >
          {salvando ? "Salvando…" : "Salvar cronograma"}
        </button>
        {mudou && etapas.some((e) => !e.nome.trim()) && <span className="text-sm text-urgente">Dê um nome a todas as etapas.</span>}
        {aviso && <span className="text-sm text-suave">{aviso}</span>}
      </div>
    </div>
  );
}
