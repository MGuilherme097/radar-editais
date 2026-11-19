import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { lerAcompanhamento, lerOportunidades, mesclarAcompanhamento } from "@/lib/armazenamento";
import { CRITERIOS, MODALIDADES, type Modalidade, type Notas } from "@/lib/matriz";
import { COOKIE_SESSAO, tokenValido } from "@/lib/sessao";

type Corpo = { id: string; notas: Record<string, unknown>; modalidade?: string | null };

/** Grava a matriz de aderência que a equipe preencheu. Não muda o status. */
export async function PATCH(req: Request) {
  if (!tokenValido((await cookies()).get(COOKIE_SESSAO)?.value)) {
    return NextResponse.json({ erro: "Sessão expirada. Recarregue a página e entre com a senha." }, { status: 401 });
  }
  let corpo: Corpo;
  try {
    corpo = await req.json();
  } catch {
    return NextResponse.json({ erro: "JSON inválido" }, { status: 400 });
  }
  const { id } = corpo;
  if (!id || typeof corpo.notas !== "object" || corpo.notas === null) {
    return NextResponse.json({ erro: "id ou notas inválidos" }, { status: 400 });
  }
  const notas: Notas = {};
  for (const c of CRITERIOS) {
    const n = corpo.notas[c.id];
    if (n == null) continue;
    if (typeof n !== "number" || !Number.isInteger(n) || n < 0 || n > 5) {
      return NextResponse.json({ erro: `Nota inválida em ${c.nome}` }, { status: 400 });
    }
    notas[c.id] = n;
  }
  const modalidade = corpo.modalidade ?? undefined;
  if (modalidade !== undefined && !(modalidade in MODALIDADES)) {
    return NextResponse.json({ erro: "Modalidade inválida" }, { status: 400 });
  }
  if (!(await lerOportunidades()).some((o) => o.id === id)) {
    return NextResponse.json({ erro: "Oportunidade não encontrada" }, { status: 404 });
  }

  const em = new Date().toISOString();
  const atual = (await lerAcompanhamento())[id];
  const matriz = { notas, em, ...(modalidade ? { modalidade: modalidade as Modalidade } : {}) };
  return NextResponse.json(await mesclarAcompanhamento({ [id]: { ...(atual ?? { status: "Nova", em }), matriz } }));
}
