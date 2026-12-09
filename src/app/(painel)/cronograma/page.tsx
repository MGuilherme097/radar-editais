import Link from "next/link";
import { connection } from "next/server";
import FaixaTitulo from "@/components/FaixaTitulo";
import { lerAcompanhamento, lerOportunidades } from "@/lib/armazenamento";
import {
  CARGA_LIMITE,
  ESFORCOS,
  inicioSemana,
  semanas,
  situacao,
  somarDias,
  TIPOS,
  hojeIso,
  type Etapa,
  type Frente,
} from "@/lib/cronograma";
import { CLASSES, pontuar } from "@/lib/matriz";
import { dataBr, diasAte, reais } from "@/lib/radar";
import type { Status } from "@/types/oportunidade";

/** Fora do cronograma: o que já terminou. */
const ENCERRADOS: Status[] = ["Descartada", "Aprovada", "Não aprovada"];

const curta = (iso: string) => iso.slice(8, 10) + "/" + iso.slice(5, 7);

const COR_ETAPA = {
  feita: "bg-fundo text-suave line-through",
  atrasada: "bg-urgente-claro text-urgente",
  semana: "bg-breve-claro text-breve",
  futura: "bg-chip text-tinta",
} as const;

function Chip({ e, hoje }: { e: Etapa; hoje: Date }) {
  const s = situacao(e, hoje);
  return (
    <li
      title={`${TIPOS[e.tipo].nome} · esforço ${ESFORCOS[e.esforco].nome.toLowerCase()} · até ${dataBr(e.ate)}`}
      className={`rounded-md px-1.5 py-1 text-[11px] leading-snug ${COR_ETAPA[s]} ${e.esforco === "pesada" && !e.feita ? "font-bold" : ""}`}
    >
      {TIPOS[e.tipo].curto} {e.nome} <span className="whitespace-nowrap opacity-75">· {curta(e.ate)}</span>
    </li>
  );
}

