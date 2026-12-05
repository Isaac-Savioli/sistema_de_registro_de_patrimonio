"use client";

import { useId, useState, type SubmitEvent } from "react";
import Modal from "@/components/ui/Modal";
import CampoCodigo from "@/components/ui/CampoCodigo";
import { mensagemErro, requisitar } from "@/lib/requisicao";
import type { Equipamento } from "@/types/inventario";

interface Props {
  equipamento: Equipamento;
  onFechar: () => void;
  onSalvo: () => Promise<void>;
}

export default function ModalEquipamento({ equipamento, onFechar, onSalvo }: Props) {
  const id = useId();
  const [nome, setNome] = useState(equipamento.nome_equipamento);
  const [patrimonio, setPatrimonio] = useState(equipamento.numero_patrimonio);
  const [serie, setSerie] = useState(equipamento.numero_serie ?? "");
  const [senha, setSenha] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");

  async function salvar(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!nome.trim() || !patrimonio.trim()) {
      setErro("Informe o nome e o número de patrimônio.");
      return;
    }

    if (!senha.trim()) {
      setErro("Informe a senha administrativa.");
      return;
    }

    try {
      setCarregando(true);
      setErro("");

      await requisitar(`/api/registros/${equipamento.id}`, {
        method: "PUT",
        json: {
          nome_equipamento: nome,
          numero_patrimonio: patrimonio,
          numero_serie: serie,
          senha,
        },
      });

      await onSalvo();
      onFechar();
    } catch (error) {
      setErro(mensagemErro(error, "Não foi possível salvar as alterações."));
      setCarregando(false);
    }
  }

  return (
    <Modal
      tamanho="sm"
      rotulo="Equipamento"
      titulo="Editar equipamento"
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
            {carregando ? "Salvando…" : "Salvar alterações"}
          </button>
        </>
      }
    >
      <form id={`${id}-form`} className="pilha" onSubmit={salvar} noValidate>
        <div className="campo">
          <label htmlFor={`${id}-nome`} className="campo-rotulo">
            Nome do equipamento
          </label>
          <input
            id={`${id}-nome`}
            type="text"
            className="entrada"
            value={nome}
            onChange={(event) => setNome(event.target.value)}
            maxLength={120}
            disabled={carregando}
            required
          />
        </div>

        <CampoCodigo
          id={`${id}-patrimonio`}
          rotulo="Nº de patrimônio"
          valor={patrimonio}
          onChange={setPatrimonio}
          disabled={carregando}
        />

        <CampoCodigo
          id={`${id}-serie`}
          rotulo="Nº de série"
          valor={serie}
          onChange={setSerie}
          disabled={carregando}
          opcional
        />

        <div className="campo campo-separado">
          <label htmlFor={`${id}-senha`} className="campo-rotulo">
            Senha administrativa
          </label>
          <input
            id={`${id}-senha`}
            type="password"
            className="entrada"
            value={senha}
            onChange={(event) => setSenha(event.target.value)}
            autoComplete="current-password"
            disabled={carregando}
            required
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
