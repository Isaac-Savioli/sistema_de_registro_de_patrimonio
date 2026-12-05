"use client";

import { useEffect, useRef, useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import ConfirmacaoSenha from "@/components/ui/ConfirmacaoSenha";
import { useToast } from "@/components/ui/Toast";
import ModalEquipamento from "./ModalEquipamento";
import { requisitar } from "@/lib/requisicao";
import type { Equipamento } from "@/types/inventario";

interface Props {
  equipamento: Equipamento;
  editavel: boolean;
  destacado?: boolean;
  onAtualizado: () => Promise<void>;
}

function Codigos({ equipamento }: { equipamento: Equipamento }) {
  return (
    <span className="codigos">
      <span>Patrimônio {equipamento.numero_patrimonio}</span>
      {equipamento.numero_serie && <span>Série {equipamento.numero_serie}</span>}
    </span>
  );
}

export default function EquipamentoCard({
  equipamento,
  editavel,
  destacado = false,
  onAtualizado,
}: Props) {
  const notificar = useToast();
  const ref = useRef<HTMLLIElement>(null);
  const [dialogo, setDialogo] = useState<"editar" | "excluir" | null>(null);

  useEffect(() => {
    if (destacado) ref.current?.scrollIntoView({ block: "center" });
  }, [destacado]);

  async function excluir(senha: string) {
    await requisitar(`/api/registros/${equipamento.id}`, {
      method: "DELETE",
      json: { senha },
    });
    await onAtualizado();
    notificar("Equipamento excluído.");
  }

  return (
    <li ref={ref} className={`equipamento${destacado ? " destacado" : ""}`}>
      <div className="equipamento-info">
        <span className="equipamento-nome">{equipamento.nome_equipamento}</span>
        <Codigos equipamento={equipamento} />
      </div>

      {editavel && (
        <div className="equipamento-acoes">
          <button
            type="button"
            className="btn btn-fantasma btn-icone"
            onClick={() => setDialogo("editar")}
            aria-label={`Editar ${equipamento.nome_equipamento}`}
            title="Editar"
          >
            <Pencil size={16} />
          </button>
          <button
            type="button"
            className="btn btn-fantasma btn-icone btn-icone-perigo"
            onClick={() => setDialogo("excluir")}
            aria-label={`Excluir ${equipamento.nome_equipamento}`}
            title="Excluir"
          >
            <Trash2 size={16} />
          </button>
        </div>
      )}

      {dialogo === "editar" && (
        <ModalEquipamento
          equipamento={equipamento}
          onFechar={() => setDialogo(null)}
          onSalvo={async () => {
            await onAtualizado();
            notificar("Alterações salvas.");
          }}
        />
      )}

      {dialogo === "excluir" && (
        <ConfirmacaoSenha
          rotulo="Exclusão"
          titulo="Excluir equipamento?"
          descricao="Esta ação não pode ser desfeita."
          tom="perigo"
          textoConfirmar="Excluir equipamento"
          textoProcessando="Excluindo…"
          onConfirmar={excluir}
          onFechar={() => setDialogo(null)}
        >
          <div className="caixa-resumo">
            <strong>{equipamento.nome_equipamento}</strong>
            <Codigos equipamento={equipamento} />
          </div>
        </ConfirmacaoSenha>
      )}
    </li>
  );
}
