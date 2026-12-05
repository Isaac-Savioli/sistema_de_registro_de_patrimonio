"use client";

import { useId, useRef, useState, type SubmitEvent } from "react";
import CampoCodigo from "@/components/ui/CampoCodigo";
import { useToast } from "@/components/ui/Toast";
import { mensagemErro, requisitar } from "@/lib/requisicao";

interface Props {
  inventarioId: number;
  salaId: number;
  /** Nomes já usados no inventário, sugeridos para agilizar a digitação. */
  sugestoesNomes: string[];
  onCadastrado: () => Promise<void>;
  onFechar: () => void;
}

/**
 * Cadastro contínuo: após salvar, limpa os campos e volta o foco ao
 * patrimônio, para conferir vários equipamentos em sequência.
 */
export default function FormEquipamento({
  inventarioId,
  salaId,
  sugestoesNomes,
  onCadastrado,
  onFechar,
}: Props) {
  const id = useId();
  const notificar = useToast();
  const patrimonioRef = useRef<HTMLInputElement>(null);

  const [patrimonio, setPatrimonio] = useState("");
  const [serie, setSerie] = useState("");
  const [nome, setNome] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");

  async function cadastrar(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!patrimonio.trim() || !nome.trim()) {
      setErro("Informe o número de patrimônio e o nome do equipamento.");
      return;
    }

    try {
      setCarregando(true);
      setErro("");

      await requisitar("/api/registros", {
        method: "POST",
        json: {
          inventario_id: inventarioId,
          sala_id: salaId,
          equipamentos: [
            {
              numero_patrimonio: patrimonio,
              numero_serie: serie,
              nome_equipamento: nome,
            },
          ],
        },
      });

      await onCadastrado();
      notificar(`${nome.trim()} cadastrado.`);

      setPatrimonio("");
      setSerie("");
      setNome("");
      patrimonioRef.current?.focus();
    } catch (error) {
      setErro(mensagemErro(error, "Não foi possível cadastrar o equipamento."));
    } finally {
      setCarregando(false);
    }
  }

  return (
    <form className="form-equipamento" onSubmit={cadastrar} noValidate>
      <div className="form-grade">
        <CampoCodigo
          id={`${id}-patrimonio`}
          rotulo="Nº de patrimônio"
          valor={patrimonio}
          onChange={setPatrimonio}
          placeholder="Ex.: 123456"
          disabled={carregando}
          inputRef={patrimonioRef}
          autoFocus
        />

        <CampoCodigo
          id={`${id}-serie`}
          rotulo="Nº de série"
          valor={serie}
          onChange={setSerie}
          placeholder="Ex.: 5CD1234XYZ"
          disabled={carregando}
          opcional
        />
      </div>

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
          placeholder="Ex.: Notebook Dell Latitude"
          maxLength={120}
          list={`${id}-sugestoes`}
          disabled={carregando}
          required
        />
        <datalist id={`${id}-sugestoes`}>
          {sugestoesNomes.map((sugestao) => (
            <option key={sugestao} value={sugestao} />
          ))}
        </datalist>
      </div>

      {erro && (
        <p className="alerta alerta-erro" role="alert">
          {erro}
        </p>
      )}

      <div className="form-acoes">
        <button
          type="button"
          className="btn btn-fantasma"
          onClick={onFechar}
          disabled={carregando}
        >
          Concluir cadastro
        </button>
        <button type="submit" className="btn btn-primario" disabled={carregando}>
          {carregando ? "Cadastrando…" : "Cadastrar equipamento"}
        </button>
      </div>
    </form>
  );
}
