"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Plus, X, Lock } from "lucide-react";
import { Inventario } from "@/types/inventario";

interface Props {
    inventario: Inventario;
    onAdicionarSala: () => void;
    onFinalizar: () => Promise<void>;
}

export default function InventarioHeader({
    inventario,
    onAdicionarSala,
    onFinalizar,
}: Props) {
    const finalizado = inventario.status === "finalizado";

    const [etapaConfirmacao, setEtapaConfirmacao] = useState(0);
    const [carregando, setCarregando] = useState(false);
    const [erro, setErro] = useState("");

    const formatarData = (data: string | null) => {
        if (!data) return "Não finalizado";
        return new Date(data).toLocaleDateString("pt-BR");
    };

    async function confirmarFinalizacao() {
        try {
            setCarregando(true);
            setErro("");

            await onFinalizar();

            setEtapaConfirmacao(0);
        } catch (error) {
            setErro(
                error instanceof Error
                    ? error.message
                    : "Não foi possível finalizar o inventário."
            );
        } finally {
            setCarregando(false);
        }
    }

    return (
        <>
            <header className="inventario-header">
                <div className="inventario-acoes-topo">
                    <Link href="/" className="btn-voltar-inventario">
                        <ArrowLeft size={17} />
                        Voltar
                    </Link>

                    {!finalizado && (
                        <div className="inventario-acoes-direita">
                            <button
                                type="button"
                                className="btn-adicionar-sala"
                                onClick={onAdicionarSala}
                            >
                                <Plus size={18} />
                                Adicionar Sala
                            </button>

                            <button
                                type="button"
                                className="btn-finalizar-inventario"
                                onClick={() => {
                                    setErro("");
                                    setEtapaConfirmacao(1);
                                }}
                            >
                                <Lock size={17} />
                                Fechar Inventário
                            </button>
                        </div>
                    )}
                </div>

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
                        Criado em:{" "}
                        <strong>{formatarData(inventario.data_criacao)}</strong>
                    </span>

                    {finalizado && (
                        <span>
                            Finalizado em:{" "}
                            <strong>{formatarData(inventario.data_finalizacao)}</strong>
                        </span>
                    )}
                </div>
            </header>

            {etapaConfirmacao > 0 && (
                <div className="confirmacao-overlay">
                    <section
                        className="confirmacao-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="confirmacao-titulo"
                    >
                        <button
                            type="button"
                            className="confirmacao-fechar"
                            onClick={() => setEtapaConfirmacao(0)}
                            disabled={carregando}
                            aria-label="Fechar"
                        >
                            <X size={19} />
                        </button>

                        {etapaConfirmacao === 1 ? (
                            <>
                                <div className="confirmacao-icone">
                                    <Lock size={24} />
                                </div>

                                <h2 id="confirmacao-titulo">
                                    Fechar este inventário?
                                </h2>

                                <p>
                                    Ao fechar o inventário, todos os registros ficarão
                                    disponíveis apenas para consulta.
                                </p>

                                <p>
                                    Não será possível cadastrar, editar ou excluir
                                    equipamentos neste inventário.
                                </p>

                                <div className="confirmacao-acoes">
                                    <button
                                        type="button"
                                        className="confirmacao-cancelar"
                                        onClick={() => setEtapaConfirmacao(0)}
                                    >
                                        Cancelar
                                    </button>

                                    <button
                                        type="button"
                                        className="confirmacao-continuar"
                                        onClick={() => setEtapaConfirmacao(2)}
                                    >
                                        Continuar
                                    </button>
                                </div>
                            </>
                        ) : (
                            <>
                                <div className="confirmacao-icone">
                                    <Lock size={24} />
                                </div>

                                <h2 id="confirmacao-titulo">
                                    Confirmação final
                                </h2>

                                <p>
                                    Tem certeza de que deseja finalizar o inventário{" "}
                                    <strong>{inventario.nome}</strong>?
                                </p>

                                <p>
                                    Esta operação é permanente e não poderá ser desfeita
                                    pelo sistema.
                                </p>

                                {erro && (
                                    <div className="confirmacao-erro" role="alert">
                                        {erro}
                                    </div>
                                )}

                                <div className="confirmacao-acoes">
                                    <button
                                        type="button"
                                        className="confirmacao-cancelar"
                                        onClick={() => setEtapaConfirmacao(1)}
                                        disabled={carregando}
                                    >
                                        Voltar
                                    </button>

                                    <button
                                        type="button"
                                        className="confirmacao-perigo"
                                        onClick={confirmarFinalizacao}
                                        disabled={carregando}
                                    >
                                        {carregando ? "Finalizando..." : "Sim, fechar inventário"}
                                    </button>
                                </div>
                            </>
                        )}
                    </section>
                </div>
            )}
        </>
    );
}
