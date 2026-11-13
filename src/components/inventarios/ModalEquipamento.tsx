
"use client";

import { useState } from "react";
import { Equipamento } from "@/types/inventario";
import { X, LoaderCircle, CheckCircle2, XCircleIcon} from "lucide-react";

interface Props {
    equipamento: Equipamento;
    onClose: () => void;
    onSave: (equipamento: Equipamento) => void;
}

type StatusSalvamento = "idle" | "loading" | "success" | "error";

export default function ModalEquipamento({
    equipamento,
    onClose,
    onSave,
}: Props) {
    const [nome, setNome] = useState(equipamento.nome_equipamento);
    const [patrimonio, setPatrimonio] = useState(
        equipamento.numero_patrimonio
    );
    const [senha, setSenha] = useState("");
    const [carregando, setCarregando] = useState(false);
    const [erro, setErro] = useState("");
    const [status, setStatus] = useState<StatusSalvamento>("idle");

    async function salvar() {
        setErro("");

        if (!nome.trim() || !patrimonio.trim() || !senha.trim()) {
            setErro("Preencha todos os campos.");
            return;
        }

        try {
            setCarregando(true);
            setStatus("loading");

            const resposta = await fetch(`/api/registros/${equipamento.id}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    nome_equipamento: nome.trim(),
                    numero_patrimonio: patrimonio.trim(),
                    senha,
                }),
            });

            const dados = await resposta.json();

            if (!resposta.ok) {
                throw new Error(
                    dados.erro || "Não foi possível atualizar o equipamento."
                );
            }

            // Exibe a confirmação de sucesso.
            setStatus("success");

            // Mantém a confirmação visível por 1 segundo.
            await new Promise((resolve) => setTimeout(resolve, 1000));

            onSave({
                ...equipamento,
                nome_equipamento: nome.trim(),
                numero_patrimonio: patrimonio.trim(),
                atualizado_em: new Date().toISOString(),
            });

        } catch (error) {
            setErro(
                error instanceof Error
                    ? error.message
                    : "Ocorreu um erro inesperado."
            );
            setStatus("error");

            // Mantém o popup de erro visível por 3 segundos.
            await new Promise((resolve) => setTimeout(resolve, 3000));

            setStatus("idle");
        } finally {
            setCarregando(false);
        }
    }

    return (
        <div
            className="modal-sala-overlay modal-equipamento-overlay"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget && !carregando) {
                    onClose();
                }
            }}
        >
            <section
                className="modal-equipamento"
                role="dialog"
                aria-modal="true"
                aria-labelledby="modal-equipamento-titulo"
            >
                <header className="modal-equipamento-header">
                    <div>
                        <span className="modal-sala-identificador">
                            GERENCIAMENTO DE PATRIMÔNIO
                        </span>

                        <h2 id="modal-equipamento-titulo">
                            Editar equipamento
                        </h2>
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

                <div className="modal-equipamento-form">
                    <label htmlFor="nome-equipamento">
                        Nome do equipamento
                    </label>

                    <input
                        id="nome-equipamento"
                        type="text"
                        maxLength={120}
                        value={nome}
                        onChange={(event) => setNome(event.target.value)}
                        placeholder="Ex.: Computador Dell"
                        disabled={carregando}
                    />

                    <label htmlFor="numero-patrimonio">
                        Número de patrimônio
                    </label>

                    <input
                        id="numero-patrimonio"
                        type="text"
                        maxLength={80}
                        value={patrimonio}
                        onChange={(event) => setPatrimonio(event.target.value)}
                        placeholder="Ex.: PAT-001"
                        disabled={carregando}
                    />

                    <label htmlFor="senha-administrativa">
                        Senha administrativa
                    </label>

                    <input
                        id="senha-administrativa"
                        type="password"
                        value={senha}
                        onChange={(event) => setSenha(event.target.value)}
                        placeholder="Digite a senha administrativa"
                        autoComplete="current-password"
                        disabled={carregando}
                    />

                    {erro && (
                        <div className="modal-equipamento-erro" role="alert">
                            {erro}
                        </div>
                    )}
                </div>

                <footer className="modal-equipamento-footer">
                    <button
                        type="button"
                        className="btn-modal-cancelar"
                        onClick={onClose}
                        disabled={carregando}
                    >
                        Cancelar
                    </button>

                    <button
                        type="button"
                        className="btn-modal-salvar"
                        onClick={salvar}
                        disabled={carregando}
                    >
                        {carregando ? "Salvando..." : "Salvar alterações"}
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
    );
}
