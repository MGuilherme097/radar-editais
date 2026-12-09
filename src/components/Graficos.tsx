// Gráficos simples em HTML (sem biblioteca): barras horizontais para categorias e colunas para anos.
// Uma série só por gráfico, cor azul; o número fica sempre escrito ao lado (não depende da cor).
import type { ReactNode } from "react";

type Barra = { rotulo: string; valor: number };

export function Cartao({ titulo, nota, children }: { titulo: string; nota?: string; children: ReactNode }) {
  return (
    <figure className="grid content-start gap-3 rounded-folha border border-linha bg-superficie p-5">
      <figcaption>
        <h3 className="text-sm font-bold text-tinta">{titulo}</h3>
        {nota && <p className="mt-0.5 text-xs text-suave">{nota}</p>}
      </figcaption>
      {children}
    </figure>
  );
}

/** Barras horizontais: rótulo à esquerda, barra e número à direita. */
export function BarrasH({ dados, formatar = String }: { dados: Barra[]; formatar?: (v: number) => string }) {
  const max = Math.max(1, ...dados.map((d) => d.valor));
  if (!dados.length) return <p className="text-sm text-suave">Sem dados ainda.</p>;
  return (
    <ul className="grid gap-2">
      {dados.map((d) => (
        <li
          key={d.rotulo}
          title={`${d.rotulo}: ${formatar(d.valor)}`}
          className="group grid grid-cols-[minmax(0,9.5rem)_1fr] items-center gap-3 rounded-md px-1 py-0.5 hover:bg-fundo"
        >
          <span className="truncate text-xs text-suave group-hover:text-tinta">{d.rotulo}</span>
          <span className="flex items-center gap-2">
            {d.valor > 0 && (
              <span
                className="h-3 rounded-r bg-azul group-hover:bg-azul-escuro"
                style={{ width: `${(d.valor / max) * 85}%`, minWidth: 3 }}
              />
            )}
            <span className="text-xs font-semibold tabular-nums text-tinta">{formatar(d.valor)}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Colunas verticais (ex.: editais por ano). */
export function Colunas({ dados }: { dados: Barra[] }) {
  const max = Math.max(1, ...dados.map((d) => d.valor));
  if (!dados.length) return <p className="text-sm text-suave">Sem dados ainda.</p>;
  return (
    <div className="grid gap-1">
      <div className="flex h-44 items-end gap-3 border-b border-linha px-1">
        {dados.map((d) => (
          <div
            key={d.rotulo}
            title={`${d.rotulo}: ${d.valor}`}
            className="group flex h-full max-w-20 flex-1 flex-col items-center justify-end gap-1"
          >
            <span className="text-xs font-semibold tabular-nums text-tinta">{d.valor}</span>
            <span
              className="w-full rounded-t bg-azul group-hover:bg-azul-escuro"
              style={{ height: `${(d.valor / max) * 100}%`, minHeight: d.valor ? 3 : 0 }}
            />
          </div>
        ))}
      </div>
      <div className="flex gap-3 px-1">
        {dados.map((d) => (
          <span key={d.rotulo} className="max-w-20 flex-1 text-center text-xs text-suave tabular-nums">
            {d.rotulo}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Número de destaque com rótulo. */
export function Indicador({ rotulo, valor, detalhe, destaque }: { rotulo: string; valor: string; detalhe?: string; destaque?: boolean }) {
  return (
    <div className={`grid gap-1 rounded-folha border p-4 ${destaque ? "border-azul bg-azul-claro" : "border-linha bg-superficie"}`}>
      <span className="text-xs font-semibold text-suave">{rotulo}</span>
      <span className="text-2xl font-extrabold tabular-nums text-azul">{valor}</span>
      {detalhe && <span className="text-xs text-suave">{detalhe}</span>}
    </div>
  );
}
