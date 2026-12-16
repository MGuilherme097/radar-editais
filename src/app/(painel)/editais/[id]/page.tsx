import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import type { ReactNode } from "react";
import BotaoOnePage from "@/components/BotaoOnePage";
import CopiasEdital from "@/components/CopiasEdital";
import Etiquetas from "@/components/Etiquetas";
import EtapasProposta from "@/components/EtapasProposta";
import FolhasMarca from "@/components/FolhasMarca";
import MatrizAderencia from "@/components/MatrizAderencia";
import SeloAderencia from "@/components/SeloAderencia";
import { IconeAlerta, IconeExterno } from "@/components/Icones";
import { TextoFaltam } from "@/components/SeloPrazo";
import StatusDetalhe from "@/components/StatusDetalhe";
import { lerAcompanhamento, lerOportunidades, lerPares } from "@/lib/armazenamento";
import { marcadosDiferentes, noRadar, outrasFontes } from "@/lib/painelDados";
import { SITUACOES, financiadorDe, paraVisitante, situacaoDe } from "@/lib/financiadores";
import { lerModo } from "@/lib/modo";
import { localizarNavegador } from "@/lib/navegadorPdf";
import { dataBr, lidoNaFonte, proximoPasso, textoValor } from "@/lib/radar";
import { comLugar } from "@/lib/territorio";

const caixa = "rounded-folha border border-linha bg-superficie p-6";

function Secao({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="grid gap-2">
      <h2 className="border-b border-linha pb-1 text-base font-bold text-tinta">{titulo}</h2>
      <div className="text-sm leading-relaxed text-tinta">{children}</div>
    </section>
  );
}

const aConfirmar = <span className="italic text-suave">A confirmar no edital.</span>;

