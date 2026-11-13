"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Sala, Equipamento } from "@/types/inventario";
import EquipamentoCard from "./EquipamentoCard";
import { X, Plus, Archive } from "lucide-react";

interface Props {
    sala: Sala;
    inventarioId: number;
    somenteLeitura: boolean;
    onClose: () => void;
    onAtualizado: () => Promise<void>;
}

export default function ModalSala({
    sala,
    inventarioId,
    somenteLeitura,
    onClose,
    onAtualizado,
}: Props) {
    const [equipamentos, setEquipamentos] = useState<Equipamento[]>(
        sala.equipamentos ?? []
    );

    const [recolhida, setRecolhida] = useState(sala.recolhida);

    const [formAberto, setFormAberto] = useState(false);
    const [numeroPatrimonio, setNumeroPatrimonio] = useState("");
    const [nomeEquipamento, setNomeEquipamento] = useState("");

    const [modalRecolher, setModalRecolher] = useState(false);
    const [senha, setSenha] = useState("");

    const [carregando, setCarregando] = useState(false);
    const [erro, setErro] = useState("");

    useEffect(() => {
        const scrollAnterior = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        return () => {
            document.body.style.overflow = scrollAnterior;
        };
    }, []);

    useEffect(() => {
        function fecharComEsc(event: KeyboardEvent) {
            if (event.key === "Escape" && !carregando) {
                if (modalRecolher) {
                    setModalRecolher(false);
                } else {
                    onClose();
                }
            }
        }

        document.addEventListener("keydown", fecharComEsc);

        return () => {
            document.removeEventListener("keydown", fecharComEsc);
        };
    }, [onClose, carregando, modalRecolher]);

    async function sincronizar() {
        await onAtualizado();
    }

    async function atualizarEquipamento(
        equipamentoAtualizado: Equipamento
    ) {
        setEquipamentos((anteriores) =>
            anteriores.map((equipamento) =>
                equipamento.id === equipamentoAtualizado.id
                    ? equipamentoAtualizado
                    : equipamento
            )
        );

        await sincronizar();
    }

    async function excluirEquipamento(id: number) {
        setEquipamentos((anteriores) =>
            anteriores.filter((equipamento) => equipamento.id !== id)
        );

        await sincronizar();
    }

    async function cadastrarEquipamento(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setErro("");

        if (!numeroPatrimonio.trim() || !nomeEquipamento.trim()) {
            setErro("Preencha o número do patrimônio e o nome do equipamento.");
            return;
        }

        try {
            setCarregando(true);

            const resposta = await fetch("/api/registros", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    inventario_id: inventarioId,
                    sala_id: sala.id,
                    equipamentos: [
                        {
                            numero_patrimonio: numeroPatrimonio.trim(),
                            nome_equipamento: nomeEquipamento.trim(),
                        },
                    ],
                }),
            });

            const dados = await resposta.json();

            if (!resposta.ok) {
                throw new Error(
                    dados.erro || "Não foi possível cadastrar o equipamento."
                );
            }

            setEquipamentos((anteriores) => [
                ...anteriores,
                ...dados.registros,
            ]);

            setNumeroPatrimonio("");
            setNomeEquipamento("");
            setFormAberto(false);

            await sincronizar();
        } catch (error) {
            setErro(
                error instanceof Error
                    ? error.message
                    : "Erro inesperado ao cadastrar equipamento."
            );
        } finally {
            setCarregando(false);
        }
    }

    async function recolherSala(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setErro("");

        if (!senha.trim()) {
            setErro("Informe a senha administrativa.");
            return;
        }

        try {
            setCarregando(true);

            const resposta = await fetch(`/api/salas/${sala.id}`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    recolhida: true,
                    senha,
                    inventario_id: inventarioId,
                }),
            });

            const dados = await resposta.json();

            if (!resposta.ok) {
                throw new Error(
                    dados.erro || "Não foi possível recolher a sala."
                );
            }

            setRecolhida(true);
            setModalRecolher(false);
            setSenha("");

            await sincronizar();
        } catch (error) {
            setErro(
                error instanceof Error
                    ? error.message
                    : "Erro inesperado ao recolher sala."
            );
        } finally {
            setCarregando(false);
        }
    }

    return (
        <div
            className="modal-sala-overlay"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget && !carregando) {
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
                        disabled={carregando}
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

                    {recolhida && (
                        <span className="sala-recolhida">Sala recolhida</span>
                    )}
                </div>

                <div className="modal-sala-conteudo">
                    <div className="modal-sala-secao-titulo">
                        <h3>Equipamentos</h3>

                        {!somenteLeitura && !recolhida && (
                            <button
                                type="button"
                                className="btn-novo-equipamento"
                                onClick={() => {
                                    setErro("");
                                    setFormAberto((aberto) => !aberto);
                                }}
                            >
                                <Plus size={17} strokeWidth={2.5} />
                                Novo equipamento
                            </button>
                        )}

                        {somenteLeitura && <span>Somente consulta</span>}
                    </div>

                    {formAberto && (
                        <form
                            className="form-novo-equipamento"
                            onSubmit={cadastrarEquipamento}
                        >
                            <div>
                                <label htmlFor="novo-numero-patrimonio">
                                    Número do patrimônio
                                </label>

                                <input
                                    id="novo-numero-patrimonio"
                                    type="text"
                                    maxLength={80}
                                    value={numeroPatrimonio}
                                    onChange={(event) =>
                                        setNumeroPatrimonio(event.target.value)
                                    }
                                    placeholder="Ex.: 123456"
                                    required
                                    disabled={carregando}
                                />
                            </div>

                            <div>
                                <label htmlFor="novo-nome-equipamento">
                                    Nome do equipamento
                                </label>

                                <input
                                    id="novo-nome-equipamento"
                                    type="text"
                                    maxLength={120}
                                    value={nomeEquipamento}
                                    onChange={(event) =>
                                        setNomeEquipamento(event.target.value)
                                    }
                                    placeholder="Ex.: Computador"
                                    required
                                    disabled={carregando}
                                />
                            </div>

                            {erro && (
                                <div className="form-novo-equipamento-erro" role="alert">
                                    {erro}
                                </div>
                            )}

                            <div className="form-novo-equipamento-acoes">
                                <button
                                    type="button"
                                    className="btn-cancelar-novo-equipamento"
                                    onClick={() => {
                                        setFormAberto(false);
                                        setErro("");
                                    }}
                                    disabled={carregando}
                                >
                                    Cancelar
                                </button>

                                <button
                                    type="submit"
                                    className="btn-salvar-novo-equipamento"
                                    disabled={carregando}
                                >
                                    {carregando ? "Cadastrando..." : "Cadastrar"}
                                </button>
                            </div>
                        </form>
                    )}

                    {erro && !formAberto && (
                        <div className="form-novo-equipamento-erro" role="alert">
                            {erro}
                        </div>
                    )}

                    {equipamentos.length > 0 ? (
                        <div className="modal-sala-lista">
                            {equipamentos.map((equipamento) => (
                                <EquipamentoCard
                                    key={equipamento.id}
                                    equipamento={equipamento}
                                    somenteLeitura={somenteLeitura || recolhida}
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

                {!somenteLeitura && !recolhida && (
                    <div className="modal-sala-recolher">
                        {!modalRecolher ? (
                            <button
                                type="button"
                                className="btn-recolher-sala"
                                onClick={() => {
                                    setErro("");
                                    setModalRecolher(true);
                                }}
                            >
                                <Archive size={17} />
                                Recolher sala
                            </button>
                        ) : (
                            <form onSubmit={recolherSala} className="form-recolher-sala">
                                <p>
                                    Confirme o recolhimento desta sala informando a senha
                                    administrativa.
                                </p>

                                <label htmlFor="senha-recolher-sala">
                                    Senha administrativa
                                </label>

                                <input
                                    id="senha-recolher-sala"
                                    type="password"
                                    value={senha}
                                    onChange={(event) => setSenha(event.target.value)}
                                    autoComplete="current-password"
                                    required
                                    disabled={carregando}
                                />

                                {erro && (
                                    <div className="form-novo-equipamento-erro" role="alert">
                                        {erro}
                                    </div>
                                )}

                                <div className="form-novo-equipamento-acoes">
                                    <button
                                        type="button"
                                        className="btn-cancelar-novo-equipamento"
                                        onClick={() => {
                                            setModalRecolher(false);
                                            setSenha("");
                                            setErro("");
                                        }}
                                        disabled={carregando}
                                    >
                                        Cancelar
                                    </button>

                                    <button
                                        type="submit"
                                        className="btn-recolher-confirmar"
                                        disabled={carregando}
                                    >
                                        {carregando ? "Recolhendo..." : "Confirmar recolhimento"}
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>
                )}

                <footer className="modal-sala-footer">
                    <button
                        type="button"
                        className="btn-modal-fechar"
                        onClick={onClose}
                        disabled={carregando}
                    >
                        Fechar
                    </button>
                </footer>
            </section>
        </div>
    );
}
