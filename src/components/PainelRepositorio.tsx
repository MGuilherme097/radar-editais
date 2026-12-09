"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  DOCUMENTOS,
  ESTADOS,
  ETAPAS,
  GRUPOS_DOC,
  PUBLICOS,
  REGISTROS,
  MUNICIPIOS_PRIORITARIOS,
  TERRITORIOS,
  aguardando,
  ordemPrioridade,
  prioritario,
  disponivel,
  documento,
  estadoDoc,
  itensDe,
  progresso,
  registro as registroPorId,
  usosDe,
  type Estado,
  type Etapa,
  type GrupoDoc,
  type Registro,
} from "@/lib/repositorio";
import { IconeAlerta } from "@/components/Icones";

const A_MAPEAR = "a-mapear";
const PRIORIDADE = "prioridade";

const COR_ESTADO: Record<Estado, string> = {
  ok: "bg-ok-claro text-ok",
  vence: "bg-breve-claro text-breve",
  ressalva: "bg-breve-claro text-breve",
  parcial: "bg-azul-claro text-azul",
  vencido: "bg-urgente text-white",
  falta: "bg-urgente-claro text-urgente",
  confirmar: "bg-chip text-suave",
};

const COR_ETAPA: Record<Etapa, string> = {
  ativo: "bg-ok-claro text-ok",
  protocolado: "bg-azul-claro text-azul",
  montagem: "bg-breve-claro text-breve",
  "nao-iniciado": "bg-chip text-suave",
  consulta: "bg-magenta-claro text-magenta",
  "a-mapear": "bg-chip text-suave",
};

/** Coluna do organograma: o que destrava (cadastros) → conselhos municipais → conselhos estaduais. */
const coluna = (r: Registro) => (r.tipo === "cadastro" ? 0 : r.municipio ? 1 : 2);
const COLUNAS = [
  { titulo: "Cadastros transversais", dica: "Destravam vários registros e fundos" },
  { titulo: "Conselhos municipais", dica: "Registram a entidade ou o projeto" },
  { titulo: "Conselhos estaduais", dica: "Dependem do registro municipal e dos cadastros" },
];

const dataBr = (iso: string) => iso.split("-").reverse().join("/");