export default async function PaginaEdital({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const [oportunidades, acompanhamento, pares, modo] = await Promise.all([
    lerOportunidades(),
    lerAcompanhamento(),
    lerPares(),
    lerModo(),
  ]);
  const achada = oportunidades.find((x) => x.id === decodeURIComponent(id));
  if (!achada) notFound();
  const o = comLugar(achada); // preenche o Local quando a fonte não traz

  const valor = textoValor(o);
  // Fora do modo proprietário, só relações comprovadas por fonte aberta (lib/financiadores.ts).
  const fichaCompleta = financiadorDe(o.financiador);
  const ficha = fichaCompleta && (modo.dev ? fichaCompleta : paraVisitante(fichaCompleta));
  const semResumo = !o.objetivo && !o.quemPode;
  // Cópias em outras fontes (regra automática ou decisão da equipe) e opções para "É cópia de…".
  const outras = outrasFontes(achada, oportunidades, pares);
  const jaLigados = new Set([o.id, ...outras.map((c) => c.id)]);
  const opcoes = noRadar(oportunidades, acompanhamento, pares)
    .filter((x) => !jaLigados.has(x.id))
    .map((x) => ({ id: x.id, titulo: x.titulo, fonte: x.fonte, prazo: x.prazo }));

  return (
    <>
      {/* Cabeçalho: faixa da marca com o título (uma vez só) e o cartão-resumo sobreposto a ela. */}
      <header className="relative overflow-hidden bg-marca">
        <FolhasMarca />
        <div className="relative mx-auto grid max-w-7xl gap-3 px-4 pb-16 pt-5 md:px-8">
          <Link
            href="/"
            className="w-fit text-xs font-semibold text-white/70 transition-colors hover:text-white"
          >
            ← Central de editais
          </Link>
          <div className="grid gap-1.5">
            {o.financiador && (
              <p className="text-xs font-bold uppercase tracking-widest text-ciano">{o.financiador}</p>
            )}
            <h1 className="max-w-4xl text-2xl font-bold leading-tight text-white text-balance md:text-3xl">
              {o.titulo}
            </h1>
          </div>
        </div>
        <div className="relative h-[3px] bg-folha" />
      </header>

      <main className="mx-auto grid max-w-7xl gap-5 px-4 pb-6 md:px-8">
        <section
          aria-label="Resumo do edital"
          className="relative -mt-11 grid gap-5 rounded-folha border border-linha bg-superficie p-5 shadow-md md:grid-cols-[auto_minmax(0,1fr)_auto] md:items-center md:gap-8 md:p-6"
        >
          <div className="grid gap-0.5">
            <span className="text-xs font-bold uppercase tracking-wider text-magenta">Inscrições até</span>
            <span className="text-2xl font-bold tabular-nums text-tinta">
              {o.prazo ? dataBr(o.prazo) : o.inscricoesContinuas ? "Fluxo contínuo" : "Sem data informada"}
            </span>
            <TextoFaltam o={o} />
          </div>
          <div className="grid gap-2 md:border-l md:border-linha md:pl-8">
            <p className="text-sm text-tinta">
              <span className="font-semibold text-suave">Valor: </span>
              {valor ?? <span className="italic text-suave">a confirmar no edital</span>}
            </p>
            <Etiquetas o={o} />
            <SeloAderencia o={o} acomp={acompanhamento[o.id]} />
          </div>
          <div className="grid gap-2 md:justify-items-end">
            <a
              href={o.link}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-fit items-center gap-2 rounded-botao bg-azul px-5 py-2.5 text-sm font-bold text-white hover:bg-azul-escuro"
            >
              <IconeExterno className="size-4" />
              Abrir edital na fonte
            </a>
            <BotaoOnePage id={o.id} pdfNoServidor={localizarNavegador() !== null} />
          </div>
        </section>

        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
          <div className="grid gap-5">

            <section className={`${caixa} grid gap-6`}>
              {semResumo && (
                <p className="flex items-start gap-2 rounded-lg border-l-4 border-breve bg-breve-claro px-4 py-3 text-sm text-breve">
                  <IconeAlerta className="mt-0.5 size-4 shrink-0" />
                  Resumo ainda não gerado: só temos os dados da listagem. Abra o edital na fonte para conferir objetivo,
                  público e valores.
                </p>
              )}
              <Secao titulo="Sobre">{o.objetivo || aConfirmar}</Secao>
              <Secao titulo="Quem pode participar">{o.quemPode || aConfirmar}</Secao>
              {o.contrapartida && <Secao titulo="Contrapartida">{o.contrapartida}</Secao>}
              {o.pontosAtencao.length > 0 && (
                <Secao titulo="Pontos de atenção">
                  <ul className="list-disc space-y-1 pl-5">
                    {o.pontosAtencao.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                </Secao>
              )}
              {o.excecaoPorte && <Secao titulo="Exceção de porte">{o.excecaoPorte}</Secao>}
              <Secao titulo="Próximo passo">{proximoPasso(o)}</Secao>
            </section>

            <section id="matriz" className={`${caixa} grid gap-4`}>
              <div className="grid gap-1">
                <h2 className="text-lg font-bold text-azul">Matriz de aderência</h2>
                <p className="text-sm text-suave">
                  Notas de 0 a 5 em 7 critérios, com os pesos do guia de captação adaptados ao Instituto. As sugestões
                  vêm do título, do prazo e da leitura na fonte; quem decide é a equipe.
                </p>
              </div>
              <MatrizAderencia o={o} inicial={acompanhamento[o.id]} />
            </section>

            <section id="cronograma" className={`${caixa} grid gap-4`}>
              <div className="grid gap-1">
                <h2 className="text-lg font-bold text-azul">Cronograma da proposta</h2>
                <p className="text-sm text-suave">
                  Etapas até a submissão, com data, tipo e esforço. Todas as propostas com cronograma aparecem juntas na
                  tela Cronograma, para ver quando as frentes disputam a equipe.
                </p>
              </div>
              <EtapasProposta o={o} inicial={acompanhamento[o.id]} />
            </section>
          </div>

          <aside className="grid gap-5">
            <section className={`${caixa} grid gap-3`}>
              <h2 className="text-lg font-bold text-azul">Financiador</h2>
              <p className="text-sm font-semibold text-magenta">{o.financiador || "Não informado"}</p>
              {o.tipo && <p className="text-sm text-suave">{o.tipo}</p>}
              {ficha && (
                <p className="rounded-lg bg-ok-claro p-3 text-sm text-tinta text-pretty">
                  <strong className="text-ok">Já tem relação com o Instituto</strong> ({SITUACOES[situacaoDe(ficha)].nome.toLowerCase()}):{" "}
                  {ficha.parcerias.map((p) => p.programa).join("; ")}. Conta a favor no critério Relacionamento da matriz.{" "}
                  <Link href={`/financiadores#${ficha.id}`} className="font-semibold text-azul hover:underline">
                    Ver ficha
                  </Link>
                </p>
              )}
            </section>

            <section className={`${caixa} grid gap-3`}>
              <h2 className="text-lg font-bold text-azul">Acompanhamento</h2>
              <StatusDetalhe id={o.id} titulo={o.titulo} inicial={acompanhamento[o.id]} />
            </section>

            <section className={`${caixa} grid gap-3`}>
              <h2 className="text-lg font-bold text-azul">Outras fontes deste edital</h2>
              <CopiasEdital
                id={o.id}
                prazo={o.prazo}
                outras={outras}
                diferentes={marcadosDiferentes(o, pares)}
                opcoes={opcoes}
              />
            </section>

            <section className={`${caixa} grid gap-2 text-sm`}>
              <h2 className="border-b border-azul pb-1 text-lg font-bold text-azul">Origem</h2>
              <dl className="grid grid-cols-[max-content_minmax(0,1fr)] gap-x-3 gap-y-1.5">
                <dt className="font-semibold text-suave">Fonte</dt>
                <dd>{o.fonte}</dd>
                {o.publicado && (
                  <>
                    <dt className="font-semibold text-suave">Publicado</dt>
                    <dd>{dataBr(o.publicado)}</dd>
                  </>
                )}
                <dt className="font-semibold text-suave">Coletado</dt>
                <dd>{dataBr(o.coletadoEm)}</dd>
                {o.nota != null && (
                  <>
                    <dt className="font-semibold text-suave">{lidoNaFonte(o) ? "Nota da leitura" : "Nota do título"}</dt>
                    <dd>{o.nota}/10</dd>
                  </>
                )}
                {o.motivoTriagem && (
                  <>
                    <dt className="font-semibold text-suave">Triagem</dt>
                    <dd>{o.motivoTriagem}</dd>
                  </>
                )}
                {o.fonteResumo && (
                  <>
                    <dt className="font-semibold text-suave">Resumo</dt>
                    <dd>{o.fonteResumo}</dd>
                  </>
                )}
              </dl>
              <a href={o.link} target="_blank" rel="noopener noreferrer" className="mt-1 break-all text-azul underline">
                {o.link}
              </a>
            </section>
          </aside>
        </div>
      </main>
    </>
  );
}
