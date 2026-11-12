
import { Equipamento } from "../../types/inventario";

interface Props {
  equipamento: Equipamento;
  somenteLeitura: boolean;
}

export default function EquipamentoCard({
  equipamento,
  somenteLeitura,
}: Props) {
  return (
    <article className="equipamento-card">
      <div className="equipamento-informacoes">
        <strong>{equipamento.nome_equipamento}</strong>

        <span>
          Patrimônio: {equipamento.numero_patrimonio}
        </span>
      </div>

      {!somenteLeitura && (
        <div className="equipamento-acoes">
          <button
            type="button"
            title="Editar equipamento"
            aria-label="Editar equipamento"
            disabled
          >
            ✎
          </button>

          <button
            type="button"
            title="Excluir equipamento"
            aria-label="Excluir equipamento"
            disabled
          >
            ×
          </button>
        </div>
      )}
    </article>
  );
}
