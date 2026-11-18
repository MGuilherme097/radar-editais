import { connection } from "next/server";
import { ESTADOS_ATUACAO } from "@/lib/estadosAtuacao";
import AbasDashboard from "@/components/AbasDashboard";
import FaixaTitulo from "@/components/FaixaTitulo";
import { BarrasH, Cartao, Colunas, Indicador } from "@/components/Graficos";
import { carregarDashboard } from "@/lib/painelDados";

const numero = (n: number) => n.toLocaleString("pt-BR");

export default async function DashboardOportunidades() {
  await connection(); // lê os dados a cada acesso, não no build
  const { radar, porAno } = await carregarDashboard();

  return (
    <>
      <FaixaTitulo titulo="Dashboard: oportunidades do radar" />
      <main className="mx-auto grid max-w-7xl gap-6 px-4 py-6 md:px-8">
        <AbasDashboard ativa="oportunidades" />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Indicador rotulo="Abertas agora" valor={numero(radar.abertas)} detalhe={`${ESTADOS_ATUACAO.map((e) => e.uf).join(", ")} e nacionais`} destaque />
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
      </main>
    </>
  );
}
