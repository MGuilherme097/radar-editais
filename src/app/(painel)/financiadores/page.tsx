import Link from "next/link";
import { connection } from "next/server";
import FaixaTitulo from "@/components/FaixaTitulo";
import { IconeAlerta, IconeExterno } from "@/components/Icones";
import { lerAcompanhamento, lerOportunidades, lerPares } from "@/lib/armazenamento";
import {
  FINANCIADORES,
  SITUACOES,
  TIPOS,
  diasParaTerminar,
  financiadorDe,
  ordenar,
  paraVisitante,
  renovacaoProxima,
  situacaoDe,
  vigente,
  totalDivulgado,
  type Financiador,
  type Parceria,
  type TipoFinanciador,
} from "@/lib/financiadores";
import { lerModo } from "@/lib/modo";
import { noRadar } from "@/lib/painelDados";
import { dataBr, iniciais } from "@/lib/radar";
import type { Oportunidade } from "@/types/oportunidade";

const reaisCentavos = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/**
 * Financiadores do Instituto: um card por organização, separados por tipo.
 * Tudo vem de src/lib/financiadores.ts (só fontes abertas, sem nomes de pessoas).
 * Fora do modo proprietário (lib/modo.ts): sem os avisos de renovação e sem os dados da
 * lista interna de contratos (vigência, objeto, parcerias que só ela comprova).
 */
export default async function PaginaFinanciadores() {
  await connection();
  const [todas, acompanhamento, pares, modo] = await Promise.all([
    lerOportunidades(),
    lerAcompanhamento(),
    lerPares(),
    lerModo(),
  ]);
  const lista = modo.dev ? FINANCIADORES : FINANCIADORES.map(paraVisitante).filter((f): f is Financiador => f != null);
  const radar = noRadar(todas, acompanhamento, pares);
  const editaisDe = new Map<string, Oportunidade[]>();
  for (const o of radar) {
    const f = financiadorDe(o.financiador);
    if (f) editaisDe.set(f.id, [...(editaisDe.get(f.id) ?? []), o]);
  }

  const atuais = lista.filter((f) => situacaoDe(f) === "atual");
  const retomar = lista.filter((f) => situacaoDe(f) === "anterior" && f.tipo !== "contratante");
  const comValor = lista.flatMap((f) => f.parcerias).filter((p) => p.valor != null).length;
  const totalParcerias = lista.reduce((s, f) => s + f.parcerias.length, 0);
  const total = lista.reduce((s, f) => s + totalDivulgado(f), 0);
  // Mais urgente primeiro. Só o proprietário vê (informação de decisão da equipe de projetos).
  const renovar = modo.dev
    ? lista
        .flatMap((f) => f.parcerias.filter((p) => renovacaoProxima(p)).map((p) => ({ f, p })))
        .sort((a, b) => (diasParaTerminar(a.p) ?? 0) - (diasParaTerminar(b.p) ?? 0))
    : [];
  const tipos = (Object.keys(TIPOS) as TipoFinanciador[]).filter((t) => lista.some((f) => f.tipo === t));

  return (
    <>
      <FaixaTitulo titulo="Financiadores" />
      <main className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-8 px-4 py-6 md:px-8">
        <section className="grid gap-2 rounded-folha border border-linha bg-superficie p-6">
          <p className="text-xs font-bold uppercase tracking-widest text-magenta">Relações institucionais</p>
          <h2 className="text-xl font-bold text-balance md:text-2xl">Quem financia e já financiou o Instituto</h2>
          <p className="text-sm text-suave text-pretty">
            Valores só de fontes abertas (portais de transparência, sites oficiais, relatório publicado), citadas em cada
            card.{" "}
            {modo.dev
              ? "A lista de contratos da equipe confirma a relação e descreve o objeto, mas seus valores não entram. "
              : ""}
            Cada ficha registra a organização, nunca pessoas.
          </p>
        </section>

        <section
          aria-label="Resumo em números"
          className={`grid grid-cols-2 gap-3 ${modo.dev ? "md:grid-cols-4" : "md:grid-cols-3"}`}
        >
          <Numero
            valor={String(lista.length)}
            rotulo={`organizações: ${atuais.length} financiam hoje, ${retomar.length} já financiaram (relação a retomar)`}
          />
          <Numero valor={String(totalParcerias)} rotulo={`parcerias, ${comValor} com valor em fonte aberta`} />
          <Numero
            valor={total ? `R$ ${(total / 1e6).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mi` : "—"}
            rotulo="em valores divulgados (fontes abertas)"
          />
          {modo.dev && <Numero valor={String(renovar.length)} rotulo="parcerias vigentes terminando em até 18 meses" />}
        </section>

        {renovar.map(({ f, p }) => {
          const dias = diasParaTerminar(p) ?? 0;
          const urgente = dias <= 60;
          const quando =
            dias <= 1 ? "amanhã" : dias <= 60 ? `daqui a ${dias} dias` : `em cerca de ${Math.round(dias / 30.4)} meses`;
          return (
            <section
              key={f.id + p.programa}
              className={`flex items-start gap-3 rounded-folha border p-4 text-sm text-tinta ${
                urgente ? "border-urgente bg-urgente-claro" : "border-breve bg-breve-claro"
              }`}
            >
              <IconeAlerta className={`mt-0.5 size-5 shrink-0 ${urgente ? "text-urgente" : "text-breve"}`} />
              <p className="text-pretty">
                <strong>{p.programa}</strong> ({f.nome}) termina em {dataBr(p.termino!)}, {quando}.{" "}
                {urgente
                  ? "Confirmar agora se há prorrogação, aditivo ou renovação em andamento."
                  : "Preparar a renovação com os resultados em mãos, antes do último ano."}
              </p>
            </section>
          );
        })}

        {tipos.map((t) => (
          <section key={t} className="grid gap-4">
            <header className="grid gap-1 border-b border-linha pb-2">
              <h2 className="text-lg font-bold text-azul">{TIPOS[t].nome}</h2>
              <p className="text-sm text-suave">{TIPOS[t].dica}</p>
            </header>
            <div className="grid gap-4 lg:grid-cols-2">
              {lista.filter((f) => f.tipo === t).sort(ordenar).map((f) => (
                <CartaoFinanciador key={f.id} f={f} editais={editaisDe.get(f.id) ?? []} />
              ))}
            </div>
          </section>
        ))}

        <section className="grid gap-1 rounded-folha border border-dashed border-linha p-6">
          <h2 className="text-lg font-bold text-azul">{SITUACOES.prospeccao.nome}</h2>
          <p className="text-sm text-suave text-pretty">
            Nenhum ainda. Próximo passo: incluir os financiadores que a equipe está prospectando, com a mesma ficha e a mesma
            regra de fontes abertas. Quem aparece como &ldquo;Já financiou&rdquo; é o primeiro candidato a retomar a
            conversa: já conhece o trabalho e a prestação de contas do Instituto.
          </p>
        </section>
      </main>
    </>
  );
}

