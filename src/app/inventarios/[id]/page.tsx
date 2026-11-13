"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import { Inventario } from "@/types/inventario";
import InventarioHeader from "@/components/inventarios/InventarioHeader";
import InventarioResumo from "@/components/inventarios/InventarioResumo";
import SalaCard from "@/components/inventarios/SalaCard";
import ModalCadastroSala from "@/components/inventarios/ModalCadastroSala";

export default function InventarioPage() {
  const params = useParams();
  const id = params.id as string;

  const [inventario, setInventario] = useState<Inventario | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [modalCadastroAberto, setModalCadastroAberto] = useState(false);

  const recarregarInventario = useCallback(async () => {
    const resposta = await fetch(`/api/inventarios/${id}`, {
      cache: "no-store",
    });

    const dados = await resposta.json();

    if (!resposta.ok) {
      throw new Error(
        dados.erro || "Não foi possível atualizar o inventário."
      );
    }

    setInventario(dados);
  }, [id]);

  useEffect(() => {
    let ativo = true;

    async function buscarInventario() {
      try {
        setCarregando(true);
        setErro("");

        const resposta = await fetch(`/api/inventarios/${id}`, {
          cache: "no-store",
        });

        const dados = await resposta.json();

        if (!resposta.ok) {
          throw new Error(
            dados.erro || "Não foi possível carregar o inventário."
          );
        }

        if (ativo) {
          setInventario(dados);
        }
      } catch (error) {
        if (ativo) {
          setErro(
            error instanceof Error
              ? error.message
              : "Erro inesperado ao carregar o inventário."
          );
        }
      } finally {
        if (ativo) {
          setCarregando(false);
        }
      }
    }

    buscarInventario();

    return () => {
      ativo = false;
    };
  }, [id]);

  async function finalizarInventario() {
    const resposta = await fetch(`/api/inventarios/${id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        finalizar: true,
      }),
    });

    const dados = await resposta.json();

    if (!resposta.ok) {
      throw new Error(
        dados.erro || "Não foi possível finalizar o inventário."
      );
    }

    await recarregarInventario();
  }

  if (carregando) {
    return (
      <main className="inventario-container">
        <p className="estado-pagina">Carregando inventário...</p>
      </main>
    );
  }

  if (erro || !inventario) {
    return (
      <main className="inventario-container">
        <div className="estado-erro">
          <h2>Não foi possível abrir o inventário</h2>
          <p>{erro || "Inventário não encontrado."}</p>
        </div>
      </main>
    );
  }

  const grupos = (inventario.salas || []).reduce<
    Record<string, typeof inventario.salas>
  >((resultado, sala) => {
    const chave = `Prédio ${sala.predio}`;

    if (!resultado[chave]) {
      resultado[chave] = [];
    }

    resultado[chave].push(sala);

    return resultado;
  }, {});

  const predios = Object.entries(grupos).sort(
    ([a], [b]) =>
      a.localeCompare(b, "pt-BR", { numeric: true })
  );

  return (
    <main className="inventario-container">
      <InventarioHeader
        inventario={inventario}
        onAdicionarSala={() => setModalCadastroAberto(true)}
        onFinalizar={finalizarInventario}
      />

      <InventarioResumo inventario={inventario} />

      <section className="inventario-salas">
        <div className="secao-titulo">
          <div>
            <h2>Salas do inventário</h2>
            <p>Equipamentos organizados por prédio e andar.</p>
          </div>
        </div>

        {predios.length === 0 ? (
          <p className="estado-vazio">
            Nenhuma sala encontrada.
          </p>
        ) : (
          predios.map(([nomePredio, salas]) => {
            const andares = Object.groupBy(
              salas,
              (sala) => sala.andar
            );

            return (
              <div className="predio-grupo" key={nomePredio}>
                <h3 className="predio-titulo">{nomePredio}</h3>

                {Object.entries(andares)
                  .sort(
                    ([a], [b]) => Number(a) - Number(b)
                  )
                  .map(([andar, salasDoAndar]) => (
                    <section
                      className="andar-grupo"
                      key={`${nomePredio}-${andar}`}
                    >
                      <h4>
                        {Number(andar) === 0
                          ? "Térreo"
                          : `${andar}º andar`}
                      </h4>

                      <div className="salas-grid">
                        {(salasDoAndar ?? []).map((sala) => (
                          <SalaCard
                            key={sala.id}
                            sala={sala}
                            inventarioId={inventario.id}
                            somenteLeitura={
                              inventario.status === "finalizado"
                            }
                            onAtualizado={recarregarInventario}
                          />
                        ))}
                      </div>
                    </section>
                  ))}
              </div>
            );
          })
        )}
      </section>

      {modalCadastroAberto && (
        <ModalCadastroSala
          inventarioId={inventario.id}
          onClose={() => setModalCadastroAberto(false)}
          onSave={recarregarInventario}
        />
      )}
    </main>
  );
}
