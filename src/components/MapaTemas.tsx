"use client";
// Mapa de temas (15/12/2026): as expressões mais frequentes nos títulos, em duas camadas.
// "No radar" mostra para onde a prospecção já olha; "Ficou de fora" mostra o que as fontes publicaram e a régua
// do perfil recusou: é ali que aparecem temas novos para a triagem e para as buscas nos diários.
import Link from "next/link";
import { useMemo, useState } from "react";
import { chavesDe, termos, type Classe, type Termo } from "@/lib/mapaPalavras";

export type DocMapa = {
  id: string;
  titulo: string;
  fonte: string;
  /** Página do edital no app (radar) ou publicação original (fora). */
  link: string | null;
  /** Só na camada "Ficou de fora". */
  motivo?: string;
};

type Camada = "radar" | "fora";
type Motivo = "sem-linha" | "regua" | "todos";

const campo = "rounded-lg border border-linha bg-superficie px-2.5 py-1.5 text-sm text-tinta";
const rotulo = "grid gap-1 text-xs font-semibold text-suave";

/** Cor e peso andam juntos: quem não distingue a cor ainda vê o peso (e a legenda diz o que é). */
const ESTILO: Record<Classe, { cor: string; peso: string; nome: string }> = {
  perfil: { cor: "text-mapa-perfil", peso: "font-extrabold", nome: "Termo do perfil" },
  radar: { cor: "text-mapa-radar", peso: "font-bold", nome: "Também aparece no radar" },
  outros: { cor: "text-suave", peso: "font-medium", nome: "Outros termos" },
};

const MOTIVOS: Record<Motivo, string> = {
  "sem-linha": "Sem linha do perfil",
  regua: "Excluídos pela régua",
  todos: "Todos os recusados",
};

const plural = (n: number, um: string, varios: string) => `${n.toLocaleString("pt-BR")} ${n === 1 ? um : varios}`;

