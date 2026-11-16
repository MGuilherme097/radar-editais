import Link from "next/link";
import { connection } from "next/server";
import AbasDashboard from "@/components/AbasDashboard";
import FaixaTitulo from "@/components/FaixaTitulo";
import { BarrasH, Cartao, Indicador } from "@/components/Graficos";
import { carregarDashboard } from "@/lib/painelDados";
import { dataBr, reais } from "@/lib/radar";

const numero = (n: number) => n.toLocaleString("pt-BR");

export default async function DashboardGestao() {
  await connection(); // lê os dados a cada acesso, não no build
  const { gestao } = await carregarDashboard();

  return (
    <>
      <FaixaTitulo titulo="Dashboard: gestão interna" />
      <main className="mx-auto grid max-w-7xl gap-6 px-4 py-6 md:px-8">
        <AbasDashboard ativa="gestao" />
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
          <Cartao titulo="Propostas aprovadas" nota='Marque o status "Aprovada" na página do edital e informe o valor captado.'>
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
        </div>
      </main>
    </>
  );
}
