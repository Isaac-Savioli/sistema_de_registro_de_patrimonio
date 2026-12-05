import Link from "next/link";
import { ArrowRight } from "lucide-react";
import Progresso from "@/components/ui/Progresso";
import { codigoInventario, formatarData } from "@/lib/formatacao";
import type { InventarioResumo } from "@/types/inventario";

export default function InventarioCard({ inventario }: { inventario: InventarioResumo }) {
  const emAndamento = inventario.status === "em_andamento";

  return (
    <Link href={`/inventarios/${inventario.id}`} className="inventario-card">
      <div className="inventario-card-topo">
        <span className="sobretitulo">Inventário {codigoInventario(inventario.id)}</span>
        <span className={`selo ${emAndamento ? "selo-sucesso" : "selo-neutro"}`}>
          {emAndamento ? "Em andamento" : "Finalizado"}
        </span>
      </div>

      <h3 className="inventario-card-titulo">{inventario.nome}</h3>

      {inventario.descricao && (
        <p className="inventario-card-descricao">{inventario.descricao}</p>
      )}

      <div className="inventario-card-progresso">
        <div className="inventario-card-progresso-rotulo">
          <span>Salas recolhidas</span>
          <strong>
            {inventario.total_salas_recolhidas} de {inventario.total_salas}
          </strong>
        </div>
        <Progresso
          valor={inventario.total_salas_recolhidas}
          total={inventario.total_salas}
          rotulo={`Salas recolhidas em ${inventario.nome}`}
        />
      </div>

      <dl className="inventario-card-numeros">
        <div>
          <dt>Equipamentos</dt>
          <dd>{inventario.total_equipamentos}</dd>
        </div>
        <div>
          <dt>Salas com equipamentos</dt>
          <dd>{inventario.total_salas_utilizadas}</dd>
        </div>
      </dl>

      <div className="inventario-card-rodape">
        <span className="meta">
          {emAndamento
            ? `Criado em ${formatarData(inventario.data_criacao)}`
            : `Fechado em ${formatarData(inventario.data_finalizacao)}`}
        </span>
        <span className="inventario-card-acao">
          {emAndamento ? "Continuar" : "Visualizar"}
          <ArrowRight size={16} aria-hidden />
        </span>
      </div>
    </Link>
  );
}
