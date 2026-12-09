import { connection } from "next/server";
import FaixaTitulo from "@/components/FaixaTitulo";
import PainelRepositorio from "@/components/PainelRepositorio";
import { IconeAlerta } from "@/components/Icones";
import {
  ATUALIZADO_EM,
  DOCUMENTOS,
  ESTADOS,
  REGISTROS,
  TERRITORIOS,
  disponivel,
  estadoDoc,
  gargalos,
  prontoParaProtocolar,
  usosDe,
} from "@/lib/repositorio";
import { dataBr } from "@/lib/radar";

/**
 * Repositório: registros em conselhos e documentos de habilitação, em organograma.
 * Tudo vem de src/lib/repositorio.ts (só sinaliza se temos o documento; sem arquivos, links ou nomes de pessoas).
 */
export default async function PaginaRepositorio() {
  await connection();
  const hoje = new Date();
  const hojeIso = hoje.toISOString().slice(0, 10);

  const conselhos = REGISTROS.filter((r) => r.tipo === "conselho");
  const ativos = REGISTROS.filter((r) => r.etapa === "ativo").length;
  const prontos = REGISTROS.filter((r) => prontoParaProtocolar(r, hoje)).length;
  const temos = DOCUMENTOS.filter((d) => disponivel(estadoDoc(d, hoje))).length;
  // Só os vencidos que algum registro mapeado exige.
  const vencidos = DOCUMENTOS.filter((d) => estadoDoc(d, hoje) === "vencido" && usosDe(d.id).length > 0);
  const travas = gargalos(hoje).slice(0, 6);

  return (
    <>
      <FaixaTitulo titulo="Repositório" />
      <main className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-8 px-4 py-6 md:px-8">
        <section className="grid gap-2 rounded-folha border border-linha bg-superficie p-6">
          <p className="text-xs font-bold uppercase tracking-widest text-magenta">Habilitação para captar</p>
          <h2 className="text-xl font-bold text-balance md:text-2xl">Registros em conselhos: o que temos e o que falta</h2>
          <p className="text-sm text-suave text-pretty">
            Cada card é um registro ou cadastro que habilita o Instituto a captar num fundo. As setas mostram o que destrava o
            quê: o CONDECA, por exemplo, exige o registro no CMDCA do município. Um mesmo documento aparece uma vez só e vale
            para todos os registros que o pedem. O app apenas sinaliza se temos o documento e até quando ele vale; os arquivos
            ficam nas pastas da equipe. Base conferida em {dataBr(ATUALIZADO_EM)}.
          </p>
        </section>

        <section aria-label="Resumo em números" className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Numero
            valor={String(REGISTROS.length)}
            rotulo={`registros mapeados: ${conselhos.length} conselhos e ${REGISTROS.length - conselhos.length} cadastros transversais`}
          />
          <Numero valor={String(ativos)} rotulo={`ativos hoje · ${prontos} prontos para protocolar`} />
          <Numero valor={`${temos} de ${DOCUMENTOS.length}`} rotulo="documentos comuns disponíveis e válidos" />
          <Numero
            valor={String(TERRITORIOS.filter((t) => !t.mapeado).length)}
            rotulo={`territórios de 2027 a mapear (${TERRITORIOS.filter((t) => !t.mapeado)
              .map((t) => t.uf)
              .join(", ")})`}
          />
        </section>

        {vencidos.length > 0 && (
          <section className="flex items-start gap-3 rounded-folha border border-urgente bg-urgente-claro p-4 text-sm text-tinta">
            <IconeAlerta className="mt-0.5 size-5 shrink-0 text-urgente" />
            <p className="text-pretty">
              <strong>Reemitir:</strong> {vencidos.map((d) => `${d.nome} (venceu em ${dataBr(d.validoAte!)})`).join("; ")}.
            </p>
          </section>
        )}

        <section className="grid gap-3">
          <header className="grid gap-1">
            <h2 className="text-lg font-bold text-azul">Gargalos: documentos que mais travam</h2>
            <p className="text-sm text-suave">Resolver um destes destrava vários registros de uma vez.</p>
          </header>
          <ol className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {travas.map((g) => (
              <li key={g.doc.id} className="grid content-start gap-1 rounded-folha border border-linha bg-superficie p-4">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-sm font-bold text-tinta">{g.doc.nome}</span>
                  <span className="shrink-0 rounded-full bg-chip px-2 py-0.5 text-[11px] font-bold text-suave">
                    {ESTADOS[g.estado].nome}
                  </span>
                </div>
                <span className="text-2xl font-extrabold tabular-nums text-magenta">{g.usos.length}</span>
                <span className="text-xs text-suave">registros exigem</span>
                {g.doc.nota && <p className="pt-1 text-xs text-suave text-pretty">{g.doc.nota}</p>}
              </li>
            ))}
          </ol>
        </section>

        <PainelRepositorio hojeIso={hojeIso} />
      </main>
    </>
  );
}

function Numero({ valor, rotulo }: { valor: string; rotulo: string }) {
  return (
    <div className="grid gap-1 rounded-folha border border-linha bg-superficie p-4">
      <span className="text-2xl font-extrabold tabular-nums text-azul">{valor}</span>
      <span className="text-xs text-suave text-pretty">{rotulo}</span>
    </div>
  );
}
