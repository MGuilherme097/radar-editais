// Decisões da equipe sobre cópias (camada 4 da deduplicação, lib/radar.ts):
// - POST { a, b, mesmo }: "é o mesmo edital" (true) ou "são diferentes" (false). Vale mais que as regras automáticas.
// - DELETE { a, b }: desfaz a decisão (o par volta às regras automáticas).
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { gravarPar, lerHistorico, lerOportunidades, removerPar } from "@/lib/armazenamento";
import { chavePar } from "@/lib/radar";
import { COOKIE_SESSAO, tokenValido } from "@/lib/sessao";
import type { ParEdital } from "@/types/oportunidade";

async function semSessao() {
  if (tokenValido((await cookies()).get(COOKIE_SESSAO)?.value)) return null;
  return NextResponse.json({ erro: "Sessão expirada. Recarregue a página e entre com a senha." }, { status: 401 });
}

type Corpo = { a?: unknown; b?: unknown; mesmo?: unknown };

async function lerCorpo(req: Request): Promise<{ a: string; b: string; mesmo?: boolean } | null> {
  try {
    const c = (await req.json()) as Corpo;
    if (typeof c.a !== "string" || typeof c.b !== "string" || !c.a || !c.b || c.a === c.b) return null;
    if (c.a.length > 200 || c.b.length > 200) return null;
    return { a: c.a, b: c.b, mesmo: typeof c.mesmo === "boolean" ? c.mesmo : undefined };
  } catch {
    return null;
  }
}

export async function POST(req: Request) {
  const negado = await semSessao();
  if (negado) return negado;
  const c = await lerCorpo(req);
  if (!c || c.mesmo === undefined) return NextResponse.json({ erro: "Informe a, b e mesmo (true/false)." }, { status: 400 });

  // O par guarda título, fonte e link dos dois: o que sai do radar por ser cópia some da lista.
  const [lista, historico] = await Promise.all([lerOportunidades(), lerHistorico()]);
  const achar = (id: string) => lista.find((o) => o.id === id) ?? historico.find((r) => r.id === id);
  const oa = achar(c.a);
  const ob = achar(c.b);
  if (!oa || !ob) return NextResponse.json({ erro: "Edital não encontrado." }, { status: 404 });

  const par: ParEdital = {
    a: c.a,
    b: c.b,
    mesmo: c.mesmo,
    em: new Date().toISOString(),
    tituloA: oa.titulo,
    fonteA: oa.fonte,
    linkA: oa.link,
    tituloB: ob.titulo,
    fonteB: ob.fonte,
    linkB: ob.link,
  };
  await gravarPar(chavePar(c.a, c.b), par);
  return NextResponse.json({ ok: true, par });
}

export async function DELETE(req: Request) {
  const negado = await semSessao();
  if (negado) return negado;
  const c = await lerCorpo(req);
  if (!c) return NextResponse.json({ erro: "Informe a e b." }, { status: 400 });
  await removerPar(chavePar(c.a, c.b));
  return NextResponse.json({ ok: true });
}
