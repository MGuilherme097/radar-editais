import { avaliacao, barradoPeloACT, CLASSES, exigeConselhoLocal, FAIXAS, MODALIDADES, modalidadeDe, type Classe } from "@/lib/matriz";
import type { Acompanhamento, Oportunidade } from "@/types/oportunidade";

export const COR_CLASSE: Record<Classe, string> = {
  alta: "bg-ok text-white",
  potencial: "bg-breve-claro text-breve",
  baixa: "bg-chip text-suave",
  inelegivel: "bg-urgente-claro text-urgente",
};

/**
 * Aderência sempre dizendo de onde vem: matriz da equipe (0 a 100), leitura do edital na fonte (0 a 10)
 * ou só o título (alta/média/baixa). Junto vai a modalidade e o alerta de conselho local.
 */
export default function SeloAderencia({ o, acomp }: { o: Oportunidade; acomp?: Acompanhamento }) {
  const av = avaliacao(o, acomp);
  const m = modalidadeDe(o, acomp);
  const confirmada = Boolean(acomp?.matriz?.modalidade ?? o.modalidade);
  return (
    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
      {av.tipo === "matriz" && av.resultado.classe && (
        <span
          title={`Matriz de aderência preenchida pela equipe: ${CLASSES[av.resultado.classe].encaminhamento}`}
          className={`rounded-full px-2 py-0.5 ${COR_CLASSE[av.resultado.classe]}`}
        >
          {av.resultado.classe === "inelegivel" ? "Inelegível" : `${av.resultado.pontos}/100 · ${CLASSES[av.resultado.classe].nome}`}
        </span>
      )}
      {av.tipo === "fonte" && (
        <span title="Nota da leitura do edital na fonte original; a matriz ainda não foi preenchida" className="rounded-full bg-azul-claro px-2 py-0.5 text-azul">
          Lido na fonte · {av.nota}/10
        </span>
      )}
      {av.tipo === "titulo" && (
        <span
          title="Estimativa só pelo título e pelo financiador: o edital ainda não foi lido"
          className="rounded-full border border-dashed border-suave px-2 py-0.5 text-suave"
        >
          Pelo título: aderência {FAIXAS[av.faixa]}
        </span>
      )}
      <span
        title={MODALIDADES[m].dica + (confirmada ? "" : " (provável, pelo título)")}
        className="rounded-full bg-chip px-2 py-0.5 text-tinta"
      >
        {MODALIDADES[m].nome}
        {confirmada ? "" : "?"}
      </span>
      {barradoPeloACT(o, m) && (
        <span
          title="O ACT impede articular o Ecossistema Ânima com as escolas públicas das localidades"
          className="rounded-full bg-urgente-claro px-2 py-0.5 text-urgente"
        >
          Barrado pelo ACT: IES com escola pública
        </span>
      )}
      {exigeConselhoLocal(m) && (
        <span
          title="Em 7 de 20 editais lidos, fundos e chancelas exigiam registro no conselho do município e execução lá"
          className="rounded-full bg-breve-claro px-2 py-0.5 text-breve"
        >
          Provável registro em conselho local
        </span>
      )}
    </div>
  );
}
