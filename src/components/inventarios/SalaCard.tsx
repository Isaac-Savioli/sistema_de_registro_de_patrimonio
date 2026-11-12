
import { Sala } from "../../types/inventario";
import EquipamentoCard from "./EquipamentoCard";

interface Props {
  sala: Sala;
  somenteLeitura: boolean;
}

export default function SalaCard({ sala, somenteLeitura }: Props) {
  return (
    <article className="sala-card">
      <div className="sala-card-header">
        <div>
          <h3>{sala.nome}</h3>

          <span>
            {sala.total_equipamentos}{" "}
            {sala.total_equipamentos === 1
              ? "equipamento"
              : "equipamentos"}
          </span>
        </div>

        {sala.recolhida && (
          <span className="sala-recolhida">Recolhida</span>
        )}
      </div>

      <div className="sala-equipamentos">
        {sala.equipamentos?.length > 0 ? (
          sala.equipamentos.map((equipamento) => (
            <EquipamentoCard
              key={equipamento.id}
              equipamento={equipamento}
              somenteLeitura={somenteLeitura}
            />
          ))
        ) : (
          <p className="sala-vazia">
            Nenhum equipamento cadastrado nesta sala.
          </p>
        )}
      </div>
    </article>
  );
}