function CartaoFinanciador({ f, editais }: { f: Financiador; editais: Oportunidade[] }) {
  const total = totalDivulgado(f);
  const situacao = situacaoDe(f);
  const recentes = [...f.parcerias].sort((a, b) =>
    (b.termino ?? b.inicio ?? "").localeCompare(a.termino ?? a.inicio ?? ""),
  );
  return (
    <article id={f.id} className="grid scroll-mt-20 content-start gap-4 rounded-folha border border-linha bg-superficie p-6">
      <header className="flex items-start gap-4">
        <span
          aria-hidden
          className="grid size-14 shrink-0 place-items-center rounded-xl bg-azul text-xl font-extrabold text-white"
        >
          {iniciais(f.nome)}
        </span>
        <div className="grid min-w-0 gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-lg font-bold text-tinta">{f.nome}</h3>
            <span
              title={SITUACOES[situacao].dica}
              className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                situacao === "atual"
                  ? "bg-ok-claro text-ok"
                  : situacao === "confirmar"
                    ? "bg-breve-claro text-breve"
                    : "bg-chip text-suave"
              }`}
            >
              {SITUACOES[situacao].nome}
            </span>
          </div>
          <p className="text-sm text-suave text-pretty">{f.organizacoes}</p>
        </div>
      </header>

      {recentes.map((p) => (
        <BlocoParceria key={p.programa} p={p} />
      ))}

      <footer className="grid gap-2 border-t border-linha pt-3 text-sm">
        {f.parcerias.length > 1 && total > 0 && (
          <p>
            <span className="font-semibold text-suave">Total divulgado: </span>
            {reaisCentavos(total)}
          </p>
        )}
        <p className="font-semibold text-suave">Editais deste financiador no radar</p>
        {editais.length ? (
          <ul className="grid gap-1">
            {editais.map((o) => (
              <li key={o.id}>
                <Link href={`/editais/${encodeURIComponent(o.id)}`} className="text-azul hover:underline">
                  {o.titulo}
                </Link>
                {o.prazo && <span className="text-suave"> · até {dataBr(o.prazo)}</span>}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-suave">Nenhum aberto hoje. O radar avisa aqui quando aparecer.</p>
        )}
      </footer>
    </article>
  );
}

function BlocoParceria({ p }: { p: Parceria }) {
  const ano = (d?: string) => d?.slice(0, 4);
  // Sem vigência (versão para visitante): fica só o ano da assinatura, se divulgado.
  const periodo = !p.inicio
    ? ano(p.assinatura) ?? ""
    : !p.termino
      ? ano(p.inicio)
      : ano(p.inicio) === ano(p.termino)
        ? ano(p.inicio)
        : `${ano(p.inicio)} a ${ano(p.termino)}`;
  const emVigor = vigente(p);
  return (
    <section className="grid gap-3 rounded-xl bg-fundo p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h4 className="font-bold text-magenta">{p.programa}</h4>
        <span className="flex items-center gap-2 text-xs font-semibold text-suave">
          {periodo}
          {p.termino && (
            <span className={`rounded-full px-2 py-0.5 ${emVigor ? "bg-ok-claro text-ok" : "bg-chip text-suave"}`}>
              {emVigor ? "vigente" : "encerrada"}
            </span>
          )}
        </span>
      </div>
      <dl className="grid grid-cols-[max-content_minmax(0,1fr)] gap-x-3 gap-y-1.5 text-sm">
        <dt className="font-semibold text-suave">Tema</dt>
        <dd>{p.tema}</dd>
        {p.descricao && (
          <>
            <dt className="font-semibold text-suave">Objeto</dt>
            <dd className="text-pretty">{p.descricao}</dd>
          </>
        )}
        {p.inicio && (
          <>
            <dt className="font-semibold text-suave">Vigência</dt>
            <dd>
              {dataBr(p.inicio)} a {p.termino ? dataBr(p.termino) : <span className="italic text-suave">sem término no contrato</span>}
            </dd>
          </>
        )}
        <dt className="font-semibold text-suave">Valor</dt>
        <dd>
          {p.valor != null ? (
            <>
              {reaisCentavos(p.valor)}
              {p.assinatura && <span className="text-suave"> · assinado em {dataBr(p.assinatura)}</span>}
            </>
          ) : (
            <span className="italic text-suave">Não divulgado em fonte aberta</span>
          )}
        </dd>
        {(p.estados.length > 0 || p.territorio) && (
          <>
            <dt className="font-semibold text-suave">Território</dt>
            <dd>
              {p.estados.length > 0 && <span className="font-semibold">{p.estados.join(", ")}</span>}
              {p.estados.length > 0 && p.territorio && " · "}
              {p.territorio && <span className="text-suave">{p.territorio}</span>}
            </dd>
          </>
        )}
        {p.alcance && (
          <>
            <dt className="font-semibold text-suave">Alcance</dt>
            <dd className="text-pretty">{p.alcance}</dd>
          </>
        )}
      </dl>
      <div className="grid gap-1 text-xs">
        <span className="font-semibold text-suave">Fontes</span>
        <ul className="grid gap-1">
          {p.fontes.map((fo) => (
            <li key={fo.titulo}>
              {fo.url ? (
                <a
                  href={fo.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-start gap-1 text-azul hover:underline"
                >
                  {fo.titulo}
                  <IconeExterno className="mt-0.5 size-3 shrink-0" />
                </a>
              ) : (
                <span className="text-suave">
                  {fo.titulo}
                  {fo.interna && <span className="italic"> · documento interno, não é fonte aberta</span>}
                </span>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Numero({ valor, rotulo }: { valor: string; rotulo: string }) {
  return (
    <div className="grid gap-1 rounded-folha border border-linha bg-superficie p-4">
      <span className="text-2xl font-extrabold tabular-nums text-azul">{valor}</span>
      <span className="text-xs text-suave text-pretty">{rotulo}</span>
    </div>
  );
}
