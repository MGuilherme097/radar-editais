import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { lerAcompanhamento, lerOportunidades, mesclarAcompanhamento } from "@/lib/armazenamento";
import { validarEtapas } from "@/lib/cronograma";
import { COOKIE_SESSAO, tokenValido } from "@/lib/sessao";

/** Grava o cronograma (etapas) de uma proposta. Não muda o status. */
export async function PATCH(req: Request) {
  if (!tokenValido((await cookies()).get(COOKIE_SESSAO)?.value)) {
    return NextResponse.json({ erro: "Sessão expirada. Recarregue a página e entre com a senha." }, { status: 401 });
  }
  let corpo: { id?: unknown; etapas?: unknown };
  try {
    corpo = await req.json();
  } catch {
    return NextResponse.json({ erro: "JSON inválido" }, { status: 400 });
  }
  const id = typeof corpo.id === "string" ? corpo.id : "";
  if (!id) return NextResponse.json({ erro: "id inválido" }, { status: 400 });
  const etapas = validarEtapas(corpo.etapas);
  if (typeof etapas === "string") return NextResponse.json({ erro: etapas }, { status: 400 });
  if (!(await lerOportunidades()).some((o) => o.id === id)) {
    return NextResponse.json({ erro: "Oportunidade não encontrada" }, { status: 404 });
  }
  const atual = (await lerAcompanhamento())[id];
  const base = atual ?? { status: "Nova" as const, em: new Date().toISOString() };
  return NextResponse.json(await mesclarAcompanhamento({ [id]: { ...base, etapas } }));
}