export default function PainelRepositorio({ hojeIso }: { hojeIso: string }) {
  const hoje = useMemo(() => new Date(`${hojeIso}T12:00:00Z`), [hojeIso]);
  const [aba, setAba] = useState<string>(PRIORIDADE);
  const [selecionado, setSelecionado] = useState<string | null>(null);
  const [docMarcado, setDocMarcado] = useState<string | null>(null);

  const doTerritorio = REGISTROS.filter((r) => r.uf === aba);
  const territorio = TERRITORIOS.find((t) => t.uf === aba);
  const reg = selecionado
    ? REGISTROS.find((r) => r.id === selecionado && (aba === PRIORIDADE ? prioritario(r) : r.uf === aba))
    : undefined;
  const marcados = new Set(docMarcado ? usosDe(docMarcado).map((u) => u.registro.id) : []);

  const irPara = (id: string) => {
    const r = registroPorId(id);
    setAba(r.uf);
    setSelecionado(id);
    document.getElementById("detalhe-registro")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="grid gap-8">
      <section className="grid gap-4">
        <nav aria-label="Territórios" className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setAba(PRIORIDADE);
              setSelecionado(null);
            }}
            aria-pressed={aba === PRIORIDADE}
            className={`rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors ${
              aba === PRIORIDADE
                ? "border-magenta bg-magenta text-white"
                : "border-magenta bg-superficie text-magenta hover:bg-magenta-claro"
            }`}
          >
            ★ Prioridade <span className="opacity-70">· {MUNICIPIOS_PRIORITARIOS.length} municípios</span>
          </button>
          {TERRITORIOS.filter((t) => t.mapeado).map((t) => {
            const n = REGISTROS.filter((r) => r.uf === t.uf).length;
            return (
              <button
                key={t.uf}
                type="button"
                onClick={() => {
                  setAba(t.uf);
                  setSelecionado(null);
                }}
                aria-pressed={aba === t.uf}
                className={`rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors ${
                  aba === t.uf
                    ? "border-azul bg-azul text-white"
                    : "border-linha bg-superficie text-tinta hover:border-azul hover:text-azul"
                }`}
              >
                {t.nome} <span className="opacity-70">· {n}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setAba(A_MAPEAR)}
            aria-pressed={aba === A_MAPEAR}
            className={`rounded-full border border-dashed px-4 py-1.5 text-sm font-semibold transition-colors ${
              aba === A_MAPEAR ? "border-azul bg-azul text-white" : "border-linha text-suave hover:border-azul hover:text-azul"
            }`}
          >
            A mapear <span className="opacity-70">· {TERRITORIOS.filter((t) => !t.mapeado).length}</span>
          </button>
        </nav>

        {docMarcado && (
          <p className="flex flex-wrap items-center gap-2 rounded-xl bg-magenta-claro px-4 py-2 text-sm text-tinta">
            Destacando quem exige <strong>{documento(docMarcado).nome}</strong>.
            <button type="button" onClick={() => setDocMarcado(null)} className="font-semibold text-magenta hover:underline">
              Limpar
            </button>
          </p>
        )}

        {aba === PRIORIDADE ? (
          <Prioridade hoje={hoje} selecionado={selecionado} marcados={marcados} aoEscolher={setSelecionado} />
        ) : aba === A_MAPEAR ? (
          <AMapear />
        ) : (
          <>
            {territorio?.bloqueio && (
              <p className="flex items-start gap-3 rounded-folha border border-urgente bg-urgente-claro p-4 text-sm text-tinta">
                <IconeAlerta className="mt-0.5 size-5 shrink-0 text-urgente" />
                <span className="text-pretty">
                  <strong>Bloqueio do território.</strong> {territorio.bloqueio}
                </span>
              </p>
            )}
            {/* Organograma só quando há ligação dentro do próprio estado (SC depende do CMDCA/SP, que fica em outra aba). */}
            {doTerritorio.some((r) => r.dependeDe.some((d) => doTerritorio.some((x) => x.id === d.id))) ? (
              <Organograma
                key={aba}
                registros={doTerritorio}
                hoje={hoje}
                selecionado={selecionado}
                marcados={marcados}
                aoEscolher={setSelecionado}
              />
            ) : (
              <PorMunicipio
                registros={doTerritorio}
                hoje={hoje}
                selecionado={selecionado}
                marcados={marcados}
                aoEscolher={setSelecionado}
              />
            )}
          </>
        )}
      </section>

      <div id="detalhe-registro" className="scroll-mt-20">
        {reg ? (
          <Detalhe r={reg} hoje={hoje} aoMarcarDoc={setDocMarcado} aoIr={irPara} />
        ) : (
          aba !== A_MAPEAR && (
            <p className="rounded-folha border border-dashed border-linha p-6 text-sm text-suave">
              Clique num card para ver a checklist completa, o canal de protocolo e o fundo que o registro destrava.
            </p>
          )
        )}
      </div>

      <Documentos hoje={hoje} marcado={docMarcado} aoMarcar={setDocMarcado} aoIr={irPara} />
    </div>
  );
}

// ---------------------------------------------------------------- cards

type PropsCards = {
  registros: Registro[];
  hoje: Date;
  selecionado: string | null;
  marcados: Set<string>;
  aoEscolher: (id: string) => void;
};

function Cartao({
  r,
  hoje,
  ativo,
  marcado,
  apagado,
  aoEscolher,
  refCard,
}: {
  r: Registro;
  hoje: Date;
  ativo: boolean;
  marcado: boolean;
  apagado: boolean;
  aoEscolher: (id: string) => void;
  refCard?: (el: HTMLButtonElement | null) => void;
}) {
  const p = progresso(r, hoje);
  const pct = p.total ? Math.round((p.temos / p.total) * 100) : 0;
  const espera = aguardando(r);
  return (
    <button
      ref={refCard}
      type="button"
      onClick={() => aoEscolher(r.id)}
      aria-pressed={ativo}
      className={`relative z-10 grid w-full content-start gap-2 rounded-folha border bg-superficie p-4 text-left transition ${
        ativo ? "border-azul ring-2 ring-azul" : marcado ? "border-magenta ring-2 ring-magenta" : "border-linha hover:border-azul"
      } ${apagado ? "opacity-40" : ""}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-bold text-tinta">
          {prioritario(r) && (
            <span title="Município prioritário" className="mr-1 text-magenta">
              ★
            </span>
          )}
          {r.sigla}
        </span>
        <span title={ETAPAS[r.etapa].dica} className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${COR_ETAPA[r.etapa]}`}>
          {ETAPAS[r.etapa].nome}
        </span>
      </div>
      <span className="text-xs text-suave">
        {PUBLICOS[r.publico]}
        {r.fundo && <> · destrava {r.fundo.nome}</>}
      </span>
      {r.etapa === "ativo" ? (
        <span className="text-xs font-semibold text-ok">
          {r.ativoAte ? `Válido até ${dataBr(r.ativoAte)}` : "Registro vigente"}
        </span>
      ) : p.total > 0 ? (
        <div className="grid gap-1">
          <div className="h-2 overflow-hidden rounded-full bg-chip" aria-hidden>
            <div className={`h-full rounded-full ${pct === 100 ? "bg-ok" : "bg-azul"}`} style={{ width: `${pct}%` }} />
          </div>
          <span className="text-xs font-semibold text-tinta tabular-nums">
            Temos {p.temos} de {p.total} documentos
          </span>
        </div>
      ) : (
        <span className="text-xs font-semibold text-tinta">Sem documentos próprios para o registro</span>
      )}
      {espera.length > 0 && (
        <span className="text-xs font-semibold text-magenta">Aguarda {espera.map((x) => x.sigla).join(" e ")}</span>
      )}
      {r.etapa !== "ativo" && p.pendentes.length > 0 && (
        <ul className="grid gap-0.5 text-xs text-suave">
          {p.pendentes.slice(0, 2).map((i) => (
            <li key={i.nome} className="truncate">
              <span className={`mr-1 inline-block size-2 rounded-full ${COR_ESTADO[i.estado].split(" ")[0]}`} aria-hidden />
              {i.nome}
            </li>
          ))}
          {p.pendentes.length > 2 && <li>+ {p.pendentes.length - 2} pendentes</li>}
        </ul>
      )}
    </button>
  );
}

type Linha = { d: string; tracejada: boolean; de: string; para: string };

function Organograma({ registros, hoje, selecionado, marcados, aoEscolher }: PropsCards) {
  const caixa = useRef<HTMLDivElement>(null);
  const cards = useRef(new Map<string, HTMLButtonElement>());
  const [linhas, setLinhas] = useState<Linha[]>([]);
  const [largura, setLargura] = useState({ w: 0, h: 0 });

  // Mede as posições dos cards sempre que o tamanho muda (o observador dispara também na primeira vez).
  useEffect(() => {
    const el = caixa.current;
    if (!el) return;
    const medir = () => {
      const base = el.getBoundingClientRect();
      const novas: Linha[] = [];
      for (const r of registros) {
        for (const dep of r.dependeDe) {
          const de = cards.current.get(dep.id);
          const para = cards.current.get(r.id);
          if (!de || !para) continue;
          const a = de.getBoundingClientRect();
          const b = para.getBoundingClientRect();
          // Só desenha da esquerda para a direita (no celular os cards ficam empilhados e as linhas somem).
          if (b.left - a.right < 8) continue;
          const x1 = a.right - base.left;
          const y1 = a.top + a.height / 2 - base.top;
          const x2 = b.left - base.left;
          const y2 = b.top + b.height / 2 - base.top;
          const m = (x1 + x2) / 2;
          novas.push({
            d: `M${x1},${y1} C${m},${y1} ${m},${y2} ${x2 - 6},${y2}`,
            tracejada: dep.fase === "captacao",
            de: dep.id,
            para: r.id,
          });
        }
      }
      setLinhas(novas);
      setLargura({ w: base.width, h: base.height });
    };
    const obs = new ResizeObserver(medir);
    obs.observe(el);
    return () => obs.disconnect();
  }, [registros]);

  const porColuna = COLUNAS.map((_, i) => registros.filter((r) => coluna(r) === i));
  const ligados = new Set(
    selecionado
      ? [
          selecionado,
          ...(registros.find((r) => r.id === selecionado)?.dependeDe.map((d) => d.id) ?? []),
          ...registros.filter((r) => r.dependeDe.some((d) => d.id === selecionado)).map((r) => r.id),
        ]
      : [],
  );

  return (
    <div className="grid gap-3">
      <div className="hidden gap-6 md:grid md:grid-cols-3">
        {COLUNAS.map((c) => (
          <div key={c.titulo} className="grid gap-0.5">
            <span className="text-xs font-bold uppercase tracking-widest text-magenta">{c.titulo}</span>
            <span className="text-xs text-suave">{c.dica}</span>
          </div>
        ))}
      </div>
      <div ref={caixa} className="relative grid gap-4 md:grid-cols-3 md:gap-x-16 md:gap-y-4">
        <svg
          aria-hidden
          className="pointer-events-none absolute inset-0 z-0 max-md:hidden"
          width={largura.w}
          height={largura.h}
        >
          <defs>
            <marker id="seta" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="7" markerHeight="7" orient="auto">
              <path d="M0,0 L10,5 L0,10 z" className="fill-suave" />
            </marker>
            <marker id="seta-forte" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="7" markerHeight="7" orient="auto">
              <path d="M0,0 L10,5 L0,10 z" className="fill-azul" />
            </marker>
          </defs>
          {linhas.map((l, i) => {
            const forte = selecionado != null && (l.de === selecionado || l.para === selecionado);
            return (
              <path
                key={i}
                d={l.d}
                fill="none"
                strokeWidth={forte ? 2.5 : 1.5}
                strokeDasharray={l.tracejada ? "5 4" : undefined}
                markerEnd={`url(#${forte ? "seta-forte" : "seta"})`}
                className={forte ? "stroke-azul" : "stroke-suave/50"}
              />
            );
          })}
        </svg>
        {porColuna.map((lista, i) => (
          <div key={i} className="grid content-center gap-4">
            <span className="text-xs font-bold uppercase tracking-widest text-magenta md:hidden">{COLUNAS[i].titulo}</span>
            {lista.map((r) => (
              <Cartao
                key={r.id}
                r={r}
                hoje={hoje}
                ativo={selecionado === r.id}
                marcado={marcados.has(r.id)}
                apagado={(marcados.size > 0 && !marcados.has(r.id)) || (ligados.size > 0 && !ligados.has(r.id) && marcados.size === 0)}
                aoEscolher={aoEscolher}
                refCard={(el) => {
                  if (el) cards.current.set(r.id, el);
                  else cards.current.delete(r.id);
                }}
              />
            ))}
          </div>
        ))}
      </div>
      <p className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-suave max-md:hidden">
        <span>
          <svg width="28" height="8" aria-hidden className="mr-1 inline">
            <path d="M0,4 H28" className="stroke-suave" strokeWidth="1.5" />
          </svg>
          exigido para o registro
        </span>
        <span>
          <svg width="28" height="8" aria-hidden className="mr-1 inline">
            <path d="M0,4 H28" className="stroke-suave" strokeWidth="1.5" strokeDasharray="5 4" />
          </svg>
          exigido só para captar ou celebrar no fundo
        </span>
      </p>
    </div>
  );
}

function PorMunicipio({ registros, hoje, selecionado, marcados, aoEscolher }: PropsCards) {
  const uf = registros[0]?.uf ?? "";
  // Prioritários primeiro (na ordem da lista da equipe); o sort é estável, então o resto mantém a ordem do código.
  const municipios = [...new Set(registros.map((r) => r.municipio ?? "Estado"))].sort(
    (a, b) => ordemPrioridade(a === "Estado" ? undefined : a, uf) - ordemPrioridade(b === "Estado" ? undefined : b, uf),
  );
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {municipios.map((m) => (
        <section key={m} className="grid content-start gap-3 rounded-folha bg-fundo p-3">
          <h3 className="flex items-center justify-between gap-2 px-1 text-sm font-bold text-azul">
            {m}
            {ordemPrioridade(m === "Estado" ? undefined : m, uf) < 100 && (
              <span className="rounded-full bg-magenta-claro px-2 py-0.5 text-[11px] text-magenta">★ Prioridade</span>
            )}
          </h3>
          {registros
            .filter((r) => (r.municipio ?? "Estado") === m)
            .map((r) => (
              <Cartao
                key={r.id}
                r={r}
                hoje={hoje}
                ativo={selecionado === r.id}
                marcado={marcados.has(r.id)}
                apagado={marcados.size > 0 && !marcados.has(r.id)}
                aoEscolher={aoEscolher}
              />
            ))}
        </section>
      ))}
    </div>
  );
}

