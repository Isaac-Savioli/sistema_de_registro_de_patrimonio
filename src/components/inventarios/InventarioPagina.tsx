"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { useInventario } from "@/hooks/useInventario";
import InventarioHeader from "./InventarioHeader";
import InventarioResumo from "./InventarioResumo";
import BuscaEquipamentos, {
  type BuscaHandle,
} from "./BuscaEquipamentos";
import ListaSalas from "./ListaSalas";
import ModalSala from "./ModalSala";
import ModalCadastroSala from "./ModalCadastroSala";
import EsqueletoInventario from "./EsqueletoInventario";

type SalaAberta = { salaId: number; equipamentoId: number | null };

export default function InventarioPagina() {
  const { id } = useParams<{ id: string }>();
  const { inventario, carregando, erro, recarregar } = useInventario(id);

  const [salaAberta, setSalaAberta] = useState<SalaAberta | null>(null);
  const [cadastrandoSala, setCadastrandoSala] = useState(false);
  const busca = useRef<BuscaHandle>(null);

  // Após qualquer mutação: recarrega o inventário e mantém a busca em dia.
  const atualizar = useCallback(async () => {
    await recarregar();
    busca.current?.atualizar();
  }, [recarregar]);

  const sugestoesNomes = useMemo(
    () =>
      [
        ...new Set(
          inventario?.salas.flatMap((sala) =>
            sala.equipamentos.map((equipamento) => equipamento.nome_equipamento)
          )
        ),
      ].sort((a, b) => a.localeCompare(b, "pt-BR")),
    [inventario]
  );

  if (carregando) return <EsqueletoInventario />;

  if (erro || !inventario) {
    return (
      <main className="pagina">
        <div className="vazio">
          <p className="vazio-titulo">Não foi possível abrir o inventário</p>
          <p>{erro || "Inventário não encontrado."}</p>
          <Link href="/" className="btn btn-secundario">
            <ArrowLeft size={16} aria-hidden />
            Voltar aos inventários
          </Link>
        </div>
      </main>
    );
  }

  const finalizado = inventario.status === "finalizado";
  const sala = salaAberta && inventario.salas.find((s) => s.id === salaAberta.salaId);

  return (
    <main className="pagina">
      <InventarioHeader
        inventario={inventario}
        onAdicionarSala={() => setCadastrandoSala(true)}
        onAtualizado={atualizar}
      />

      <InventarioResumo inventario={inventario} />

      <BuscaEquipamentos
        ref={busca}
        inventarioId={inventario.id}
        onAbrirSala={(salaId, equipamentoId) => setSalaAberta({ salaId, equipamentoId })}
      />

      <ListaSalas
        salas={inventario.salas}
        podeAdicionar={!finalizado}
        onAdicionarSala={() => setCadastrandoSala(true)}
        onAbrirSala={(salaId) => setSalaAberta({ salaId, equipamentoId: null })}
      />

      {sala && (
        <ModalSala
          key={sala.id}
          sala={sala}
          inventarioId={inventario.id}
          inventarioFinalizado={finalizado}
          equipamentoDestacadoId={salaAberta?.equipamentoId}
          sugestoesNomes={sugestoesNomes}
          onFechar={() => setSalaAberta(null)}
          onAtualizado={atualizar}
        />
      )}

      {cadastrandoSala && (
        <ModalCadastroSala
          inventarioId={inventario.id}
          onFechar={() => setCadastrandoSala(false)}
          onSalvo={atualizar}
        />
      )}
    </main>
  );
}
