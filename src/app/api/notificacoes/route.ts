import { connection, NextResponse } from "next/server";
import { lerAcompanhamento, lerOportunidades, lerPares } from "@/lib/armazenamento";
import { noRadar } from "@/lib/painelDados";
import { diasAte, statusDe } from "@/lib/radar";
import type { Notificacao } from "@/components/SinoNotificacoes";

/** Até quantos dias atrás uma proposta ainda aparece no sino. */
const JANELA_DIAS = 7;

/** Propostas que a coleta trouxe nos últimos dias e que ninguém mexeu ainda (status "Nova"). */
export async function GET() {
  await connection();
  const [todas, acomp, pares] = await Promise.all([lerOportunidades(), lerAcompanhamento(), lerPares()]);
  const itens: Notificacao[] = noRadar(todas, acomp, pares)
    .filter((o) => statusDe(acomp, o.id) === "Nova" && (diasAte(o.coletadoEm) ?? -99) >= -JANELA_DIAS)
    .sort((a, b) => b.coletadoEm.localeCompare(a.coletadoEm))
    .slice(0, 30)
    .map(({ id, titulo, financiador, coletadoEm }) => ({ id, titulo, financiador, coletadoEm }));
  return NextResponse.json(itens);
}
