// Lê o modo do navegador atual (só no servidor: páginas, layouts e rotas /api).
import { cookies } from "next/headers";
import { COOKIE_DEV, COOKIE_PREVIA, tokenDevValido } from "@/lib/sessao";

export type Modo = {
  /** Entrou com a senha de proprietário (SENHA_DEV). */
  dono: boolean;
  /** Proprietário olhando a tela como a equipe vê. */
  previa: boolean;
  /** Mostra os avisos técnicos: dono e fora da prévia. */
  dev: boolean;
};

export async function lerModo(): Promise<Modo> {
  const c = await cookies();
  const dono = tokenDevValido(c.get(COOKIE_DEV)?.value);
  const previa = dono && c.get(COOKIE_PREVIA)?.value === "1";
  return { dono, previa, dev: dono && !previa };
}
