"use client";

import { useId, useState, type SubmitEvent } from "react";
import Modal from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { ANDARES_POR_PREDIO, PREDIOS, rotuloAndar } from "@/lib/localizacao";
import { mensagemErro, requisitar } from "@/lib/requisicao";

interface Props {
  inventarioId: number;
  onFechar: () => void;
  onSalvo: () => Promise<void>;
}

export default function ModalCadastroSala({ inventarioId, onFechar, onSalvo }: Props) {
  const id = useId();
  const notificar = useToast();
  const [nome, setNome] = useState("");
  const [predio, setPredio] = useState(PREDIOS[0]);
  const [andar, setAndar] = useState(ANDARES_POR_PREDIO[PREDIOS[0]][0]);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");

  const andaresDisponiveis = ANDARES_POR_PREDIO[predio];

  function trocarPredio(novo: number) {
    setPredio(novo);
    setAndar(ANDARES_POR_PREDIO[novo][0]);
  }

  async function cadastrar(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!nome.trim()) {
      setErro("Informe o nome da sala.");
      return;
    }

    try {
      setCarregando(true);
      setErro("");

      await requisitar("/api/salas", {
        method: "POST",
        json: { nome, predio, andar, inventario_id: inventarioId },
      });

      await onSalvo();
      notificar(`${nome.trim()} adicionada.`);
      onFechar();
    } catch (error) {
      setErro(mensagemErro(error, "Não foi possível cadastrar a sala."));
      setCarregando(false);
    }
  }

  return (
    <Modal
      tamanho="sm"
      rotulo="Nova sala"
      titulo="Adicionar sala"
      descricao="A sala passa a fazer parte do catálogo e aparece em todos os inventários."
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
            {carregando ? "Adicionando…" : "Adicionar sala"}
          </button>
        </>
      }
    >
      <form id={`${id}-form`} className="pilha" onSubmit={cadastrar} noValidate>
        <div className="campo">
          <label htmlFor={`${id}-nome`} className="campo-rotulo">
            Nome da sala
          </label>
          <input
            id={`${id}-nome`}
            type="text"
            className="entrada"
            value={nome}
            onChange={(event) => setNome(event.target.value)}
            placeholder="Ex.: Laboratório de Informática"
            maxLength={120}
            disabled={carregando}
            required
            autoFocus
          />
        </div>

        <div className="form-grade">
          <div className="campo">
            <label htmlFor={`${id}-predio`} className="campo-rotulo">
              Prédio
            </label>
            <select
              id={`${id}-predio`}
              className="entrada"
              value={predio}
              onChange={(event) => trocarPredio(Number(event.target.value))}
              disabled={carregando}
            >
              {PREDIOS.map((opcao) => (
                <option key={opcao} value={opcao}>
                  Prédio {opcao}
                </option>
              ))}
            </select>
          </div>

          <div className="campo">
            <label htmlFor={`${id}-andar`} className="campo-rotulo">
              Andar
            </label>
            <select
              id={`${id}-andar`}
              className="entrada"
              value={andar}
              onChange={(event) => setAndar(Number(event.target.value))}
              disabled={carregando || andaresDisponiveis.length === 1}
            >
              {andaresDisponiveis.map((opcao) => (
                <option key={opcao} value={opcao}>
                  {rotuloAndar(opcao)}
                </option>
              ))}
            </select>
          </div>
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
