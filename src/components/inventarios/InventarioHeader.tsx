"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, FileSpreadsheet, Lock, LockOpen, Plus } from "lucide-react";
import ConfirmacaoSenha from "@/components/ui/ConfirmacaoSenha";
import { useToast } from "@/components/ui/Toast";
import ModalFinalizarInventario from "./ModalFinalizarInventario";
import { codigoInventario, formatarData, formatarDataHora } from "@/lib/formatacao";
import { requisitar } from "@/lib/requisicao";
import type { Inventario } from "@/types/inventario";

interface Props {
  inventario: Inventario;
  onAdicionarSala: () => void;
  onAtualizado: () => Promise<void>;
}

export default function InventarioHeader({
  inventario,
  onAdicionarSala,
  onAtualizado,
}: Props) {
  const notificar = useToast();
  const [dialogo, setDialogo] = useState<"finalizar" | "reabrir" | null>(null);
  const finalizado = inventario.status === "finalizado";

  async function reabrir(senha: string) {
    await requisitar(`/api/inventarios/${inventario.id}`, {
      method: "PATCH",
      json: { reabrir: true, senha },
    });
    await onAtualizado();
    notificar("Inventário reaberto. As alterações estão liberadas.");
  }

  return (
    <>
      <header className="pagina-cabecalho">
        <Link href="/" className="voltar">
          <ArrowLeft size={16} aria-hidden />
          Inventários
        </Link>

        <div className="pagina-cabecalho-linha">
          <div className="pagina-cabecalho-texto">
            <span className="sobretitulo">
              Inventário {codigoInventario(inventario.id)}
            </span>

            <div className="titulo-com-selo">
              <h1 className="pagina-titulo">{inventario.nome}</h1>
              <span className={`selo ${finalizado ? "selo-neutro" : "selo-sucesso"}`}>
                {finalizado ? "Finalizado" : "Em andamento"}
              </span>
            </div>

            {inventario.descricao && (
              <p className="pagina-descricao">{inventario.descricao}</p>
            )}

            <p className="meta">
              Criado em {formatarData(inventario.data_criacao)}
              {finalizado && <> · Finalizado em {formatarData(inventario.data_finalizacao)}</>}
            </p>
          </div>

          <div className="pagina-acoes">
            <a
              href={`/api/inventarios/${inventario.id}/exportar`}
              className="btn btn-secundario"
              download
            >
              <FileSpreadsheet size={17} aria-hidden />
              Exportar planilha
            </a>

            {finalizado ? (
              <button
                type="button"
                className="btn btn-primario"
                onClick={() => setDialogo("reabrir")}
              >
                <LockOpen size={17} aria-hidden />
                Reabrir inventário
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="btn btn-secundario"
                  onClick={onAdicionarSala}
                >
                  <Plus size={17} aria-hidden />
                  Adicionar sala
                </button>

                <button
                  type="button"
                  className="btn btn-perigo-contorno"
                  onClick={() => setDialogo("finalizar")}
                >
                  <Lock size={17} aria-hidden />
                  Fechar inventário
                </button>
              </>
            )}
          </div>
        </div>

        {finalizado && (
          <p className="alerta alerta-info">
            <Lock size={16} aria-hidden />
            Inventário fechado em {formatarDataHora(inventario.data_finalizacao)}.
            Os registros estão disponíveis somente para consulta e exportação.
          </p>
        )}
      </header>

      {dialogo === "finalizar" && (
        <ModalFinalizarInventario
          inventario={inventario}
          onFechar={() => setDialogo(null)}
          onFinalizado={async () => {
            await onAtualizado();
            notificar("Inventário fechado com sucesso.");
          }}
        />
      )}

      {dialogo === "reabrir" && (
        <ConfirmacaoSenha
          titulo="Reabrir inventário?"
          descricao={
            <>
              <strong>{inventario.nome}</strong> voltará a ficar em andamento e
              permitirá cadastrar, editar e excluir equipamentos novamente.
            </>
          }
          textoConfirmar="Reabrir inventário"
          textoProcessando="Reabrindo…"
          onConfirmar={reabrir}
          onFechar={() => setDialogo(null)}
        />
      )}
    </>
  );
}
