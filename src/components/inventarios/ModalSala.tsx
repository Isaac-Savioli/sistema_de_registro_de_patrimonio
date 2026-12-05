"use client";

import { useState } from "react";
import { Archive, ArchiveRestore, Plus } from "lucide-react";
import Modal from "@/components/ui/Modal";
import ConfirmacaoSenha from "@/components/ui/ConfirmacaoSenha";
import { useToast } from "@/components/ui/Toast";
import EquipamentoCard from "./EquipamentoCard";
import FormEquipamento from "./FormEquipamento";
import { formatarDataHora, plural } from "@/lib/formatacao";
import { rotuloLocalizacao } from "@/lib/localizacao";
import { requisitar } from "@/lib/requisicao";
import type { Sala } from "@/types/inventario";

interface Props {
  sala: Sala;
  inventarioId: number;
  inventarioFinalizado: boolean;
  equipamentoDestacadoId?: number | null;
  sugestoesNomes: string[];
  onFechar: () => void;
  onAtualizado: () => Promise<void>;
}

export default function ModalSala({
  sala,
  inventarioId,
  inventarioFinalizado,
  equipamentoDestacadoId,
  sugestoesNomes,
  onFechar,
  onAtualizado,
}: Props) {
  const notificar = useToast();
  const editavel = !inventarioFinalizado && !sala.recolhida;

  // Sala vazia e editável: abre direto no cadastro.
  const [formAberto, setFormAberto] = useState(editavel && sala.total_equipamentos === 0);
  const [dialogo, setDialogo] = useState<"recolher" | "reabrir" | null>(null);

  async function alterarRecolhimento(recolhida: boolean, senha: string) {
    await requisitar(`/api/salas/${sala.id}`, {
      method: "PATCH",
      json: { recolhida, senha, inventario_id: inventarioId },
    });
    await onAtualizado();
    setFormAberto(false);
    notificar(recolhida ? `${sala.nome} recolhida.` : `${sala.nome} reaberta.`);
  }

  const rodape = !inventarioFinalizado && (
    <>
      <span className="modal-rodape-info">
        {plural(sala.total_equipamentos, "equipamento", "equipamentos")}
      </span>

      {sala.recolhida ? (
        <button
          type="button"
          className="btn btn-secundario"
          onClick={() => setDialogo("reabrir")}
        >
          <ArchiveRestore size={17} aria-hidden />
          Reabrir sala
        </button>
      ) : (
        <button
          type="button"
          className="btn btn-aviso"
          onClick={() => setDialogo("recolher")}
        >
          <Archive size={17} aria-hidden />
          Recolher sala
        </button>
      )}
    </>
  );

  return (
    <Modal
      tamanho="lg"
      rotulo={rotuloLocalizacao(sala.predio, sala.andar)}
      titulo={sala.nome}
      extra={
        <span className={`selo ${sala.recolhida ? "selo-sucesso" : "selo-neutro"}`}>
          {sala.recolhida ? "Recolhida" : "Pendente"}
        </span>
      }
      onFechar={onFechar}
      rodape={rodape || undefined}
    >
      {inventarioFinalizado ? (
        <p className="alerta alerta-info">
          Inventário fechado: os equipamentos estão disponíveis somente para consulta.
        </p>
      ) : (
        sala.recolhida && (
          <p className="alerta alerta-sucesso">
            Sala recolhida em {formatarDataHora(sala.recolhida_em)}. Para cadastrar ou
            alterar equipamentos, reabra a sala.
          </p>
        )
      )}

      <div className="barra-ferramentas">
        <h3 className="subtitulo">
          Equipamentos <span className="contador">{sala.total_equipamentos}</span>
        </h3>

        {editavel && !formAberto && (
          <button
            type="button"
            className="btn btn-primario btn-sm"
            onClick={() => setFormAberto(true)}
          >
            <Plus size={16} aria-hidden />
            Cadastrar equipamento
          </button>
        )}
      </div>

      {editavel && formAberto && (
        <FormEquipamento
          inventarioId={inventarioId}
          salaId={sala.id}
          sugestoesNomes={sugestoesNomes}
          onCadastrado={onAtualizado}
          onFechar={() => setFormAberto(false)}
        />
      )}

      {sala.equipamentos.length > 0 ? (
        <ul className="equipamentos">
          {sala.equipamentos.map((equipamento) => (
            <EquipamentoCard
              key={equipamento.id}
              equipamento={equipamento}
              editavel={editavel}
              destacado={equipamento.id === equipamentoDestacadoId}
              onAtualizado={onAtualizado}
            />
          ))}
        </ul>
      ) : (
        !formAberto && (
          <div className="vazio vazio-compacto">
            <p className="vazio-titulo">Nenhum equipamento cadastrado nesta sala.</p>
          </div>
        )
      )}

      {dialogo === "recolher" && (
        <ConfirmacaoSenha
          rotulo="Recolhimento"
          titulo={`Recolher ${sala.nome}?`}
          descricao={`A sala será marcada como conferida com ${plural(
            sala.total_equipamentos,
            "equipamento",
            "equipamentos"
          )}. Cadastros e edições ficam bloqueados até que ela seja reaberta.`}
          tom="aviso"
          textoConfirmar="Recolher sala"
          textoProcessando="Recolhendo…"
          onConfirmar={(senha) => alterarRecolhimento(true, senha)}
          onFechar={() => setDialogo(null)}
        />
      )}

      {dialogo === "reabrir" && (
        <ConfirmacaoSenha
          titulo={`Reabrir ${sala.nome}?`}
          descricao="A sala voltará a ficar pendente e aceitará novos cadastros, edições e exclusões."
          textoConfirmar="Reabrir sala"
          textoProcessando="Reabrindo…"
          onConfirmar={(senha) => alterarRecolhimento(false, senha)}
          onFechar={() => setDialogo(null)}
        />
      )}
    </Modal>
  );
}
