import Link from "next/link";
import { connection } from "next/server";
import FaixaTitulo from "@/components/FaixaTitulo";
import { BarrasH, Cartao, Colunas, Indicador } from "@/components/Graficos";
import { lerAcompanhamento, lerDescartes, lerHistorico, lerOportunidades, lerUltimaColeta } from "@/lib/armazenamento";
import { dadosDashboard } from "@/lib/painelDados";
import { dataBr, reais } from "@/lib/radar";

const numero = (n: number) => n.toLocaleString("pt-BR");

export default async function PaginaDashboard() {
  await connection(); // lê os dados a cada acesso, não no build
  const [todas, historico, descartes, acomp, coleta] = await Promise.all([
    lerOportunidades(),
    lerHistorico(),
    lerDescartes(),
    lerAcompanhamento(),
    lerUltimaColeta(),
  ]);
  const { radar, porAno, gestao } = dadosDashboard(todas, historico, descartes, acomp);
  const inlabs = coleta?.inlabs;

  return (
    <>
      <FaixaTitulo titulo="Dashboard de editais" />
      <main className="mx-auto grid max-w-7xl gap-8 px-4 py-6 md:px-8">
        {inlabs && (
          <p
            role="status"
            className={`rounded-xl border px-4 py-2.5 text-sm ${
              inlabs.noAr ? "border-ok bg-ok-claro text-ok" : "border-linha bg-superficie text-suave"
            }`}
          >
            <b>INLABS (Diário Oficial da União):</b> {inlabs.detalhe}
            {coleta && ` · checado em ${dataBr(coleta.em)}`}
            {inlabs.noAr && " · cadastro em inlabs.in.gov.br, com e-mail institucional."}
          </p>
        )}

        {/* ---------- Oportunidades ---------- */}
        <section aria-labelledby="sec-oportunidades" className="grid gap-4">
          <h2 id="sec-oportunidades" className="text-xs font-bold uppercase tracking-widest text-magenta">
            Oportunidades no radar
          </h2>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Indicador rotulo="Abertas agora" valor={numero(radar.abertas)} detalhe="SP, BA, MG, PA, PR e nacionais" destaque />
            <Indicador rotulo="Novas nos últimos 7 dias" valor={numero(radar.novasSemana)} />
            <Indicador rotulo="Prazo curto (menos de 20 dias)" valor={numero(radar.prazoCurto)} />
            <Indicador rotulo="Com valor informado" valor={numero(radar.comValor)} detalhe={`de ${numero(radar.abertas)} abertas`} />
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <Cartao titulo="Editais prospectados por ano" nota="Ano de publicação do edital. Histórico completo a partir de 16/11/2026.">
              <Colunas dados={porAno.map((a) => ({ rotulo: a.ano, valor: a.prospectados }))} />
            </Cartao>
            <Cartao titulo="Por tema" nota="Oportunidades abertas">
              <BarrasH dados={radar.porTema} />
            </Cartao>
            <Cartao titulo="Por estado" nota="Oportunidades abertas">
              <BarrasH dados={radar.porEstado} />
            </Cartao>
            <Cartao titulo="Por prazo de inscrição" nota="Oportunidades abertas">
              <BarrasH dados={radar.porPrazo} />
            </Cartao>
            <Cartao titulo="Por fonte" nota="Oportunidades abertas">
              <BarrasH dados={radar.porFonte} />
            </Cartao>
          </div>
        </section>

        {/* ---------- Gestão interna ---------- */}
        <section aria-labelledby="sec-gestao" className="grid gap-4">
          <h2 id="sec-gestao" className="text-xs font-bold uppercase tracking-widest text-magenta">
            Gestão interna
          </h2>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
            <Indicador rotulo="Prospectados" valor={numero(gestao.prospectados)} detalhe="editais que passaram pelo radar" />
            <Indicador rotulo="Avaliados pela equipe" valor={numero(gestao.trabalhados)} detalhe={`${numero(gestao.descartados)} descartados`} />
            <Indicador rotulo="Submetidos" valor={numero(gestao.submetidos)} />
            <Indicador rotulo="Aprovados" valor={numero(gestao.aprovados)} detalhe={`${numero(gestao.naoAprovados)} não aprovados`} />
            <Indicador
              rotulo="Taxa de aprovação"
              valor={gestao.taxa == null ? "—" : `${Math.round(gestao.taxa * 100)}%`}
              detalhe={gestao.taxa == null ? "sem resultados ainda" : "dos que tiveram resultado"}
            />
            <Indicador
              rotulo="Valor captado"
              valor={reais(gestao.captado)}
              detalhe={gestao.aprovadosSemValor ? `${gestao.aprovadosSemValor} aprovado(s) sem valor informado` : undefined}
              destaque
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Cartao titulo="Editais por status da equipe" nota="Inclui os que já saíram do radar">
              <BarrasH dados={gestao.porStatus} />
            </Cartao>
            <Cartao titulo="Resultado por ano" nota="Ano de publicação do edital">
              {porAno.length ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm tabular-nums">
                    <thead>
                      <tr className="border-b border-linha text-left text-xs text-suave">
                        <th className="py-1.5 pr-3 font-semibold">Ano</th>
                        <th className="py-1.5 pr-3 text-right font-semibold">Prospectados</th>
                        <th className="py-1.5 pr-3 text-right font-semibold">Submetidos</th>
                        <th className="py-1.5 pr-3 text-right font-semibold">Aprovados</th>
                        <th className="py-1.5 text-right font-semibold">Captado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {porAno.map((a) => (
                        <tr key={a.ano} className="border-b border-linha last:border-0">
                          <td className="py-1.5 pr-3 font-semibold">{a.ano}</td>
                          <td className="py-1.5 pr-3 text-right">{numero(a.prospectados)}</td>
                          <td className="py-1.5 pr-3 text-right">{numero(a.submetidos)}</td>
                          <td className="py-1.5 pr-3 text-right">{numero(a.aprovados)}</td>
                          <td className="py-1.5 text-right">{a.captado ? reais(a.captado) : "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-sm text-suave">Sem dados ainda.</p>
              )}
            </Cartao>
          </div>

          <Cartao
            titulo="Propostas aprovadas"
            nota='Marque o status "Aprovada" na página do edital e informe o valor captado.'
          >
            {gestao.listaAprovados.length ? (
              <ul className="grid gap-2">
                {gestao.listaAprovados.map((a) => (
                  <li key={a.id} className="flex flex-wrap items-baseline justify-between gap-2 border-b border-linha pb-2 last:border-0">
                    <span className="min-w-0">
                      {a.noRadar ? (
                        <Link href={`/editais/${encodeURIComponent(a.id)}`} className="font-semibold text-azul hover:underline">
                          {a.titulo}
                        </Link>
                      ) : (
                        <span className="font-semibold text-tinta">{a.titulo}</span>
                      )}
                      <span className="block text-xs text-suave">
                        {a.financiador} · aprovado em {dataBr(a.em)}
                      </span>
                    </span>
                    <span className="text-sm font-bold tabular-nums text-ok">
                      {a.valor != null ? reais(a.valor) : "valor não informado"}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-suave">Nenhuma proposta aprovada registrada ainda.</p>
            )}
          </Cartao>
        </section>
      </main>
    </>
  );
}
