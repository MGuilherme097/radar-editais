import { NextResponse } from "next/server";
import { COOKIE_DEV, COOKIE_PREVIA, COOKIE_SESSAO } from "@/lib/sessao";

export async function POST(req: Request) {
  const resposta = NextResponse.redirect(new URL("/entrar", req.url), 303);
  resposta.cookies.delete(COOKIE_SESSAO);
  resposta.cookies.delete(COOKIE_DEV);
  resposta.cookies.delete(COOKIE_PREVIA);
  return resposta;
}
