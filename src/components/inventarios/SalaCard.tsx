
"use client";

import { useState } from "react";
import { Sala } from "@/types/inventario";
import ModalSala from "./ModalSala";
import { ArrowRight } from "lucide-react";

interface Props {
    sala: Sala;
    inventarioId: number;
    somenteLeitura: boolean;
    onAtualizado: () => Promise<void>;
}

export default function SalaCard({
    sala,
    inventarioId,
    somenteLeitura,
    onAtualizado,
}: Props) {
    const [modalAberto, setModalAberto] = useState(false);

    const totalEquipamentos =
        sala.total_equipamentos ?? sala.equipamentos?.length ?? 0;

    return (
        <>
            <article className="sala-card">
                <div className="sala-card-header">
                    <div className="sala-informacoes">
                        <h3>{sala.nome}</h3>

                        <span>
                            {totalEquipamentos}{" "}
                            {totalEquipamentos === 1
                                ? "equipamento"
                                : "equipamentos"}
                        </span>
                    </div>

                    <div className="sala-header-acoes">
                        {sala.recolhida && (
                            <span className="sala-recolhida">Recolhida</span>
                        )}

                        <button
                            type="button"
                            className="btn-ver-sala"
                            onClick={() => setModalAberto(true)}
                        >
                            Ver Sala <ArrowRight size={16} strokeWidth={2} />
                        </button>
                    </div>
                </div>
            </article>

            {modalAberto && (
                <ModalSala
                    sala={sala}
                    inventarioId={inventarioId}
                    somenteLeitura={somenteLeitura}
                    onClose={() => setModalAberto(false)}
                    onAtualizado={onAtualizado}
                />
            )}
        </>
    );
}
