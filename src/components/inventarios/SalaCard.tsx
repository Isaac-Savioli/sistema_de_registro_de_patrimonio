import { ChevronRight } from "lucide-react";
import { plural } from "@/lib/formatacao";
import type { Sala } from "@/types/inventario";

interface Props {
  sala: Sala;
  onAbrir: () => void;
}

export default function SalaCard({ sala, onAbrir }: Props) {
  return (
    <button
      type="button"
      className={`sala-card${sala.recolhida ? " recolhida" : ""}`}
      onClick={onAbrir}
    >
      <span className="sala-card-info">
        <span className="sala-card-nome">{sala.nome}</span>
        <span className="sala-card-detalhe">
          {plural(sala.total_equipamentos, "equipamento", "equipamentos")}
        </span>
      </span>

      <span className={`selo ${sala.recolhida ? "selo-sucesso" : "selo-neutro"}`}>
        {sala.recolhida ? "Recolhida" : "Pendente"}
      </span>

      <ChevronRight size={18} className="sala-card-seta" aria-hidden />
    </button>
  );
}
