import { connection, NextResponse } from "next/server";
import { lerAcompanhamento, lerOportunidades, lerPares, lerUltimaColeta } from "@/lib/armazenamento";
import { noRadar } from "@/lib/painelDados";
import { diasAte, statusDe } from "@/lib/radar";
import { lerModo } from "@/lib/modo";
import { alertaFontes } from "@/lib/saudeFontes";
import type { Notificacao, RespostaNotificacoes } from "@/components/SinoNotificacoes";

/** Até quantos dias atrás uma proposta ainda aparece no sino. */
const JANELA_DIAS = 7;

/**
 * Propostas que a coleta trouxe nos últimos dias e que ninguém mexeu ainda (status "Nova"),
 * mais o alerta das fontes com problema na última coleta.
 */
export async function GET() {
  await connection();
  const [todas, acomp, pares, ultima, modo] = await Promise.all([
    lerOportunidades(),
    lerAcompanhamento(),
    lerPares(),
    lerUltimaColeta(),
    lerModo(),
  ]);
  const itens: Notificacao[] = noRadar(todas, acomp, pares)
    .filter((o) => statusDe(acomp, o.id) === "Nova" && (diasAte(o.coletadoEm) ?? -99) >= -JANELA_DIAS)
    .sort((a, b) => b.coletadoEm.localeCompare(a.coletadoEm))
    .slice(0, 30)
    .map(({ id, titulo, financiador, coletadoEm }) => ({ id, titulo, financiador, coletadoEm }));
  const resposta: RespostaNotificacoes = { itens, fontes: modo.dev ? alertaFontes(ultima) : null }; // alerta técnico: só no modo proprietário
  return NextResponse.json(resposta);
}
