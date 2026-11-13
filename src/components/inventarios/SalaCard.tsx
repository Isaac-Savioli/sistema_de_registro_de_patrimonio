
"use client";

import { useState } from "react";
import { Sala } from "@/types/inventario";
import ModalSala from "./ModalSala";
import { ArrowRight } from "lucide-react";

interface Props {
    sala: Sala;
    somenteLeitura: boolean;
}

export default function SalaCard({ sala, somenteLeitura }: Props) {
    const [modalAberto, setModalAberto] = useState(false);

    return (
        <>
            <article className="sala-card">
                <div className="sala-card-header">
                    <div className="sala-informacoes">
                        <h3>{sala.nome}</h3>

                        <span>
                            {sala.total_equipamentos ?? sala.equipamentos?.length ?? 0}{" "}
                            {(sala.total_equipamentos ?? sala.equipamentos?.length ?? 0) === 1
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
                    somenteLeitura={somenteLeitura}
                    onClose={() => setModalAberto(false)}
                />
            )}
        </>
    );
}
