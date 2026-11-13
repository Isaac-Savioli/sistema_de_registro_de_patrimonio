
import { Inventario } from "@/types/inventario";

interface Props {
    inventario: Inventario;
}

export default function InventarioHeader({ inventario }: Props) {
    const finalizado = inventario.status === "finalizado";

    const formatarData = (data: string | null) => {
        if (!data) return "Não finalizado";

        return new Date(data).toLocaleDateString("pt-BR");
    };

    return (
        <header className="inventario-header">
            <div className="inventario-header-top">
                <div>
                    <span className="inventario-identificador">
                        INVENTÁRIO #{inventario.id}
                    </span>

                    <h1>{inventario.nome}</h1>

                    <p>
                        {inventario.descricao || "Nenhuma descrição informada."}
                    </p>
                </div>

                <span
                    className={`inventario-status ${finalizado ? "finalizado" : "em-andamento"
                        }`}
                >
                    {finalizado ? "Finalizado" : "Em andamento"}
                </span>
            </div>

            <div className="inventario-datas">
                <span>
                    Criado em: <strong>{formatarData(inventario.data_criacao)}</strong>
                </span>

                {finalizado && (
                    <span>
                        Finalizado em:{" "}
                        <strong>{formatarData(inventario.data_finalizacao)}</strong>
                    </span>
                )}
            </div>
        </header>
    );
}
