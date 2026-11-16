import { connection } from "next/server";
import BotaoColetar from "@/components/BotaoColetar";
import FaixaTitulo from "@/components/FaixaTitulo";
import PainelEditais from "@/components/PainelEditais";
import { lerAcompanhamento, lerOportunidades, lerUltimaColeta } from "@/lib/armazenamento";
import { duplicadas, saiDoRadar, statusDe } from "@/lib/radar";
import { comLugar, foraDoTerritorio } from "@/lib/territorio";

export default async function PaginaInicial() {
  await connection(); // lê os dados a cada acesso, não no build
  const [todas, acompanhamento, ultimaColeta] = await Promise.all([
    lerOportunidades(),
    lerAcompanhamento(),
    lerUltimaColeta(),
  ]);
  // A coleta diária apaga os encerrados; aqui eles somem já no dia seguinte ao prazo.
  // Cópias do mesmo edital (outra fonte) também somem já, sem esperar a coleta.
  // Fora de SP, BA, MG, PA e PR também some (se a equipe já mexeu nele, fica).
  const abertas = todas.filter((o) => {
    const st = statusDe(acompanhamento, o.id);
    return !saiDoRadar(o, st) && !(st === "Nova" && foraDoTerritorio(o));
  });
  const copias = duplicadas(abertas, acompanhamento);
  const oportunidades = abertas.filter((o) => !copias.has(o.id)).map(comLugar);

  return (
    <>
      <FaixaTitulo titulo="Central de editais" />
      <main className="mx-auto max-w-7xl px-4 py-6 md:px-8">
        <BotaoColetar ultima={ultimaColeta} />
        <PainelEditais oportunidades={oportunidades} acompanhamentoInicial={acompanhamento} />
      </main>
    </>
  );
}
