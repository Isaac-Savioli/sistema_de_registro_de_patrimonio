"use client";

import { useEffect, useState } from "react";
import { Sala, Equipamento } from "@/types/inventario";
import EquipamentoCard from "./EquipamentoCard";
import { X } from "lucide-react";

interface Props {
    sala: Sala;
    somenteLeitura: boolean;
    onClose: () => void;
}

export default function ModalSala({
    sala,
    somenteLeitura,
    onClose,
}: Props) {
    const [equipamentos, setEquipamentos] = useState<Equipamento[]>(
        sala.equipamentos ?? []
    );

    useEffect(() => {
        const scrollAnterior = document.body.style.overflow;

        document.body.style.overflow = "hidden";

        return () => {
            document.body.style.overflow = scrollAnterior;
        };
    }, []);

    useEffect(() => {
        function fecharComEsc(event: KeyboardEvent) {
            if (event.key === "Escape") {
                onClose();
            }
        }

        document.addEventListener("keydown", fecharComEsc);

        return () => {
            document.removeEventListener("keydown", fecharComEsc);
        };
    }, [onClose]);

    function atualizarEquipamento(equipamentoAtualizado: Equipamento) {
        setEquipamentos((anteriores) =>
            anteriores.map((equipamento) =>
                equipamento.id === equipamentoAtualizado.id
                    ? equipamentoAtualizado
                    : equipamento
            )
        );
    }

    function excluirEquipamento(id: number) {
    setEquipamentos((anteriores) =>
        anteriores.filter((equipamento) => equipamento.id !== id)
    );
}

    return (
        <div
            className="modal-sala-overlay"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) {
                    onClose();
                }
            }}
        >
            <section
                className="modal-sala"
                role="dialog"
                aria-modal="true"
                aria-labelledby="modal-sala-titulo"
            >
                <header className="modal-sala-header">
                    <div>
                        <span className="modal-sala-identificador">
                            DETALHES DA SALA
                        </span>

                        <h2 id="modal-sala-titulo">{sala.nome}</h2>

                        <p>
                            Prédio {sala.predio} ·{" "}
                            {sala.andar === 0 ? "Térreo" : `${sala.andar}º andar`}
                        </p>
                    </div>

                    <button
                        type="button"
                        className="modal-sala-fechar"
                        onClick={onClose}
                        aria-label="Fechar modal"
                    >
                        <X size={18} />
                    </button>
                </header>

                <div className="modal-sala-resumo">
                    <div>
                        <span>Equipamentos cadastrados</span>
                        <strong>{equipamentos.length}</strong>
                    </div>

                    {sala.recolhida && (
                        <span className="sala-recolhida">Sala recolhida</span>
                    )}
                </div>

                <div className="modal-sala-conteudo">
                    <div className="modal-sala-secao-titulo">
                        <h3>Equipamentos</h3>
                        <span>
                            {somenteLeitura
                                ? "Somente consulta"
                                : "Gerenciar equipamentos"}
                        </span>
                    </div>

                    {equipamentos.length > 0 ? (
                        <div className="modal-sala-lista">
                            {equipamentos.map((equipamento) => (
                                <EquipamentoCard
                                    key={equipamento.id}
                                    equipamento={equipamento}
                                    somenteLeitura={somenteLeitura}
                                    onAtualizado={atualizarEquipamento}
                                    onExcluido={excluirEquipamento}
                                />
                            ))}
                        </div>
                    ) : (
                        <div className="modal-sala-vazio">
                            <p>Nenhum equipamento cadastrado nesta sala.</p>
                        </div>
                    )}
                </div>

                <footer className="modal-sala-footer">
                    <button
                        type="button"
                        className="btn-modal-fechar"
                        onClick={onClose}
                    >
                        Fechar
                    </button>
                </footer>
            </section>
        </div>
    );
}
