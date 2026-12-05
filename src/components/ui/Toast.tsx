"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { CircleCheck, CircleAlert } from "lucide-react";

type Tipo = "sucesso" | "erro";
type Toast = { id: number; tipo: Tipo; mensagem: string };
type Notificar = (mensagem: string, tipo?: Tipo) => void;

const ToastContext = createContext<Notificar>(() => {});

const DURACAO_MS = 3500;

/**
 * Notificações efêmeras. O contêiner usa a Popover API para ficar na
 * camada superior, acima de diálogos modais abertos.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const contador = useRef(0);
  const conteiner = useRef<HTMLDivElement>(null);

  const notificar = useCallback<Notificar>((mensagem, tipo = "sucesso") => {
    const id = ++contador.current;

    setToasts((atuais) => [...atuais, { id, tipo, mensagem }]);
    setTimeout(
      () => setToasts((atuais) => atuais.filter((toast) => toast.id !== id)),
      DURACAO_MS
    );
  }, []);

  useEffect(() => {
    const elemento = conteiner.current;
    if (!elemento?.showPopover) return;

    // Reabre para subir ao topo da pilha (acima de diálogos recentes).
    if (elemento.matches(":popover-open")) elemento.hidePopover();
    if (toasts.length > 0) elemento.showPopover();
  }, [toasts]);

  return (
    <ToastContext.Provider value={notificar}>
      {children}

      <div ref={conteiner} popover="manual" className="toasts" aria-live="polite">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`toast toast-${toast.tipo}`}
            role={toast.tipo === "erro" ? "alert" : "status"}
          >
            {toast.tipo === "sucesso" ? (
              <CircleCheck size={18} aria-hidden />
            ) : (
              <CircleAlert size={18} aria-hidden />
            )}
            {toast.mensagem}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