export default function MapaTemas({ radar, fora, desde }: { radar: DocMapa[]; fora: DocMapa[]; desde: string | null }) {
  const [camada, setCamada] = useState<Camada>("fora");
  const [motivo, setMotivo] = useState<Motivo>("sem-linha");
  const [fonte, setFonte] = useState("");
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const [sobre, setSobre] = useState<Termo | null>(null);
  const [tabela, setTabela] = useState(false);

  const daCamada = camada === "radar" ? radar : fora;
  const fontes = useMemo(() => {
    const conta = new Map<string, number>();
    for (const d of daCamada) conta.set(d.fonte, (conta.get(d.fonte) ?? 0) + 1);
    return [...conta.entries()].sort((a, b) => b[1] - a[1]);
  }, [daCamada]);

  const docs = useMemo(
    () =>
      daCamada.filter((d) => {
        if (fonte && d.fonte !== fonte) return false;
        if (camada === "radar" || motivo === "todos") return true;
        const pelaRegua = d.motivo?.startsWith("fora do perfil") ?? false;
        return motivo === "regua" ? pelaRegua : !pelaRegua;
      }),
    [daCamada, fonte, camada, motivo],
  );
  const chavesRadar = useMemo(() => chavesDe(radar), [radar]);
  const lista = useMemo(
    () => termos(docs, { limite: 45, minimo: 2, noRadar: camada === "fora" ? chavesRadar : undefined }),
    [docs, camada, chavesRadar],
  );
  const porId = useMemo(() => new Map(docs.map((d) => [d.id, d])), [docs]);
  const termo = lista.find((t) => t.chave === escolhido) ?? null;

  const max = Math.max(1, ...lista.map((t) => t.ids.length));
  const min = Math.min(max, ...lista.map((t) => t.ids.length));
  // Área proporcional à frequência: o tamanho da fonte cresce com a raiz.
  const tamanho = (n: number) => (max === min ? 22 : 14 + 26 * Math.sqrt((n - min) / (max - min)));
  const classes = [...new Set(lista.map((t) => t.classe))] as Classe[];

  const trocarCamada = (c: Camada) => {
    setCamada(c);
    setFonte("");
    setEscolhido(null);
  };

  return (
    <section className="grid gap-4 rounded-folha border border-linha bg-superficie p-5" aria-labelledby="mapa-titulo">
      <div className="flex flex-wrap items-end gap-3">
        <h2 id="mapa-titulo" className="mr-auto text-lg font-bold text-tinta">
          Mapa de temas
        </h2>
        <div role="group" aria-label="Camada" className="flex rounded-lg border border-linha p-0.5">
          {(["fora", "radar"] as Camada[]).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => trocarCamada(c)}
              aria-pressed={camada === c}
              className={`rounded-md px-3 py-1 text-sm font-semibold ${camada === c ? "bg-azul text-white" : "text-tinta hover:text-azul"}`}
            >
              {c === "fora" ? `Ficou de fora (${fora.length})` : `No radar (${radar.length})`}
            </button>
          ))}
        </div>
        {camada === "fora" && (
          <label className={rotulo}>
            Motivo
            <select value={motivo} onChange={(e) => { setMotivo(e.target.value as Motivo); setEscolhido(null); }} className={campo}>
              {(Object.keys(MOTIVOS) as Motivo[]).map((m) => (
                <option key={m} value={m}>{MOTIVOS[m]}</option>
              ))}
            </select>
          </label>
        )}
        <label className={rotulo}>
          Fonte
          <select value={fonte} onChange={(e) => { setFonte(e.target.value); setEscolhido(null); }} className={campo}>
            <option value="">Todas as fontes</option>
            {fontes.map(([f, n]) => (
              <option key={f} value={f}>{f} ({n})</option>
            ))}
          </select>
        </label>
      </div>

      <p className="text-sm text-suave">
        {camada === "fora"
          ? `Editais que as fontes publicaram e a régua do perfil recusou nos últimos 30 dias${desde ? ` (guardados desde ${desde})` : ""}. ${
              motivo === "sem-linha"
                ? "\"Sem linha do perfil\" é onde aparecem temas novos: nada no título casou com as linhas de atuação."
                : motivo === "regua"
                  ? "Recusados por uma regra de exclusão (cultura, esporte, meio ambiente…). Termo do perfil aqui pode indicar regra larga demais."
                  : ""
            }`
          : "Editais abertos que estão hoje na Central de editais (no território e sem cópias)."}
      </p>

      <div className="grid gap-4 md:grid-cols-[11rem_1fr]">
        <div className="grid content-center justify-items-center gap-1 rounded-folha bg-folha p-5 text-center text-white">
          <span className="text-5xl font-extrabold tabular-nums">{docs.length.toLocaleString("pt-BR")}</span>
          <span className="text-sm font-semibold">{docs.length === 1 ? "edital" : "editais"}</span>
          <span className="text-xs opacity-90">{plural(lista.length, "tema", "temas")} com 2+ editais</span>
        </div>

        <div className="grid content-start gap-3 rounded-folha border border-linha p-4">
          {lista.length > 0 && (
            <p className="text-sm text-tinta">
              <strong>Em destaque:</strong>{" "}
              {lista.slice(0, 3).map((t) => `${t.rotulo} (${t.ids.length})`).join("; ")}.
            </p>
          )}
          {lista.length === 0 ? (
            <p className="py-6 text-sm text-suave">
              {camada === "fora" && fora.length === 0
                ? "Ainda sem recusados guardados: a coleta passa a guardá-los a partir da próxima busca (automática de manhã ou pelo botão \"Buscar novos editais\")."
                : "Poucos editais com este filtro: nenhuma expressão aparece em dois ou mais."}
            </p>
          ) : tabela ? (
            <table className="w-full text-sm">
              <caption className="sr-only">Temas por número de editais</caption>
              <thead>
                <tr className="text-left text-xs text-suave">
                  <th className="py-1 font-semibold">Tema</th>
                  <th className="py-1 font-semibold">Tipo</th>
                  <th className="py-1 text-right font-semibold">Editais</th>
                </tr>
              </thead>
              <tbody>
                {lista.map((t) => (
                  <tr key={t.chave} className="border-t border-linha">
                    <td className="py-1">
                      <button type="button" onClick={() => setEscolhido(t.chave)} className="text-left font-semibold text-tinta hover:text-azul">
                        {t.rotulo}
                      </button>
                    </td>
                    <td className="py-1 text-suave">{ESTILO[t.classe].nome}</td>
                    <td className="py-1 text-right tabular-nums">{t.ids.length}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <ul className="flex flex-wrap items-baseline gap-x-3 gap-y-1 leading-tight" aria-label="Temas, do mais para o menos frequente">
              {lista.map((t) => (
                <li key={t.chave}>
                  <button
                    type="button"
                    onClick={() => setEscolhido(escolhido === t.chave ? null : t.chave)}
                    onMouseEnter={() => setSobre(t)}
                    onMouseLeave={() => setSobre(null)}
                    onFocus={() => setSobre(t)}
                    onBlur={() => setSobre(null)}
                    aria-pressed={escolhido === t.chave}
                    aria-label={`${t.rotulo}: ${plural(t.ids.length, "edital", "editais")}, ${ESTILO[t.classe].nome.toLowerCase()}`}
                    style={{ fontSize: `${tamanho(t.ids.length).toFixed(1)}px` }}
                    className={`rounded px-0.5 transition-opacity hover:underline ${ESTILO[t.classe].cor} ${ESTILO[t.classe].peso} ${
                      escolhido && escolhido !== t.chave ? "opacity-40" : ""
                    }`}
                  >
                    {t.rotulo}
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-linha pt-2 text-xs text-suave">
            {classes.map((c) => (
              <span key={c} className="inline-flex items-center gap-1.5">
                <span className={`text-sm ${ESTILO[c].cor} ${ESTILO[c].peso}`} aria-hidden>Aa</span>
                {ESTILO[c].nome}
              </span>
            ))}
            <span aria-live="polite" className="min-h-4 text-tinta">
              {sobre ? `${sobre.rotulo}: ${plural(sobre.ids.length, "edital", "editais")}` : lista.length ? "Tamanho = nº de editais. Clique num tema para ver os editais." : ""}
            </span>
            {lista.length > 0 && (
              <button type="button" onClick={() => setTabela(!tabela)} className="ml-auto font-semibold text-azul hover:underline">
                {tabela ? "Ver como mapa" : "Ver como tabela"}
              </button>
            )}
          </div>
        </div>
      </div>

      {termo && (
        <div className="grid gap-2 rounded-folha border border-linha p-4">
          <div className="flex flex-wrap items-baseline gap-2">
            <h3 className="font-bold text-tinta">
              “{termo.rotulo}” em {plural(termo.ids.length, "edital", "editais")}
            </h3>
            <span className="text-xs text-suave">{ESTILO[termo.classe].nome}</span>
            <button type="button" onClick={() => setEscolhido(null)} className="ml-auto text-sm font-semibold text-azul hover:underline">
              Fechar
            </button>
          </div>
          {camada === "fora" && (
            <p className="text-xs text-suave">
              Se o tema interessa ao Instituto, avise para incluí-lo na régua do perfil: os próximos editais com ele passam a entrar no radar.
            </p>
          )}
          <ul className="grid gap-1.5 text-sm">
            {termo.ids
              .map((id) => porId.get(id))
              .filter((d): d is DocMapa => !!d)
              .map((d) => (
                <li key={d.id} className="grid gap-0.5 border-t border-linha pt-1.5">
                  {d.link ? (
                    camada === "radar" ? (
                      <Link href={d.link} className="font-semibold text-tinta hover:text-azul">{d.titulo}</Link>
                    ) : (
                      <a href={d.link} target="_blank" rel="noreferrer" className="font-semibold text-tinta hover:text-azul">{d.titulo}</a>
                    )
                  ) : (
                    <span className="font-semibold text-tinta">{d.titulo}</span>
                  )}
                  <span className="text-xs text-suave">
                    {d.fonte}
                    {d.motivo ? ` · ${d.motivo}` : ""}
                  </span>
                </li>
              ))}
          </ul>
        </div>
      )}
    </section>
  );
}