/** Todas as propostas em preparação numa linha do tempo semanal: atrasos, semana atual e semanas congestionadas. */
export default async function PaginaCronograma() {
  await connection();
  const [oportunidades, acompanhamento] = await Promise.all([lerOportunidades(), lerAcompanhamento()]);
  const hoje = new Date();
  const h = hojeIso(hoje);

  const frentes = oportunidades
    .filter((o) => {
      const a = acompanhamento[o.id];
      return a?.etapas?.length && !ENCERRADOS.includes(a.status);
    })
    .map((o) => {
      const a = acompanhamento[o.id];
      const r = a.matriz ? pontuar(a.matriz.notas) : null;
      return {
        id: o.id,
        titulo: o.titulo,
        prazo: o.prazo,
        etapas: a.etapas ?? [],
        status: a.status,
        valor: o.valorPorProjeto ?? o.valorTotal,
        matriz: r?.classe ? r : null,
      };
    })
    .sort((a, b) => (a.prazo ?? "9999").localeCompare(b.prazo ?? "9999"));

  const lista: Frente[] = frentes;
  const sem = semanas(lista, hoje);
  const primeira = sem[0]?.inicio ?? inicioSemana(h);
  const semanaDe = (e: Etapa) => (!e.feita && e.ate < primeira ? primeira : inicioSemana(e.ate));

  const pendentes = frentes.flatMap((f) => f.etapas.filter((e) => !e.feita).map((e) => ({ e, f })));
  const atrasadas = pendentes.filter(({ e }) => situacao(e, hoje) === "atrasada");
  const daSemana = pendentes.filter(({ e }) => situacao(e, hoje) === "semana");
  const congestionadas = sem.filter((s) => s.congestionada);
  const maxCarga = Math.max(CARGA_LIMITE, ...sem.map((s) => s.carga));

  return (
    <>
      <FaixaTitulo titulo="Cronograma das propostas" />
      <main className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-5 px-4 py-6 md:px-8">
        {frentes.length === 0 ? (
          <div className="grid gap-2 rounded-folha border border-dashed border-linha bg-superficie p-8 text-center text-suave">
            <p>Nenhuma proposta com cronograma ainda.</p>
            <p className="text-sm">
              Abra um edital em preparação e use &quot;Montar cronograma pelo modelo&quot;, na seção Cronograma da proposta.{" "}
              <Link href="/" className="font-semibold text-azul hover:underline">
                Ir para os editais
              </Link>
            </p>
          </div>
        ) : (
          <>
            {/* Resumo */}
            <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {[
                { n: frentes.length, rotulo: "propostas em preparação", cor: "text-azul" },
                {
                  n: pendentes.filter(({ e }) => e.tipo === "eliminatoria").length,
                  rotulo: "etapas eliminatórias pendentes",
                  cor: "text-tinta",
                },
                { n: atrasadas.length, rotulo: "etapas atrasadas", cor: atrasadas.length ? "text-urgente" : "text-ok" },
                {
                  n: congestionadas.length,
                  rotulo: congestionadas.length === 1 ? "semana congestionada" : "semanas congestionadas",
                  cor: congestionadas.length ? "text-breve" : "text-ok",
                },
              ].map((c) => (
                <div key={c.rotulo} className="grid gap-1 rounded-folha border border-linha bg-superficie p-4">
                  <span className={`text-3xl font-extrabold tabular-nums ${c.cor}`}>{c.n}</span>
                  <span className="text-xs text-suave">{c.rotulo}</span>
                </div>
              ))}
            </section>

            {/* Atenção agora */}
            {(atrasadas.length > 0 || daSemana.length > 0) && (
              <section className="grid min-w-0 gap-3 rounded-folha border border-linha bg-superficie p-5">
                <h2 className="text-lg font-bold text-azul">Para esta semana</h2>
                <ul className="grid gap-2 text-sm">
                  {[...atrasadas, ...daSemana]
                    .sort((a, b) => a.e.ate.localeCompare(b.e.ate))
                    .map(({ e, f }) => {
                      const s = situacao(e, hoje);
                      return (
                        <li key={f.id + e.id} className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                          <span
                            className={`w-24 shrink-0 text-xs font-bold ${s === "atrasada" ? "text-urgente" : "text-breve"}`}
                          >
                            {s === "atrasada" ? `Atrasada (${dataBr(e.ate)})` : `Até ${dataBr(e.ate)}`}
                          </span>
                          <span className="min-w-0 flex-1">
                            {TIPOS[e.tipo].curto} {e.nome}{" "}
                            <span className="text-suave">· esforço {ESFORCOS[e.esforco].nome.toLowerCase()}</span>
                          </span>
                          <Link href={`/editais/${f.id}#cronograma`} className="text-xs font-semibold text-azul hover:underline">
                            {f.titulo.length > 60 ? f.titulo.slice(0, 58) + "…" : f.titulo}
                          </Link>
                        </li>
                      );
                    })}
                </ul>
              </section>
            )}

            {/* Linha do tempo */}
            <section className="grid min-w-0 gap-3 rounded-folha border border-linha bg-superficie p-5">
              <div className="grid gap-1">
                <h2 className="text-lg font-bold text-azul">Semana a semana</h2>
                <p className="text-sm text-suave">
                  Semana congestionada: carga acima de {CARGA_LIMITE} (leve 1, média 2, pesada 3) ou etapas pesadas de
                  duas propostas na mesma semana. Etapas atrasadas contam na semana atual.
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] border-separate border-spacing-1 text-left align-top text-sm">
                  <thead>
                    <tr>
                      <th scope="col" className="w-56 text-xs font-semibold text-suave">
                        Proposta
                      </th>
                      {sem.map((s) => (
                        <th key={s.inicio} scope="col" className="min-w-36 align-bottom">
                          <div className="grid gap-1">
                            <span className="text-xs font-semibold text-tinta">
                              {s.inicio === primeira ? "Esta semana" : `${curta(s.inicio)} a ${curta(somarDias(s.inicio, 6))}`}
                            </span>
                            <div className="h-1.5 rounded-full bg-chip" title={`Carga ${s.carga}`}>
                              <div
                                className={`h-full rounded-full ${s.congestionada ? "bg-breve" : "bg-azul"}`}
                                style={{ width: `${Math.min(100, (s.carga / maxCarga) * 100)}%` }}
                              />
                            </div>
                            <span className={`text-[11px] ${s.congestionada ? "font-bold text-breve" : "text-suave"}`}>
                              {s.congestionada ? `Congestionada · carga ${s.carga}` : `Carga ${s.carga}`}
                            </span>
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {frentes.map((f) => (
                      <tr key={f.id}>
                        <th scope="row" className="rounded-lg bg-fundo p-2 align-top font-normal">
                          <Link href={`/editais/${f.id}#cronograma`} className="text-sm font-bold leading-snug hover:text-azul">
                            {f.titulo.length > 80 ? f.titulo.slice(0, 78) + "…" : f.titulo}
                          </Link>
                          <div className="mt-1 grid gap-0.5 text-[11px] text-suave">
                            <span>
                              {f.prazo ? `Prazo ${dataBr(f.prazo)} (${diasAte(f.prazo)} dias)` : "Sem prazo"} · {f.status}
                            </span>
                            {f.valor != null && <span>Valor de referência: {reais(f.valor)}</span>}
                            <span>
                              {f.matriz ? `Matriz: ${f.matriz.pontos}/100 · ${CLASSES[f.matriz.classe!].nome}` : "Matriz não salva"}
                            </span>
                            <span>
                              {f.etapas.filter((e) => !e.feita && e.tipo === "eliminatoria").length} eliminatórias pendentes
                            </span>
                          </div>
                        </th>
                        {sem.map((s) => {
                          const doCampo = f.etapas.filter((e) => semanaDe(e) === s.inicio);
                          const prazoAqui = f.prazo && inicioSemana(f.prazo) === s.inicio;
                          return (
                            <td
                              key={s.inicio}
                              className={`rounded-lg p-1.5 align-top ${s.congestionada ? "bg-breve-claro/40" : ""}`}
                            >
                              <ul className="grid gap-1">
                                {doCampo.map((e) => (
                                  <Chip key={e.id} e={e} hoje={hoje} />
                                ))}
                                {prazoAqui && (
                                  <li className="rounded-md border border-magenta px-1.5 py-1 text-[11px] font-bold text-magenta">
                                    Prazo oficial · {curta(f.prazo!)}
                                  </li>
                                )}
                              </ul>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-suave">
                ⛔ eliminatória · ⭐ melhora a nota · em negrito, esforço pesado. Vermelho: atrasada; amarelo: vence esta
                semana.
              </p>
            </section>
          </>
        )}
      </main>
    </>
  );
}
