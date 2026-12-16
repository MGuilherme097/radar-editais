import { NextResponse } from "next/server";
import { lerModo } from "@/lib/modo";
import { COOKIE_PREVIA, DURACAO_SESSAO } from "@/lib/sessao";

/** Liga/desliga o "ver como a equipe". Só o proprietário. */
export async function POST(req: Request) {
  const modo = await lerModo();
  if (!modo.dono) return NextResponse.json({ erro: "Não autorizado" }, { status: 403 });

  const resposta = NextResponse.json({ previa: !modo.previa });
  if (modo.previa) resposta.cookies.delete(COOKIE_PREVIA);
  else
    resposta.cookies.set(COOKIE_PREVIA, "1", {
      httpOnly: true,
      secure: new URL(req.url).protocol === "https:",
      sameSite: "lax",
      path: "/",
      maxAge: DURACAO_SESSAO,
    });
  return resposta;
}
