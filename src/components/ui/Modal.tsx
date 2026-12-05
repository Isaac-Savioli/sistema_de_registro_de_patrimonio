"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

interface Props {
  titulo: ReactNode;
  /** Texto curto acima do título (contexto). */
  rotulo?: ReactNode;
  descricao?: ReactNode;
  /** Elemento ao lado do título (ex.: selo de status). */
  extra?: ReactNode;
  rodape?: ReactNode;
  children?: ReactNode;
  tamanho?: "sm" | "md" | "lg";
  /** Impede o fechamento (ex.: durante uma requisição). */
  bloqueado?: boolean;
  alerta?: boolean;
  onFechar: () => void;
}

/**
 * Diálogo modal sobre o <dialog> nativo: o navegador cuida do foco,
 * da tecla Esc (apenas no diálogo do topo) e do empilhamento.
 */
export default function Modal({
  titulo,
  rotulo,
  descricao,
  extra,
  rodape,
  children,
  tamanho = "md",
  bloqueado = false,
  alerta = false,
  onFechar,
}: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const tituloId = useId();
  const descricaoId = useId();

  useEffect(() => {
    const dialogo = ref.current;
    if (dialogo && !dialogo.open) dialogo.showModal();
    return () => dialogo?.close();
  }, []);

  function solicitarFechamento() {
    if (!bloqueado) onFechar();
  }

  return (
    <dialog
      ref={ref}
      className={`modal modal-${tamanho}`}
      role={alerta ? "alertdialog" : undefined}
      aria-labelledby={tituloId}
      aria-describedby={descricao ? descricaoId : undefined}
      onCancel={(event) => {
        event.preventDefault();
        solicitarFechamento();
      }}
      onMouseDown={(event) => {
        // Clique no backdrop (fora da caixa do diálogo)
        if (event.target === event.currentTarget) solicitarFechamento();
      }}
    >
      <div className="modal-caixa">
        <header className="modal-cabecalho">
          <div className="modal-cabecalho-texto">
            {rotulo && <span className="sobretitulo">{rotulo}</span>}

            <div className="modal-titulo-linha">
              <h2 id={tituloId} className="modal-titulo">
                {titulo}
              </h2>
              {extra}
            </div>

            {descricao && (
              <p id={descricaoId} className="modal-descricao">
                {descricao}
              </p>
            )}
          </div>

          <button
            type="button"
            className="btn btn-fantasma btn-icone"
            onClick={solicitarFechamento}
            disabled={bloqueado}
            aria-label="Fechar"
          >
            <X size={18} />
          </button>
        </header>

        {children && <div className="modal-corpo">{children}</div>}

        {rodape && <footer className="modal-rodape">{rodape}</footer>}
      </div>
    </dialog>
  );
}