/** Os municípios que a equipe pediu para priorizar, na ordem da lista, com os que ainda não foram pesquisados. */
function Prioridade({ hoje, selecionado, marcados, aoEscolher }: Omit<PropsCards, "registros">) {
  const regs = REGISTROS.filter(prioritario);
  const mapeados = MUNICIPIOS_PRIORITARIOS.filter((m) => regs.some((r) => r.municipio === m.municipio && r.uf === m.uf));
  const andando = regs.filter((r) => r.etapa === "ativo" || r.etapa === "protocolado").length;
  return (
    <div className="grid gap-4">
      <p className="text-sm text-suave text-pretty">
        Registro em conselho priorizado nestes {MUNICIPIOS_PRIORITARIOS.length} municípios.{" "}
        <strong className="text-tinta">
          {mapeados.length} mapeados, {MUNICIPIOS_PRIORITARIOS.length - mapeados.length} a mapear
        </strong>{" "}
        · {regs.length} registros, {andando} ativos ou protocolados.
      </p>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {MUNICIPIOS_PRIORITARIOS.map((m) => {
          const daqui = regs.filter((r) => r.municipio === m.municipio && r.uf === m.uf);
          const bloqueio = TERRITORIOS.find((t) => t.uf === m.uf)?.bloqueio;
          return (
            <section
              key={`${m.municipio}/${m.uf}`}
              className={`grid content-start gap-3 rounded-folha p-3 ${daqui.length ? "bg-fundo" : "border border-dashed border-linha"}`}
            >
              <h3 className="flex items-center justify-between gap-2 px-1 text-sm font-bold text-azul">
                <span>
                  {m.municipio} <span className="font-normal text-suave">/{m.uf}</span>
                </span>
                {!daqui.length && (
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${COR_ETAPA["a-mapear"]}`}>A mapear</span>
                )}
              </h3>
              {daqui.length > 0 && bloqueio && (
                <p className="px-1 text-xs text-urgente text-pretty" title={bloqueio}>
                  Antes do protocolo: definir a presença local no estado.
                </p>
              )}
              {daqui.map((r) => (
                <Cartao
                  key={r.id}
                  r={r}
                  hoje={hoje}
                  ativo={selecionado === r.id}
                  marcado={marcados.has(r.id)}
                  apagado={marcados.size > 0 && !marcados.has(r.id)}
                  aoEscolher={aoEscolher}
                />
              ))}
              {!daqui.length && (
                <p className="px-1 text-xs text-suave text-pretty">
                  Conselhos da criança e do adolescente e da pessoa idosa ainda não pesquisados.
                </p>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}

function AMapear() {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {TERRITORIOS.filter((t) => !t.mapeado).map((t) => (
        <article key={t.uf} className="grid content-start gap-2 rounded-folha border border-dashed border-linha p-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-lg font-bold text-tinta">{t.nome}</h3>
            <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${COR_ETAPA["a-mapear"]}`}>A mapear</span>
          </div>
          <p className="text-sm text-suave">{t.recorte}</p>
          <p className="text-xs text-suave text-pretty">
            Próximo passo: pedir ao agente <strong>prospector-fundos</strong> os conselhos e fundos da criança e do adolescente
            e da pessoa idosa, e ao <strong>mapeador-documental</strong> a checklist de registro.
          </p>
        </article>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------- detalhe

function Chip({ estado }: { estado: Estado }) {
  return (
    <span title={ESTADOS[estado].dica} className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${COR_ESTADO[estado]}`}>
      {ESTADOS[estado].nome}
    </span>
  );
}

function Detalhe({
  r,
  hoje,
  aoMarcarDoc,
  aoIr,
}: {
  r: Registro;
  hoje: Date;
  aoMarcarDoc: (id: string) => void;
  aoIr: (id: string) => void;
}) {
  const itens = itensDe(r, hoje);
  const p = progresso(r, hoje);
  const dependentes = REGISTROS.filter((x) => x.dependeDe.some((d) => d.id === r.id));
  return (
    <article className="grid gap-5 rounded-folha border border-linha bg-superficie p-6">
      <header className="grid gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-xl font-bold text-tinta">{r.sigla}</h2>
          <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${COR_ETAPA[r.etapa]}`}>{ETAPAS[r.etapa].nome}</span>
          <span className="rounded-full bg-chip px-2 py-0.5 text-xs font-bold text-suave">{PUBLICOS[r.publico]}</span>
          <span
            title="V = verificado no texto oficial · NC = não confirmado · I = inferido"
            className="rounded-full border border-linha px-2 py-0.5 text-xs font-bold text-suave"
          >
            {r.confianca === "V" ? "Verificado" : r.confianca === "NC" ? "Não confirmado" : "Inferido"}
          </span>
        </div>
        <p className="text-sm text-suave">
          {r.nome}
          {r.municipio ? ` · ${r.municipio}/${r.uf}` : ` · ${r.uf}`}
        </p>
        <p className="text-sm text-pretty">{r.papel}</p>
      </header>

      {r.alerta && (
        <p className="flex items-start gap-2 rounded-xl bg-breve-claro p-3 text-sm text-tinta">
          <IconeAlerta className="mt-0.5 size-4 shrink-0 text-breve" />
          <span className="text-pretty">{r.alerta}</span>
        </p>
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section className="grid content-start gap-2">
          <h3 className="font-bold text-azul">
            {r.etapa === "ativo" ? "Checklist da renovação" : "Checklist de registro"}{" "}
            <span className="font-normal text-suave">
              ·{" "}
              {r.etapa === "ativo"
                ? `registro vigente${r.ativoAte ? ` até ${dataBr(r.ativoAte)}` : ""}`
                : p.total
                  ? `temos ${p.temos} de ${p.total}`
                  : "sem documento próprio: depende dos registros ao lado"}
            </span>
          </h3>
          <ul className="grid gap-1.5">
            {itens.map((i) => (
              <li key={i.nome} className="grid gap-0.5 rounded-xl bg-fundo px-3 py-2">
                <div className="flex items-start justify-between gap-3">
                  {i.docId ? (
                    <button
                      type="button"
                      onClick={() => aoMarcarDoc(i.docId!)}
                      title="Destacar todos os registros que exigem este documento"
                      className="text-left text-sm font-semibold text-tinta hover:text-magenta hover:underline"
                    >
                      {i.nome}
                      <span className="ml-1 text-xs font-normal text-suave">· comum ({usosDe(i.docId).length} registros)</span>
                    </button>
                  ) : (
                    <span className="text-sm font-semibold text-tinta">
                      {i.nome}
                      <span className="ml-1 text-xs font-normal text-suave">· do conselho</span>
                    </span>
                  )}
                  <Chip estado={i.estado} />
                </div>
                {i.condicional && <span className="text-xs italic text-suave">Condicional: {i.condicional}</span>}
                {i.nota && <span className="text-xs text-suave text-pretty">{i.nota}</span>}
              </li>
            ))}
          </ul>
        </section>

        <section className="grid content-start gap-4 text-sm">
          <dl className="grid grid-cols-[max-content_minmax(0,1fr)] gap-x-3 gap-y-1.5">
            {r.canal && (
              <>
                <dt className="font-semibold text-suave">Protocolo</dt>
                <dd className="text-pretty">{r.canal}</dd>
              </>
            )}
            {r.validade && (
              <>
                <dt className="font-semibold text-suave">Validade</dt>
                <dd className="text-pretty">{r.validade}</dd>
              </>
            )}
          </dl>

          {r.dependeDe.length > 0 && (
            <div className="grid gap-1">
              <h3 className="font-bold text-azul">Depende de</h3>
              <ul className="grid gap-1">
                {r.dependeDe.map((d) => (
                  <li key={d.id}>
                    <button type="button" onClick={() => aoIr(d.id)} className="font-semibold text-azul hover:underline">
                      {registroPorId(d.id).sigla}
                    </button>{" "}
                    <span className="text-suave">
                      · {d.motivo}
                      {d.fase === "captacao" && " (só para captar ou celebrar)"}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {dependentes.length > 0 && (
            <div className="grid gap-1">
              <h3 className="font-bold text-azul">Destrava</h3>
              <ul className="flex flex-wrap gap-2">
                {dependentes.map((x) => (
                  <li key={x.id}>
                    <button
                      type="button"
                      onClick={() => aoIr(x.id)}
                      className="rounded-full bg-azul-claro px-3 py-1 text-xs font-bold text-azul hover:bg-azul hover:text-white"
                    >
                      {x.sigla}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {r.fundo && (
            <div className="grid gap-1.5 rounded-xl bg-fundo p-4">
              <h3 className="font-bold text-magenta">Fundo: {r.fundo.nome}</h3>
              <p className="text-pretty">{r.fundo.comoChega}</p>
              <p className="text-suave text-pretty">{r.fundo.janela}</p>
              {r.fundo.exige && r.fundo.exige.length > 0 && (
                <div className="grid gap-1 pt-1">
                  <span className="text-xs font-semibold text-suave">Exige também, para captar ou celebrar</span>
                  <ul className="grid gap-1">
                    {r.fundo.exige.map((id) => {
                      const d = documento(id);
                      return (
                        <li key={id} className="flex items-start justify-between gap-2 text-xs">
                          <span>{d.nome}</span>
                          <Chip estado={estadoDoc(d, hoje)} />
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </article>
  );
}

// ---------------------------------------------------------------- documentos

function Documentos({
  hoje,
  marcado,
  aoMarcar,
  aoIr,
}: {
  hoje: Date;
  marcado: string | null;
  aoMarcar: (id: string | null) => void;
  aoIr: (id: string) => void;
}) {
  const grupos = Object.keys(GRUPOS_DOC) as GrupoDoc[];
  return (
    <section className="grid gap-4">
      <header className="grid gap-1 border-b border-linha pb-2">
        <h2 className="text-lg font-bold text-azul">Documentos do Instituto</h2>
        <p className="text-sm text-suave text-pretty">
          Cada documento aparece uma vez, com a quantidade de registros que o exigem. Clique para destacar esses registros
          no organograma. O app só sinaliza se temos o documento; os arquivos continuam nas pastas da equipe.
        </p>
      </header>
      <div className="grid gap-6 lg:grid-cols-2">
        {grupos.map((g) => (
          <div key={g} className="grid content-start gap-2">
            <h3 className="text-xs font-bold uppercase tracking-widest text-magenta">{GRUPOS_DOC[g]}</h3>
            <ul className="grid gap-1.5">
              {DOCUMENTOS.filter((d) => d.grupo === g).map((d) => {
                const e = estadoDoc(d, hoje);
                const usos = usosDe(d.id);
                const aberto = marcado === d.id;
                return (
                  <li
                    key={d.id}
                    className={`grid gap-1 rounded-xl border px-3 py-2 ${aberto ? "border-magenta bg-magenta-claro" : "border-linha bg-superficie"}`}
                  >
                    <button
                      type="button"
                      onClick={() => aoMarcar(aberto ? null : d.id)}
                      aria-expanded={aberto}
                      className="flex items-start justify-between gap-3 text-left"
                    >
                      <span className="grid gap-0.5">
                        <span className="text-sm font-semibold text-tinta">{d.nome}</span>
                        <span className="text-xs text-suave">
                          {usos.length ? `Exigido por ${usos.length} registro${usos.length > 1 ? "s" : ""}` : "Nenhum registro mapeado exige"}
                          {d.validoAte && ` · ${disponivel(e) || e === "vencido" ? "válido até" : "data"} ${dataBr(d.validoAte)}`}
                        </span>
                      </span>
                      <Chip estado={e} />
                    </button>
                    {aberto && (
                      <div className="grid gap-2 pt-1 text-xs">
                        <span className="text-suave">
                          {d.emissor} · {d.regra}
                        </span>
                        {d.nota && <span className="text-pretty text-tinta">{d.nota}</span>}
                        {usos.length > 0 && (
                          <ul className="flex flex-wrap gap-1.5">
                            {usos.map((u) => (
                              <li key={u.registro.id}>
                                <button
                                  type="button"
                                  onClick={() => aoIr(u.registro.id)}
                                  title={u.fase === "captacao" ? "Exigido só para captar ou celebrar" : "Exigido para o registro"}
                                  className={`rounded-full px-2 py-0.5 font-bold ${
                                    u.fase === "captacao"
                                      ? "border border-dashed border-azul text-azul"
                                      : "bg-azul-claro text-azul hover:bg-azul hover:text-white"
                                  }`}
                                >
                                  {u.registro.sigla}
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
