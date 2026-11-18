import type { ReactNode } from "react";
import Link from "next/link";
import { connection } from "next/server";
import BotaoImprimir from "@/components/BotaoImprimir";
import FaixaTitulo from "@/components/FaixaTitulo";
import { lerAcompanhamento, lerOportunidades } from "@/lib/armazenamento";
import { ESTADOS_ATUACAO } from "@/lib/estadosAtuacao";
import { noRadar } from "@/lib/painelDados";
import { FORA_DO_PERFIL, LINHAS, PERFIL_INSTITUTO as P, TEMA_LIVRE_EXEMPLOS } from "@/lib/perfil";

/**
 * Perfil do Instituto: a minuta que explica por que cada edital aparece no radar.
 * Tudo vem de src/lib/perfil.ts, a mesma régua que a coleta usa: mudou lá, muda aqui.
 */
export default async function PaginaPerfil() {
  await connection();
  const [todas, acompanhamento] = await Promise.all([lerOportunidades(), lerAcompanhamento()]);
  const radar = noRadar(todas, acompanhamento);
  const porTema = new Map<string, number>();
  for (const o of radar) porTema.set(o.tema, (porTema.get(o.tema) ?? 0) + 1);
  const analisados = radar.filter((o) => o.fonteResumo).length;
  const temasDaRegua = new Set([...LINHAS.map((l) => l.tema), "Outros"]);
  const temasAntigos = [...porTema].filter(([t]) => !temasDaRegua.has(t));
  const maior = Math.max(1, ...porTema.values());
  const pos = P.ofertas.filter((o) => !o.nome.startsWith("Extens"));
  const extensoes = P.ofertas.filter((o) => o.nome.startsWith("Extens"));

  return (
    <>
      <FaixaTitulo titulo="Perfil do Instituto" />
      <main className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-8 px-4 py-6 md:px-8">
        {/* Abertura da minuta */}
        <section className="grid gap-4 rounded-2xl border border-linha bg-superficie p-6 md:grid-cols-[1fr_auto] md:items-start">
          <div className="grid gap-2">
            <p className="text-xs font-bold uppercase tracking-widest text-magenta">Minuta · atualizada em {P.atualizadoEm}</p>
            <h2 className="text-xl font-bold text-balance md:text-2xl">
              Quem é o Instituto Ânima e por que estes editais estão no radar
            </h2>
            <p className="max-w-3xl text-pretty text-suave">
              Esta página resume o repertório do Instituto (governança, missão, cursos e competências) e mostra a régua
              que o radar usa para decidir o que aparece, com que nota e o que fica de fora. É a mesma régua da coleta
              diária: quando o perfil muda, a página e a triagem mudam juntas.
            </p>
          </div>
          <div className="print:hidden">
            <BotaoImprimir />
          </div>
        </section>

        {/* Números */}
        <section aria-label="Resumo em números" className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Numero valor="18 anos" rotulo="de programas educacionais" />
          <Numero valor={String(P.ofertas.length)} rotulo={`ofertas de formação (${pos.length} pós, ${extensoes.length} extensões)`} />
          <Numero valor={String(ESTADOS_ATUACAO.length)} rotulo={`estados em 2027: ${ESTADOS_ATUACAO.map((e) => e.uf).join(", ")}`} />
          <Numero valor={String(radar.length)} rotulo={`editais no radar hoje, ${analisados} lidos na fonte original`} />
        </section>

        {/* Por que aparece */}
        <Secao titulo="Por que um edital aparece no radar" subtitulo="O caminho de cada edital, da fonte até a tela Editais.">
          <ol className="grid gap-3 md:grid-cols-5">
            <Passo n={1} titulo="Fonte">
              Prosas, Transferegov, BH e portais de financiadores, lidos uma vez por dia.
            </Passo>
            <Passo n={2} titulo="Território">
              Fica se for nacional, sem local definido ou de {ESTADOS_ATUACAO.map((e) => e.uf).join(", ")}.
            </Passo>
            <Passo n={3} titulo="Título fora do perfil?">
              Se o título já diz que é meio ambiente, esporte, cultura, pessoa física etc., sai na hora.
            </Passo>
            <Passo n={4} titulo="Linha de atuação">
              A primeira linha que casar define o tema e a nota (de 9 a 6). Financiador de tema livre entra com 4.
            </Passo>
            <Passo n={5} titulo="Equipe e fonte original">
              A leitura do edital na fonte ajusta a nota. Os descartes da equipe viram regra nova.
            </Passo>
          </ol>
        </Secao>

        {/* Régua */}
        <Secao
          titulo="A régua: linhas de atuação e notas"
          subtitulo="O radar procura estes termos no título, no financiador e no resumo. A primeira linha que casar vale."
        >
          <div className="grid gap-3">
            {LINHAS.map((l) => (
              <Linha
                key={l.tema}
                tema={l.tema}
                nota={l.nota}
                descricao={l.descricao}
                exemplos={l.exemplos}
                qtd={porTema.get(l.tema) ?? 0}
                maior={maior}
              />
            ))}
            <Linha
              tema="Outros (financiador de tema livre)"
              nota={4}
              descricao="Nenhuma linha casou, mas o financiador aceita projetos de qualquer tema: entra com nota baixa para a equipe avaliar."
              exemplos={TEMA_LIVRE_EXEMPLOS}
              qtd={porTema.get("Outros") ?? 0}
              maior={maior}
            />
          </div>
          {temasAntigos.length > 0 && (
            <p className="mt-3 text-sm text-suave">
              Ainda no radar com classificação anterior à régua atual:{" "}
              {temasAntigos.map(([t, n]) => `${t} (${n})`).join(", ")}. Saem ou são reclassificados na próxima coleta, se
              ninguém da equipe mexeu neles.
            </p>
          )}
          <p className="mt-3 rounded-xl bg-azul-claro p-4 text-sm">
            <strong>Contexto não basta.</strong> Palavras como periferia, comunidade, território ou vulnerabilidade
            aparecem no motivo da triagem, mas sozinhas não põem um edital no radar: precisa casar com uma linha de atuação.
          </p>
        </Secao>

        <Secao
          titulo="Fica de fora pelo título"
          subtitulo="Mesmo que cite educação ou venha de um financiador de tema livre. Cada grupo cresce com os descartes da equipe."
        >
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,260px),1fr))] gap-3">
            {FORA_DO_PERFIL.map((f) => (
              <article key={f.motivo} className="grid content-start gap-2 rounded-xl border border-linha p-4">
                <h3 className="font-bold first-letter:uppercase">{f.motivo}</h3>
                <Chips itens={f.exemplos} tom="fora" />
              </article>
            ))}
          </div>
          <p className="mt-3 text-sm text-suave">
            Cultura digital, escolar, de paz e organizacional são temas dos cursos e não caem aqui. Educação ambiental na
            escola também entra; restauração, bacias e obras, não.{" "}
            <Link href="/descartes" className="font-semibold text-azul hover:underline">
              Ver os descartes da equipe
            </Link>
          </p>
        </Secao>

        {/* Quem somos */}
        <Secao titulo="Missão e atuação">
          <div className="grid gap-6 md:grid-cols-2">
            <div className="grid content-start gap-3">
              <p className="border-l-4 border-magenta pl-4 text-pretty">{P.missao}</p>
              <p className="text-sm text-suave text-pretty">{P.quemSomos}</p>
            </div>
            <div className="grid content-start gap-2">
              <h3 className="text-sm font-bold uppercase tracking-wide text-suave">Como atua</h3>
              <ul className="grid gap-2">
                {P.comoAtua.map((c) => (
                  <li key={c} className="flex gap-2 text-sm">
                    <span aria-hidden className="mt-1.5 size-1.5 shrink-0 rounded-full bg-azul" />
                    {c}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="mt-6 grid gap-6 md:grid-cols-2">
            <div className="grid content-start gap-2">
              <h3 className="text-sm font-bold uppercase tracking-wide text-suave">Temas fortes</h3>
              <Chips itens={P.temasFortes} tom="forte" />
            </div>
            <div className="grid content-start gap-2">
              <h3 className="text-sm font-bold uppercase tracking-wide text-suave">Públicos</h3>
              <Chips itens={P.publicos} />
            </div>
          </div>
        </Secao>

        {/* Governança */}
        <Secao titulo="Governança" subtitulo="Quem decide e quem executa. Útil para saber a quem levar cada edital.">
          <div className="grid gap-3">
            <div className="grid gap-3 md:grid-cols-2">
              {P.governanca.conselhos.map((c) => (
                <Caixa key={c.nome} titulo={c.nome}>
                  {c.papel}
                </Caixa>
              ))}
            </div>
            <Caixa titulo="Diretoria Executiva" destaque>
              {P.governanca.diretoriaExecutiva}
            </Caixa>
            <div className="grid gap-3 md:grid-cols-4">
              {P.governanca.diretorias.map((d) => (
                <div key={d.nome} className={`grid content-start gap-2 ${d.gerencias.length ? "md:col-span-4" : ""}`}>
                  <Caixa titulo={`Diretoria de ${d.nome}`}>{d.papel}</Caixa>
                  {d.gerencias.length > 0 && (
                    <div className="grid gap-2 border-l-2 border-linha pl-3 md:grid-cols-4">
                      {d.gerencias.map((g) => (
                        <div key={g.nome} className="rounded-lg bg-chip p-3 text-sm">
                          <p className="font-semibold">Gerência de {g.nome}</p>
                          <p className="text-suave">{g.papel}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </Secao>

        {/* Repertório */}
        <Secao
          titulo="Repertório: o que o Instituto oferece"
          subtitulo="Formação continuada de profissionais da educação básica pública, com a rede, em EaD híbrida e TCC como Projeto de Intervenção."
        >
          <h3 className="mb-3 text-sm font-bold uppercase tracking-wide text-suave">Pós-graduações</h3>
          <Ofertas lista={pos} />
          <h3 className="mb-3 mt-6 text-sm font-bold uppercase tracking-wide text-suave">Extensões</h3>
          <Ofertas lista={extensoes} />
          <div className="mt-6 grid gap-2">
            <h3 className="text-sm font-bold uppercase tracking-wide text-suave">Metodologia comum</h3>
            <Chips itens={P.metodologia} />
          </div>
        </Secao>

        {/* Território e limites */}
        <Secao titulo="Território e limites">
          <div className="grid gap-6 md:grid-cols-3">
            <div className="grid content-start gap-2">
              <h3 className="text-sm font-bold uppercase tracking-wide text-suave">Experiência em</h3>
              <Chips itens={P.experienciaEm} />
            </div>
            <div className="grid content-start gap-2">
              <h3 className="text-sm font-bold uppercase tracking-wide text-suave">Prioridade em 2027</h3>
              <Chips itens={ESTADOS_ATUACAO.map((e) => e.nome)} tom="forte" />
            </div>
            <div className="grid content-start gap-2">
              <h3 className="text-sm font-bold uppercase tracking-wide text-suave">Não fazemos</h3>
              <ul className="grid gap-1 text-sm">
                {[...P.naoFazemos, ...P.vetados.map((v) => `Parceria vetada: ${v}`)].map((n) => (
                  <li key={n}>· {n}</li>
                ))}
              </ul>
            </div>
          </div>
        </Secao>

        <footer className="grid gap-1 text-xs text-suave">
          <p className="font-semibold">Fontes desta minuta</p>
          {P.fontes.map((f) => (
            <p key={f}>· {f}</p>
          ))}
        </footer>
      </main>
    </>
  );
}

function Secao({ titulo, subtitulo, children }: { titulo: string; subtitulo?: string; children: ReactNode }) {
  return (
    <section className="grid grid-cols-[minmax(0,1fr)] gap-4 rounded-2xl border border-linha bg-superficie p-6 break-inside-avoid-page">
      <header className="grid gap-1">
        <h2 className="text-lg font-bold text-azul">{titulo}</h2>
        {subtitulo && <p className="text-sm text-suave text-pretty">{subtitulo}</p>}
      </header>
      <div>{children}</div>
    </section>
  );
}

function Numero({ valor, rotulo }: { valor: string; rotulo: string }) {
  return (
    <div className="grid gap-1 rounded-2xl border border-linha bg-superficie p-4">
      <span className="text-2xl font-extrabold tabular-nums text-azul">{valor}</span>
      <span className="text-xs text-suave text-pretty">{rotulo}</span>
    </div>
  );
}

function Passo({ n, titulo, children }: { n: number; titulo: string; children: ReactNode }) {
  return (
    <li className="grid content-start gap-1 rounded-xl bg-fundo p-4">
      <span className="grid size-7 place-items-center rounded-full bg-azul text-sm font-bold text-white">{n}</span>
      <span className="font-bold">{titulo}</span>
      <span className="text-sm text-suave text-pretty">{children}</span>
    </li>
  );
}

function Linha(p: { tema: string; nota: number; descricao: string; exemplos: readonly string[]; qtd: number; maior: number }) {
  return (
    <article className="grid grid-cols-[minmax(0,1fr)] gap-3 rounded-xl border border-linha p-4 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_9rem] md:items-start">
      <div className="flex items-start gap-3">
        <span
          title="Nota de partida"
          className={`grid size-10 shrink-0 place-items-center rounded-lg text-lg font-extrabold tabular-nums ${
            p.nota >= 8 ? "bg-azul text-white" : p.nota >= 6 ? "bg-azul-claro text-azul" : "bg-chip text-suave"
          }`}
        >
          {p.nota}
        </span>
        <div className="grid gap-1">
          <h3 className="font-bold">{p.tema}</h3>
          <p className="text-sm text-suave text-pretty">{p.descricao}</p>
        </div>
      </div>
      <Chips itens={p.exemplos} />
      <div className="grid gap-1">
        <span className="text-xs text-suave">
          <strong className="text-base tabular-nums text-tinta">{p.qtd}</strong> no radar hoje
        </span>
        <span className="h-2 overflow-hidden rounded-full bg-chip">
          <span className="block h-full rounded-full bg-magenta" style={{ width: `${(p.qtd / p.maior) * 100}%` }} />
        </span>
      </div>
    </article>
  );
}

function Chips({ itens, tom }: { itens: readonly string[]; tom?: "forte" | "fora" }) {
  const cor = tom === "forte" ? "bg-azul-claro text-azul" : tom === "fora" ? "bg-magenta-claro text-magenta" : "bg-chip text-tinta";
  return (
    <ul className="flex flex-wrap gap-1.5">
      {itens.map((i) => (
        <li key={i} className={`rounded-full px-2.5 py-1 text-xs font-medium ${cor}`}>
          {i}
        </li>
      ))}
    </ul>
  );
}

function Caixa({ titulo, destaque, children }: { titulo: string; destaque?: boolean; children: ReactNode }) {
  return (
    <div className={`grid gap-1 rounded-xl p-4 ${destaque ? "bg-azul text-white" : "border border-linha"}`}>
      <p className="font-bold">{titulo}</p>
      <p className={`text-sm text-pretty ${destaque ? "text-white/85" : "text-suave"}`}>{children}</p>
    </div>
  );
}

function Ofertas({ lista }: { lista: readonly (typeof P.ofertas)[number][] }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] gap-3">
      {lista.map((o) => (
        <article key={o.nome} className="grid content-start gap-2 rounded-xl border border-linha p-4 break-inside-avoid">
          <h4 className="font-bold leading-snug text-balance">{o.nome}</h4>
          <p className="text-xs text-suave">
            {o.carga} · {o.publico}
          </p>
          <ul className="grid gap-1 text-sm">
            {o.competencias.map((c) => (
              <li key={c} className="flex gap-2">
                <span aria-hidden className="mt-1.5 size-1.5 shrink-0 rounded-full bg-magenta" />
                {c}
              </li>
            ))}
          </ul>
        </article>
      ))}
    </div>
  );
}
