// Estados onde o Instituto vai atuar em 2027 (pedido da equipe em 16/11/2026; GO e PE incluídos em 18/11/2026).
// Arquivo sem dependências: usado no navegador (filtro) e no servidor (coleta).
export const ESTADOS_ATUACAO = [
  { uf: "SP", nome: "São Paulo" },
  { uf: "BA", nome: "Bahia" },
  { uf: "MG", nome: "Minas Gerais" },
  { uf: "PA", nome: "Pará" },
  { uf: "PR", nome: "Paraná" },
  { uf: "GO", nome: "Goiás" },
  { uf: "PE", nome: "Pernambuco" },
] as const;
