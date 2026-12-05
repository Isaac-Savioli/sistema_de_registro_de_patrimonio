"use client";

import { useId, useState, type SubmitEvent } from "react";
import { useRouter } from "next/navigation";
import Modal from "@/components/ui/Modal";
import { mensagemErro, requisitar } from "@/lib/requisicao";
import type { InventarioResumo } from "@/types/inventario";

/** Cria o inventário e leva direto para ele (próximo passo do fluxo). */
export default function ModalNovoInventario({ onFechar }: { onFechar: () => void }) {
  const id = useId();
  const router = useRouter();
  const [nome, setNome] = useState("");
  const [descricao, setDescricao] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");

  async function criar(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!nome.trim()) {
      setErro("Informe o nome do inventário.");
      return;
    }

    try {
      setCarregando(true);
      setErro("");

      const { inventario } = await requisitar<{ inventario: InventarioResumo }>(
        "/api/inventarios",
        { method: "POST", json: { nome, descricao } }
      );

      router.push(`/inventarios/${inventario.id}`);
    } catch (error) {
      setErro(mensagemErro(error, "Não foi possível criar o inventário."));
      setCarregando(false);
    }
  }

  return (
    <Modal
      rotulo="Novo levantamento"
      titulo="Criar inventário"
      descricao="Depois de criar, você já pode abrir as salas e cadastrar os equipamentos."
      bloqueado={carregando}
      onFechar={onFechar}
      rodape={
        <>
          <button
            type="button"
            className="btn btn-secundario"
            onClick={onFechar}
            disabled={carregando}
          >
            Cancelar
          </button>
          <button
            type="submit"
            form={`${id}-form`}
            className="btn btn-primario"
            disabled={carregando}
          >
            {carregando ? "Criando…" : "Criar e começar"}
          </button>
        </>
      }
    >
      <form id={`${id}-form`} className="pilha" onSubmit={criar} noValidate>
        <div className="campo">
          <label htmlFor={`${id}-nome`} className="campo-rotulo">
            Nome do inventário
          </label>
          <input
            id={`${id}-nome`}
            type="text"
            className="entrada"
            value={nome}
            onChange={(event) => setNome(event.target.value)}
            placeholder="Ex.: Inventário Geral 2026"
            maxLength={120}
            disabled={carregando}
            required
            autoFocus
          />
        </div>

        <div className="campo">
          <label htmlFor={`${id}-descricao`} className="campo-rotulo">
            Descrição
            <span className="campo-opcional">opcional</span>
          </label>
          <textarea
            id={`${id}-descricao`}
            className="entrada"
            value={descricao}
            onChange={(event) => setDescricao(event.target.value)}
            placeholder="Objetivo ou observações deste levantamento"
            maxLength={1000}
            rows={3}
            disabled={carregando}
          />
        </div>

        {erro && (
          <p className="alerta alerta-erro" role="alert">
            {erro}
          </p>
        )}
      </form>
    </Modal>
  );
}
