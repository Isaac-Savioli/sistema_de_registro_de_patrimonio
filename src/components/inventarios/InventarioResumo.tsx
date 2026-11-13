
import { Inventario } from "@/types/inventario";

interface Props {
  inventario: Inventario;
}

export default function InventarioResumo({ inventario }: Props) {
  const indicadores = [
    {
      titulo: "Equipamentos cadastrados",
      valor: inventario.total_equipamentos,
    },
    {
      titulo: "Salas utilizadas",
      valor: inventario.total_salas_utilizadas,
    },
    {
      titulo: "Total de salas",
      valor: inventario.total_salas,
    },
    {
      titulo: "Salas recolhidas",
      valor: inventario.total_salas_recolhidas,
    },
  ];

  return (
    <section className="inventario-resumo">
      {indicadores.map((item) => (
        <article className="resumo-card" key={item.titulo}>
          <span>{item.titulo}</span>
          <strong>{item.valor ?? 0}</strong>
        </article>
      ))}
    </section>
  );
}
