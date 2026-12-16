// Senha única da equipe. Só roda no servidor (proxy e rotas /api).
//
// A senha fica em SENHA_EQUIPE (Vercel > Settings > Environment Variables, ou .env.local).
// Sem ela, o app fica aberto — útil na máquina local.
// O cookie guarda um HMAC derivado da senha, nunca a senha. Trocar a senha desconecta todo mundo.
import { createHmac, timingSafeEqual } from "node:crypto";

export const COOKIE_SESSAO = "radar_sessao";
export const DURACAO_SESSAO = 60 * 60 * 24 * 30; // 30 dias, em segundos

export const senhaConfigurada = () => Boolean(process.env.SENHA_EQUIPE);

const hmac = (texto: string) => createHmac("sha256", process.env.SENHA_EQUIPE ?? "").update(texto).digest();

function iguais(a: Buffer, b: Buffer) {
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Valor gravado no cookie depois do login. */
export const tokenDaSessao = () => hmac("radar-editais:sessao:v1").toString("hex");

/** Compara pelo HMAC, para o tempo de resposta não revelar a senha. */
export const senhaConfere = (senha: string) => iguais(hmac(`senha:${senha}`), hmac(`senha:${process.env.SENHA_EQUIPE}`));

/** true se não há senha configurada ou se o token é o da sessão atual. */
export function tokenValido(token: string | null | undefined) {
  if (!senhaConfigurada()) return true;
  return Boolean(token) && iguais(Buffer.from(token!), Buffer.from(tokenDaSessao()));
}

// ---------------------------------------------------------------------------
// Modo proprietário (dev): segunda senha, só de quem cuida do app.
//
// Quem entra com SENHA_DEV ganha a sessão normal da equipe MAIS o cookie radar_dev,
// que libera os avisos técnicos (fontes com falha, erros da coleta, tabela das fontes).
// Quem entra com SENHA_EQUIPE vê só a interface de uso.
// Sem SENHA_EQUIPE (máquina local) todo mundo é proprietário. Sem SENHA_DEV na Vercel, ninguém é.
// ---------------------------------------------------------------------------

export const COOKIE_DEV = "radar_dev";
/** "Ver como a equipe": o proprietário esconde os avisos técnicos para conferir a tela da equipe. */
export const COOKIE_PREVIA = "radar_previa";

export const devConfigurado = () => Boolean(process.env.SENHA_DEV);

const hmacDev = (texto: string) => createHmac("sha256", process.env.SENHA_DEV ?? "").update(texto).digest();

/** Valor do cookie radar_dev. Trocar SENHA_DEV desliga o modo em todos os navegadores. */
export const tokenDev = () => hmacDev("radar-editais:dev:v1").toString("hex");

export const senhaDevConfere = (senha: string) =>
  devConfigurado() && iguais(hmacDev(`senha:${senha}`), hmacDev(`senha:${process.env.SENHA_DEV}`));

/** true se este navegador é do proprietário. */
export function tokenDevValido(token: string | null | undefined) {
  if (!senhaConfigurada()) return true;
  if (!devConfigurado()) return false;
  return Boolean(token) && iguais(Buffer.from(token!), Buffer.from(tokenDev()));
}
