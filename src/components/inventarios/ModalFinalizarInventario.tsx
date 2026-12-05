"use client";

import { useState } from "react";
import Modal from "@/components/ui/Modal";
import { mensagemErro, requisitar } from "@/lib/requisicao";
import { plural } from "@/lib/formatacao";
import type { Inventario } from "@/types/inventario";

interface Props {
  inventario: Inventario;
  onFechar: () => void;
  onFinalizado: () => Promise<void>;
}

export default function ModalFinalizarInventario({
  inventario,
  onFechar,
  onFinalizado,
}: Props) {
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");

  const pendentes = inventario.total_salas - inventario.total_salas_recolhidas;

  async function finalizar() {
    try {
      setCarregando(true);
      setErro("");

      await requisitar(`/api/inventarios/${inventario.id}`, {
        method: "PATCH",
        json: { finalizar: true },
      });

      await onFinalizado();
      onFechar();
    } catch (error) {
      setErro(mensagemErro(error, "Não foi possível fechar o inventário."));
      setCarregando(false);
    }
  }

  return (
    <Modal
      tamanho="sm"
      alerta
      rotulo="Confirmação"
      titulo="Fechar este inventário?"
      descricao="Os registros ficarão disponíveis apenas para consulta e exportação. Se precisar corrigir algo depois, é possível reabri-lo com a senha administrativa."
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
            type="button"
            className="btn btn-perigo"
            onClick={finalizar}
            disabled={carregando}
          >
            {carregando ? "Fechando…" : "Fechar inventário"}
          </button>
        </>
      }
    >
      <dl className="resumo-lista">
        <div>
          <dt>Equipamentos cadastrados</dt>
          <dd>{inventario.total_equipamentos}</dd>
        </div>
        <div>
          <dt>Salas recolhidas</dt>
          <dd>
            {inventario.total_salas_recolhidas} de {inventario.total_salas}
          </dd>
        </div>
      </dl>

      {pendentes > 0 && (
        <p className="alerta alerta-aviso">
          Ainda há {plural(pendentes, "sala pendente", "salas pendentes")} de
          recolhimento.
        </p>
      )}

      {erro && (
        <p className="alerta alerta-erro" role="alert">
          {erro}
        </p>
      )}
    </Modal>
  );
}
