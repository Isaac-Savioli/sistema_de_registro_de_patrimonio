"use client";

import { useRef, useState, type RefObject } from "react";
import { ScanLine } from "lucide-react";
import ScannerCodigo from "./ScannerCodigo";

interface Props {
  id: string;
  rotulo: string;
  valor: string;
  onChange: (valor: string) => void;
  opcional?: boolean;
  placeholder?: string;
  maxLength?: number;
  disabled?: boolean;
  autoFocus?: boolean;
  inputRef?: RefObject<HTMLInputElement | null>;
}

/** Campo de texto para códigos com leitura pela câmera. */
export default function CampoCodigo({
  id,
  rotulo,
  valor,
  onChange,
  opcional = false,
  placeholder,
  maxLength = 80,
  disabled = false,
  autoFocus = false,
  inputRef,
}: Props) {
  const [lendo, setLendo] = useState(false);
  const refLocal = useRef<HTMLInputElement>(null);
  const entradaRef = inputRef ?? refLocal;

  return (
    <div className="campo">
      <label htmlFor={id} className="campo-rotulo">
        {rotulo}
        {opcional && <span className="campo-opcional">opcional</span>}
      </label>

      <div className="grupo-entrada">
        <input
          ref={entradaRef}
          id={id}
          type="text"
          className="entrada entrada-mono"
          value={valor}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          maxLength={maxLength}
          required={!opcional}
          disabled={disabled}
          autoFocus={autoFocus}
          autoComplete="off"
          spellCheck={false}
        />

        <button
          type="button"
          className="btn btn-secundario"
          onClick={() => setLendo(true)}
          disabled={disabled}
          aria-label={`Ler ${rotulo.toLowerCase()} pela câmera`}
          title="Ler pela câmera"
        >
          <ScanLine size={17} />
          Ler
        </button>
      </div>

      {lendo && (
        <ScannerCodigo
          titulo={`Ler ${rotulo.toLowerCase()}`}
          onFechar={() => setLendo(false)}
          onLido={(lido) => {
            onChange(lido.slice(0, maxLength));
            setLendo(false);
            entradaRef.current?.focus();
          }}
        />
      )}
    </div>
  );
}
