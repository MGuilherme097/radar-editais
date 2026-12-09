"use client";

import { useMemo, useState } from "react";
import CartaoEdital from "@/components/CartaoEdital";
import { ESTADOS_ATUACAO } from "@/lib/estadosAtuacao";
import { chavePrioridade } from "@/lib/matriz";
import {
  DIAS_MINIMOS,
  EM_ANDAMENTO,
  FILTROS_INICIAIS,
  GRUPOS_FONTE,
  filtrar,
  grupoFonte,
  ordenar,
  prazoCurto,
  recemColetado,
  statusDe,
  type Filtros,
} from "@/lib/radar";
import { STATUS, type MapaAcompanhamento, type Oportunidade } from "@/types/oportunidade";

type Props = {
  oportunidades: Oportunidade[];
  acompanhamentoInicial: MapaAcompanhamento;
};

const campo = "rounded-lg border border-linha bg-superficie px-2.5 py-1.5 text-sm text-tinta";
const rotulo = "grid gap-1 text-xs font-semibold text-suave";

export default function PainelEditais({ oportunidades, acompanhamentoInicial }: Props) {
  const [acomp, setAcomp] = useState(acompanhamentoInicial);
  const [f, setF] = useState<Filtros>(FILTROS_INICIAIS);
  const [ordem, setOrdem] = useState<"prazo" | "prioridade">("prazo");
  const [avancada, setAvancada] = useState(false);

  const temas = useMemo(
    () => [...new Set(oportunidades.map((o) => o.tema).filter(Boolean))].sort(),
    [oportunidades],
  );
  /** Quantos editais cada fonte tem hoje no radar (só aparecem no filtro as que têm algum). */
  const porFonte = useMemo(() => {
    const conta = new Map<string, number>();
    for (const o of oportunidades) conta.set(grupoFonte(o), (conta.get(grupoFonte(o)) ?? 0) + 1);
    return GRUPOS_FONTE.filter((g) => conta.has(g)).map((g) => ({ grupo: g, n: conta.get(g)! }));
  }, [oportunidades]);
  const visiveis = useMemo(() => {
    const lista = filtrar(oportunidades, acomp, f).sort(ordenar);
    // Prioridade: matriz da equipe, leitura na fonte e título numa escala só (lib/matriz.ts); empate fica pelo prazo.
    return ordem === "prazo" ? lista : lista.sort((a, b) => chavePrioridade(b, acomp[b.id]) - chavePrioridade(a, acomp[a.id]));
  }, [oportunidades, acomp, f, ordem]);
  const andamento = visiveis.filter((o) => EM_ANDAMENTO.includes(statusDe(acomp, o.id)));
  const resto = visiveis.filter((o) => !EM_ANDAMENTO.includes(statusDe(acomp, o.id)));
  const curtos = resto.filter(prazoCurto);
  // Novos: entraram pela coleta nos últimos 3 dias e ninguém da equipe mexeu ainda.
  const ehNovo = (o: Oportunidade) => statusDe(acomp, o.id) === "Nova" && recemColetado(o);
  const novos = resto.filter((o) => !prazoCurto(o) && ehNovo(o));
  const demais = resto.filter((o) => !prazoCurto(o) && !ehNovo(o));

  const ativos =
    [f.fonte, f.tema, f.estado, f.prazo, f.status].filter(Boolean).length +
    (f.mostrarDescartadas ? 1 : 0) +
    (ordem !== "prazo" ? 1 : 0);
  const limpar = () => {
    setF(FILTROS_INICIAIS);
    setOrdem("prazo");
  };

  const muda = <K extends keyof Filtros>(k: K, v: Filtros[K]) => setF((atual) => ({ ...atual, [k]: v }));
  const grade = (lista: Oportunidade[]) => (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(270px,1fr))] gap-4">
      {lista.map((o) => (
        <div key={o.id} className="surge-ao-rolar grid">
          <CartaoEdital o={o} acomp={acomp[o.id]} onSalvo={setAcomp} />
        </div>
      ))}
    </div>
  );

  return (
    <div className="grid gap-6">
      <section aria-label="Busca" className="grid gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            aria-label="Buscar editais"
            value={f.busca}
            onChange={(e) => muda("busca", e.target.value)}
            placeholder="Buscar por título, financiador, cidade ou fonte"
            className="min-w-0 flex-1 basis-64 rounded-xl border border-linha bg-superficie px-4 py-2.5 text-[15px] text-tinta shadow-sm"
          />
          <button
            type="button"
            onClick={() => setAvancada((v) => !v)}
            aria-expanded={avancada}
            aria-controls="busca-avancada"
            className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm font-semibold transition ${
              avancada || ativos ? "border-azul/50 bg-azul/10 text-azul" : "border-linha bg-superficie text-tinta hover:border-azul/40"
            }`}
          >
            Busca avançada
            {ativos > 0 && (
              <span className="rounded-full bg-azul px-1.5 text-[11px] font-bold text-white">{ativos}</span>
            )}
            <span aria-hidden className={`text-xs transition ${avancada ? "rotate-180" : ""}`}>
              ▾
            </span>
          </button>
          {(ativos > 0 || f.busca) && (
            <button type="button" onClick={limpar} className="px-2 py-2.5 text-sm text-suave underline-offset-2 hover:underline">
              Limpar
            </button>
          )}
        </div>

        {avancada && (
          <div
            id="busca-avancada"
            className="flex flex-wrap items-end gap-3 rounded-folha border border-linha bg-superficie p-4"
          >
            <label className={rotulo}>
              Fonte
              <select value={f.fonte} onChange={(e) => muda("fonte", e.target.value as Filtros["fonte"])} className={campo}>
                <option value="">Todas as fontes</option>
                {porFonte.map(({ grupo, n }) => (
                  <option key={grupo} value={grupo}>
                    {grupo} ({n})
                  </option>
                ))}
              </select>
            </label>
            <label className={rotulo}>
              Tema
              <select value={f.tema} onChange={(e) => muda("tema", e.target.value)} className={campo}>
                <option value="">Todos</option>
                {temas.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
            <label className={rotulo}>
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
            <label className={rotulo}>
              Prazo
              <select value={f.prazo} onChange={(e) => muda("prazo", e.target.value as Filtros["prazo"])} className={campo}>
                <option value="">Qualquer prazo</option>
                <option value="20">Perto dos 20 dias (20 a 29)</option>
                <option value="30">Perto dos 30 dias (30 a 39)</option>
                <option value="continuo">Contínuas ou sem data</option>
              </select>
            </label>
            <label className={rotulo}>
              Status da equipe
              <select value={f.status} onChange={(e) => muda("status", e.target.value as Filtros["status"])} className={campo}>
                <option value="">Todos</option>
                {STATUS.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label className={rotulo}>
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
          </div>
        )}

        <p className="text-sm text-suave" aria-live="polite">
          {visiveis.length} de {oportunidades.length} oportunidades
          {novos.length > 0 && <> · <strong className="text-magenta">{novos.length} novas</strong> nos últimos 3 dias</>}
        </p>
      </section>

      {novos.length > 0 && (
        <section className="grid gap-3 rounded-folha border border-magenta/30 bg-magenta/5 p-4">
          <div>
            <h2 className="text-xs font-bold uppercase tracking-widest text-magenta">Novos no radar ({novos.length})</h2>
            <p className="mt-1 text-sm text-suave">Entraram pela coleta nos últimos 3 dias e ainda não foram avaliados.</p>
          </div>
          {grade(novos)}
        </section>
      )}

      {andamento.length > 0 && (
        <section className="grid gap-3">
          <h2 className="text-xs font-bold uppercase tracking-widest text-magenta">
            Propostas em andamento ({andamento.length})
          </h2>
          {grade(andamento)}
        </section>
      )}

      <section className="grid gap-3">
        {(andamento.length > 0 || curtos.length > 0 || novos.length > 0) && (
          <h2 className="text-xs font-bold uppercase tracking-widest text-magenta">
            Oportunidades do radar ({demais.length})
          </h2>
        )}
        {demais.length ? (
          grade(demais)
        ) : (
          <div className="rounded-folha border border-dashed border-linha bg-superficie p-8 text-center text-suave">
            {novos.length
              ? "As demais oportunidades com esses filtros estão em “Novos no radar”, acima."
              : `Nenhuma oportunidade com ${DIAS_MINIMOS} dias ou mais de prazo com esses filtros.`}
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
