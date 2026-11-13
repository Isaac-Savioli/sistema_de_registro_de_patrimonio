"use client";

import { useState } from "react";
import { Equipamento } from "@/types/inventario";
import ModalEquipamento from "./ModalEquipamento";
import { Pencil, Trash2, X, LoaderCircle, CheckCircle2, XCircleIcon } from "lucide-react";
import "@/app/globals.css";

interface Props {
    equipamento: Equipamento;
    somenteLeitura: boolean;
    onAtualizado: (equipamento: Equipamento) => void;
    onExcluido: (id: number) => void;
}

type StatusSalvamento = "idle" | "loading" | "success" | "error";

export default function EquipamentoCard({
    equipamento,
    somenteLeitura,
    onAtualizado,
    onExcluido,
}: Props) {
    const [modalAberto, setModalAberto] = useState(false);
    const [confirmacaoAberta, setConfirmacaoAberta] = useState(false);
    const [senha, setSenha] = useState("");
    const [erro, setErro] = useState("");
    const [carregando, setCarregando] = useState(false);
    const [status, setStatus] = useState<StatusSalvamento>("idle");


    function atualizarEquipamento(equipamentoAtualizado: Equipamento) {
        onAtualizado(equipamentoAtualizado);
        setModalAberto(false);
    }

    async function excluirEquipamento() {
        if (!senha.trim()) {
            setErro("Informe a senha administrativa.");
            return;
        }

        try {
            setStatus("loading");
            setCarregando(true);
            setErro("");

            const resposta = await fetch(
                `/api/registros/${equipamento.id}`,
                {
                    method: "DELETE",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({ senha }),
                }
            );

            const dados = await resposta.json();

            if (!resposta.ok) {
                throw new Error(
                    dados.erro || "Não foi possível excluir o equipamento."
                );
            }

            onExcluido(equipamento.id);
            setConfirmacaoAberta(false);
            setSenha("");
        } catch (error) {
            setErro(
                error instanceof Error
                    ? error.message
                    : "Ocorreu um erro ao excluir o equipamento."
            );
            setStatus("error");

            // Mantém o popup de erro visível por 3 segundos.
            await new Promise((resolve) => setTimeout(resolve, 3000));

            setStatus("idle");
        } finally {
            setCarregando(false);
            setStatus("idle");
        }
    }

    function fecharConfirmacao() {
        if (carregando) return;

        setConfirmacaoAberta(false);
        setSenha("");
        setErro("");
    }

    return (
        <>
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
                            onClick={() => setModalAberto(true)}
                        >
                            <Pencil size={16} strokeWidth={2} />
                        </button>

                        <button
                            type="button"
                            title="Excluir equipamento"
                            aria-label="Excluir equipamento"
                            onClick={() => setConfirmacaoAberta(true)}
                        >
                            <Trash2 size={16} strokeWidth={2} />
                        </button>
                    </div>
                )}
            </article>

            {modalAberto && (
                <ModalEquipamento
                    equipamento={equipamento}
                    onClose={() => setModalAberto(false)}
                    onSave={atualizarEquipamento}
                />
            )}

            {confirmacaoAberta && (
                <div
                    className="modal-sala-overlay modal-exclusao-overlay"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            fecharConfirmacao();
                        }
                    }}
                >
                    <section
                        className="modal-exclusao"
                        role="alertdialog"
                        aria-modal="true"
                        aria-labelledby="modal-exclusao-titulo"
                    >
                        <header className="modal-exclusao-header">
                            <div>
                                <span>CONFIRMAÇÃO DE EXCLUSÃO</span>
                                <h2 id="modal-exclusao-titulo">
                                    Excluir equipamento?
                                </h2>
                            </div>

                            <button
                                type="button"
                                onClick={fecharConfirmacao}
                                disabled={carregando}
                                aria-label="Fechar modal"
                            >
                                <X size={18} />
                            </button>
                        </header>

                        <div className="modal-exclusao-conteudo">
                            <p>
                                Você está prestes a excluir o seguinte
                                equipamento:
                            </p>

                            <div className="modal-exclusao-equipamento">
                                <strong>
                                    {equipamento.nome_equipamento}
                                </strong>
                                <span>
                                    Patrimônio: {equipamento.numero_patrimonio}
                                </span>
                            </div>

                            <p>
                                Essa ação não poderá ser desfeita. Para
                                continuar, informe a senha administrativa.
                            </p>

                            <label htmlFor={`senha-exclusao-${equipamento.id}`}>
                                Senha administrativa
                            </label>

                            <input
                                id={`senha-exclusao-${equipamento.id}`}
                                type="password"
                                value={senha}
                                onChange={(event) => setSenha(event.target.value)}
                                placeholder="Digite a senha"
                                disabled={carregando}
                                autoFocus
                            />

                            {erro && (
                                <div className="modal-exclusao-erro">
                                    {erro}
                                </div>
                            )}
                        </div>

                        <footer className="modal-exclusao-footer">
                            <button
                                type="button"
                                className="btn-exclusao-cancelar"
                                onClick={fecharConfirmacao}
                                disabled={carregando}
                            >
                                Cancelar
                            </button>

                            <button
                                type="button"
                                className="btn-exclusao-confirmar"
                                onClick={excluirEquipamento}
                                disabled={carregando}
                            >
                                {carregando ? "Excluindo..." : "Excluir equipamento"}
                            </button>
                        </footer>
                        {/* Popup de feedback */}
                        {status !== "idle" && (
                            <div
                                className={`popup-salvamento popup-${status}`}
                                role={status === "error" ? "alert" : "status"}
                                aria-live={status === "error" ? "assertive" : "polite"}
                            >
                                {status === "loading" && (
                                    <>
                                        <LoaderCircle
                                            className="popup-spinner"
                                            size={22}
                                        />
                                        <span>Salvando alterações...</span>
                                    </>
                                )}

                                {status === "success" && (
                                    <>
                                        <CheckCircle2 size={22} />
                                        <span>Alterações salvas com sucesso!</span>
                                    </>
                                )}

                                {status === "error" && (
                                    <>
                                        <XCircleIcon size={22} />
                                        <span>Não foi possível salvar as alterações.</span>
                                    </>
                                )}
                            </div>
                        )}
                    </section>
                </div>
            )}
        </>
    );
}