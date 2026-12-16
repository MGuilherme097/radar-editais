import { NextResponse } from "next/server";
import {
  COOKIE_DEV,
  COOKIE_PREVIA,
  COOKIE_SESSAO,
  DURACAO_SESSAO,
  senhaConfere,
  senhaConfigurada,
  senhaDevConfere,
  tokenDaSessao,
  tokenDev,
} from "@/lib/sessao";

/**
 * Só aceita voltar para caminhos do próprio site.
 * Interpreta o endereço como o navegador faria (o parser de URL descarta tab e quebra de linha,
 * então "/\t/site-falso.com" vira "//site-falso.com") e confere se o domínio continua sendo o nosso.
 */
function destinoSeguro(de: string, base: string) {
  if (!de.startsWith("/") || /[\u0000-\u001F\u007F\\]/.test(de)) return "/";
  try {
    const origem = new URL(base).origin;
    const url = new URL(de, origem);
    if (url.origin !== origem || url.pathname.startsWith("/entrar")) return "/";
    return url.pathname + url.search + url.hash;
  } catch {
    return "/";
  }
}

export async function POST(req: Request) {
  const form = await req.formData();
  const senha = String(form.get("senha") ?? "");
  const destino = destinoSeguro(String(form.get("de") ?? "/"), req.url);

  if (!senhaConfigurada()) return NextResponse.redirect(new URL(destino, req.url), 303);

  // A senha de proprietário também abre o app (dá a sessão da equipe + o modo dev).
  const dono = senhaDevConfere(senha);
  if (!dono && !senhaConfere(senha)) {
    await new Promise((r) => setTimeout(r, 1000)); // freia tentativas em série
    const volta = new URL("/entrar", req.url);
    volta.searchParams.set("erro", "1");
    volta.searchParams.set("de", destino);
    return NextResponse.redirect(volta, 303);
  }

  const resposta = NextResponse.redirect(new URL(destino, req.url), 303);
  const opcoes = {
    httpOnly: true,
    secure: new URL(req.url).protocol === "https:",
    sameSite: "lax" as const,
    path: "/",
    maxAge: DURACAO_SESSAO,
  };
  resposta.cookies.set(COOKIE_SESSAO, tokenDaSessao(), opcoes);
  // Entrar com a senha da equipe no mesmo navegador tira o modo dev.
  if (dono) resposta.cookies.set(COOKIE_DEV, tokenDev(), opcoes);
  else resposta.cookies.delete(COOKIE_DEV);
  resposta.cookies.delete(COOKIE_PREVIA);
  return resposta;
}
