"use client";

import { useId, useState, type SubmitEvent, type ReactNode } from "react";
import Modal from "./Modal";
import { mensagemErro } from "@/lib/requisicao";

interface Props {
  titulo: string;
  rotulo?: string;
  descricao?: ReactNode;
  children?: ReactNode;
  textoConfirmar: string;
  textoProcessando: string;
  tom?: "primario" | "perigo" | "aviso";
  /** Deve lançar um Error com a mensagem a exibir em caso de falha. */
  onConfirmar: (senha: string) => Promise<void>;
  onFechar: () => void;
}

const CLASSE_BOTAO = {
  primario: "btn-primario",
  perigo: "btn-perigo",
  aviso: "btn-aviso",
} as const;

/** Diálogo de confirmação protegido pela senha administrativa. */
export default function ConfirmacaoSenha({
  titulo,
  rotulo = "Confirmação",
  descricao,
  children,
  textoConfirmar,
  textoProcessando,
  tom = "primario",
  onConfirmar,
  onFechar,
}: Props) {
  const formId = useId();
  const senhaId = useId();
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  async function confirmar(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!senha.trim()) {
      setErro("Informe a senha administrativa.");
      return;
    }

    try {
      setCarregando(true);
      setErro("");
      await onConfirmar(senha);
      onFechar();
    } catch (error) {
      setErro(mensagemErro(error, "Não foi possível concluir a operação."));
      setCarregando(false);
    }
  }

  return (
    <Modal
      tamanho="sm"
      alerta
      rotulo={rotulo}
      titulo={titulo}
      descricao={descricao}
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
            form={formId}
            className={`btn ${CLASSE_BOTAO[tom]}`}
            disabled={carregando}
          >
            {carregando ? textoProcessando : textoConfirmar}
          </button>
        </>
      }
    >
      <form id={formId} className="pilha" onSubmit={confirmar} noValidate>
        {children}

        <div className="campo">
          <label htmlFor={senhaId} className="campo-rotulo">
            Senha administrativa
          </label>
          <input
            id={senhaId}
            type="password"
            className="entrada"
            value={senha}
            onChange={(event) => setSenha(event.target.value)}
            autoComplete="current-password"
            disabled={carregando}
            aria-invalid={Boolean(erro)}
            autoFocus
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
