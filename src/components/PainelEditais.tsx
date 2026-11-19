"use client";

import { useMemo, useState } from "react";
import CartaoEdital from "@/components/CartaoEdital";
import { ESTADOS_ATUACAO } from "@/lib/estadosAtuacao";
import { chavePrioridade } from "@/lib/matriz";
import {
  DIAS_MINIMOS,
  EM_ANDAMENTO,
  FILTROS_INICIAIS,
  filtrar,
  ordenar,
  prazoCurto,
  statusDe,
  type Filtros,
} from "@/lib/radar";
import { STATUS, type MapaAcompanhamento, type Oportunidade } from "@/types/oportunidade";

type Props = {
  oportunidades: Oportunidade[];
  acompanhamentoInicial: MapaAcompanhamento;
};

const campo = "rounded-lg border border-linha bg-superficie px-2.5 py-1.5 text-sm text-tinta";

export default function PainelEditais({ oportunidades, acompanhamentoInicial }: Props) {
  const [acomp, setAcomp] = useState(acompanhamentoInicial);
  const [f, setF] = useState<Filtros>(FILTROS_INICIAIS);
  const [ordem, setOrdem] = useState<"prazo" | "prioridade">("prazo");

  const temas = useMemo(
    () => [...new Set(oportunidades.map((o) => o.tema).filter(Boolean))].sort(),
    [oportunidades],
  );
  const visiveis = useMemo(() => {
    const lista = filtrar(oportunidades, acomp, f).sort(ordenar);
    // Prioridade: matriz da equipe, leitura na fonte e título numa escala só (lib/matriz.ts); empate fica pelo prazo.
    return ordem === "prazo" ? lista : lista.sort((a, b) => chavePrioridade(b, acomp[b.id]) - chavePrioridade(a, acomp[a.id]));
  }, [oportunidades, acomp, f, ordem]);
  const andamento = visiveis.filter((o) => EM_ANDAMENTO.includes(statusDe(acomp, o.id)));
  const resto = visiveis.filter((o) => !EM_ANDAMENTO.includes(statusDe(acomp, o.id)));
  const demais = resto.filter((o) => !prazoCurto(o));
  const curtos = resto.filter(prazoCurto);

  const muda = <K extends keyof Filtros>(k: K, v: Filtros[K]) => setF((atual) => ({ ...atual, [k]: v }));
  const grade = (lista: Oportunidade[]) => (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(270px,1fr))] gap-4">
      {lista.map((o) => (
        <CartaoEdital key={o.id} o={o} acomp={acomp[o.id]} onSalvo={setAcomp} />
      ))}
    </div>
  );

  return (
    <div className="grid gap-6">
      <section aria-label="Filtros" className="flex flex-wrap items-end gap-3 rounded-2xl border border-linha bg-superficie p-4">
        <label className="grid flex-1 basis-60 gap-1 text-xs font-semibold text-suave">
          Buscar
          <input
            type="search"
            value={f.busca}
            onChange={(e) => muda("busca", e.target.value)}
            placeholder="Título, financiador ou cidade"
            className={campo}
          />
        </label>
        <label className="grid gap-1 text-xs font-semibold text-suave">
          Tema
          <select value={f.tema} onChange={(e) => muda("tema", e.target.value)} className={campo}>
            <option value="">Todos</option>
            {temas.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-xs font-semibold text-suave">
          Estado
          <select value={f.estado} onChange={(e) => muda("estado", e.target.value)} className={campo}>
            <option value="">Todos os territórios</option>
            {ESTADOS_ATUACAO.map((e) => (
              <option key={e.uf} value={e.uf}>
                {e.nome}
              </option>
            ))}
            <option value="nacional">Nacionais ou sem estado</option>
          </select>
        </label>
        <label className="grid gap-1 text-xs font-semibold text-suave">
          Prazo
          <select value={f.prazo} onChange={(e) => muda("prazo", e.target.value as Filtros["prazo"])} className={campo}>
            <option value="">Qualquer prazo</option>
            <option value="20">Perto dos 20 dias (20 a 29)</option>
            <option value="30">Perto dos 30 dias (30 a 39)</option>
            <option value="continuo">Contínuas ou sem data</option>
          </select>
        </label>
        <label className="grid gap-1 text-xs font-semibold text-suave">
          Status da equipe
          <select value={f.status} onChange={(e) => muda("status", e.target.value as Filtros["status"])} className={campo}>
            <option value="">Todos</option>
            {STATUS.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-xs font-semibold text-suave">
          Ordenar por
          <select value={ordem} onChange={(e) => setOrdem(e.target.value as "prazo" | "prioridade")} className={campo}>
            <option value="prazo">Prazo mais próximo</option>
            <option value="prioridade">Prioridade (aderência)</option>
          </select>
        </label>
        <label className="flex items-center gap-2 pb-2 text-sm text-tinta">
          <input
            type="checkbox"
            checked={f.mostrarDescartadas}
            onChange={(e) => muda("mostrarDescartadas", e.target.checked)}
            className="size-4 accent-azul"
          />
          Mostrar descartadas
        </label>
      </section>

      <p className="text-sm text-suave" aria-live="polite">
        {visiveis.length} de {oportunidades.length} oportunidades
      </p>

      {andamento.length > 0 && (
        <section className="grid gap-3">
          <h2 className="text-xs font-bold uppercase tracking-widest text-magenta">
            Propostas em andamento ({andamento.length})
          </h2>
          {grade(andamento)}
        </section>
      )}

      <section className="grid gap-3">
        {(andamento.length > 0 || curtos.length > 0) && (
          <h2 className="text-xs font-bold uppercase tracking-widest text-magenta">
            Oportunidades do radar ({demais.length})
          </h2>
        )}
        {demais.length ? (
          grade(demais)
        ) : (
          <div className="rounded-2xl border border-dashed border-linha bg-superficie p-8 text-center text-suave">
            Nenhuma oportunidade com {DIAS_MINIMOS} dias ou mais de prazo com esses filtros.
          </div>
        )}
      </section>

      {curtos.length > 0 && (
        <section className="grid gap-3">
          <div>
            <h2 className="text-xs font-bold uppercase tracking-widest text-suave">
              Prazo curto: menos de {DIAS_MINIMOS} dias ({curtos.length})
            </h2>
            <p className="mt-1 text-sm text-suave">Pouco tempo para montar uma proposta. Ficam aqui só para consulta.</p>
          </div>
          {grade(curtos)}
        </section>
      )}
    </div>
  );
}
