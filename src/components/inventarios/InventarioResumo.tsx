import Progresso from "@/components/ui/Progresso";
import { percentual } from "@/lib/formatacao";
import type { Inventario } from "@/types/inventario";

interface Props {
  inventario: Inventario;
}

export default function InventarioResumo({ inventario }: Props) {
  const {
    total_salas: total,
    total_salas_recolhidas: recolhidas,
    total_equipamentos,
    total_salas_utilizadas,
  } = inventario;

  return (
    <section className="metricas" aria-label="Resumo do inventário">
      <article className="metrica metrica-destaque">
        <span className="metrica-rotulo">Salas recolhidas</span>
        <p className="metrica-valor">
          {recolhidas}
          <span className="metrica-total"> de {total}</span>
        </p>
        <Progresso valor={recolhidas} total={total} rotulo="Progresso do recolhimento" />
        <span className="metrica-detalhe">
          {percentual(recolhidas, total)}% concluído
        </span>
      </article>

      <article className="metrica">
        <span className="metrica-rotulo">Equipamentos cadastrados</span>
        <p className="metrica-valor">{total_equipamentos}</p>
      </article>

      <article className="metrica">
        <span className="metrica-rotulo">Salas com equipamentos</span>
        <p className="metrica-valor">{total_salas_utilizadas}</p>
      </article>

      <article className="metrica">
        <span className="metrica-rotulo">Salas pendentes</span>
        <p className="metrica-valor">{total - recolhidas}</p>
      </article>
    </section>
  );
}
