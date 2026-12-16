import { connection } from "next/server";
import BotaoColetar from "@/components/BotaoColetar";
import FaixaTitulo from "@/components/FaixaTitulo";
import PainelEditais from "@/components/PainelEditais";
import PossiveisCopias, { type LadoPar } from "@/components/PossiveisCopias";
import { lerAcompanhamento, lerOportunidades, lerPares, lerUltimaColeta } from "@/lib/armazenamento";
import { lerModo } from "@/lib/modo";
import { noRadar } from "@/lib/painelDados";
import { possiveisCopias, statusDe } from "@/lib/radar";
import type { Oportunidade } from "@/types/oportunidade";

const lado = (o: Oportunidade): LadoPar => ({
  id: o.id,
  titulo: o.titulo,
  fonte: o.fonte,
  prazo: o.prazo,
  financiador: o.financiador,
});

export default async function PaginaInicial() {
  await connection(); // lê os dados a cada acesso, não no build
  const [todas, acompanhamento, ultimaColeta, pares, modo] = await Promise.all([
    lerOportunidades(),
    lerAcompanhamento(),
    lerUltimaColeta(),
    lerPares(),
    lerModo(),
  ]);
  // A coleta diária apaga os encerrados; aqui eles somem já no dia seguinte ao prazo.
  // Cópias do mesmo edital (outra fonte) também somem já, sem esperar a coleta.
  // Mesma regra do dashboard: abertos, no território (ESTADOS_ATUACAO) e sem cópias.
  const oportunidades = noRadar(todas, acompanhamento, pares);
  // Sugestões só entre os que ninguém descartou (o descartado já saiu da frente da equipe).
  const sugeridos = possiveisCopias(
    oportunidades.filter((o) => statusDe(acompanhamento, o.id) !== "Descartada"),
    pares,
  ).map((p) => ({ a: lado(p.a), b: lado(p.b), motivo: p.motivo }));

  return (
    <>
      <FaixaTitulo titulo="Central de editais" />
      <main className="mx-auto max-w-7xl px-4 py-6 md:px-8">
        <PossiveisCopias pares={sugeridos} />
        <PainelEditais oportunidades={oportunidades} acompanhamentoInicial={acompanhamento} />
        <BotaoColetar ultima={ultimaColeta} dev={modo.dev} />
      </main>
    </>
  );
}
