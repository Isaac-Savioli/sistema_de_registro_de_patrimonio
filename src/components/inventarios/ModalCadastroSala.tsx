
"use client";

import { useState } from "react";
import { X } from "lucide-react";

interface Props {
    inventarioId: number;
    onClose: () => void;
    onSave: () => Promise<void>;
}

export default function ModalCadastroSala({
    inventarioId,
    onClose,
    onSave,
}: Props) {
    const [nome, setNome] = useState("");
    const [predio, setPredio] = useState("1");
    const [andar, setAndar] = useState("0");
    const [carregando, setCarregando] = useState(false);
    const [erro, setErro] = useState("");

    async function cadastrarSala(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setErro("");

        if (!nome.trim()) {
            setErro("Informe o nome da sala.");
            return;
        }

        const numeroPredio = Number(predio);
        const numeroAndar = Number(andar);

        if (
            !Number.isSafeInteger(numeroPredio) ||
            numeroPredio < 1 ||
            !Number.isSafeInteger(numeroAndar) ||
            numeroAndar < 0
        ) {
            setErro("Informe um prédio e um andar válidos.");
            return;
        }

        try {
            setCarregando(true);

            const resposta = await fetch("/api/salas", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    nome: nome.trim(),
                    predio: numeroPredio,
                    andar: numeroAndar,
                    inventario_id: inventarioId,
                }),
            });

            const dados = await resposta.json();

            if (!resposta.ok) {
                throw new Error(dados.erro || "Não foi possível cadastrar a sala.");
            }

            await onSave();
            onClose();
        } catch (error) {
            setErro(
                error instanceof Error
                    ? error.message
                    : "Erro inesperado ao cadastrar a sala."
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
                className="modal-cadastro-sala"
                role="dialog"
                aria-modal="true"
                aria-labelledby="titulo-cadastro-sala"
            >
                <header className="modal-cadastro-sala-header">
                    <div>
                        <span className="modal-sala-identificador">
                            NOVA SALA
                        </span>
                        <h2 id="titulo-cadastro-sala">Adicionar sala</h2>
                        <p>Informe os dados para cadastrar uma nova sala.</p>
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

                <form onSubmit={cadastrarSala}>
                    <div className="modal-cadastro-sala-conteudo">
                        <label htmlFor="nome-sala">Nome da sala</label>
                        <input
                            id="nome-sala"
                            type="text"
                            value={nome}
                            onChange={(event) => setNome(event.target.value)}
                            placeholder="Ex.: Laboratório de Informática"
                            maxLength={120}
                            required
                            disabled={carregando}
                        />

                        <div className="modal-cadastro-sala-grid">
                            <div>
                                <label htmlFor="predio-sala">Prédio</label>
                                <select
                                    id="predio-sala"
                                    value={predio}
                                    onChange={(event) => setPredio(event.target.value)}
                                    required
                                    disabled={carregando}
                                >
                                    <option value="1">Prédio 1</option>
                                    <option value="2">Prédio 2</option>
                                </select>
                            </div>

                            <div>
                                <label htmlFor="andar-sala">Andar</label>
                                <select
                                    id="andar-sala"
                                    value={andar}
                                    onChange={(event) => setAndar(event.target.value)}
                                    required
                                    disabled={carregando}
                                >
                                    <option value="0">Térreo</option>
                                    <option value="1">1º andar</option>
                                </select>
                            </div>
                        </div>

                        {erro && (
                            <div className="modal-cadastro-sala-erro" role="alert">
                                {erro}
                            </div>
                        )}
                    </div>

                    <footer className="modal-cadastro-sala-footer">
                        <button
                            type="button"
                            className="btn-cadastro-sala-cancelar"
                            onClick={onClose}
                            disabled={carregando}
                        >
                            Cancelar
                        </button>

                        <button
                            type="submit"
                            className="btn-cadastro-sala-salvar"
                            disabled={carregando}
                        >
                            {carregando ? "Cadastrando..." : "Cadastrar sala"}
                        </button>
                    </footer>
                </form>
            </section>
        </div>
    );
}
