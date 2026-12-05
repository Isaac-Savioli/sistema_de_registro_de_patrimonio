"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import SalaCard from "./SalaCard";
import { rotuloAndar } from "@/lib/localizacao";
import type { Sala } from "@/types/inventario";

type Filtro = "todas" | "pendentes" | "recolhidas";

const FILTROS: { valor: Filtro; rotulo: string; aceita: (sala: Sala) => boolean }[] = [
  { valor: "todas", rotulo: "Todas", aceita: () => true },
  { valor: "pendentes", rotulo: "Pendentes", aceita: (sala) => !sala.recolhida },
  { valor: "recolhidas", rotulo: "Recolhidas", aceita: (sala) => sala.recolhida },
];

/** Agrupa as salas (já ordenadas pela API) por prédio e andar. */
function agrupar(salas: Sala[]) {
  const predios = new Map<number, Map<number, Sala[]>>();

  for (const sala of salas) {
    const andares = predios.get(sala.predio) ?? new Map<number, Sala[]>();
    andares.set(sala.andar, [...(andares.get(sala.andar) ?? []), sala]);
    predios.set(sala.predio, andares);
  }

  return [...predios].map(([predio, andares]) => ({ predio, andares: [...andares] }));
}

interface Props {
  salas: Sala[];
  podeAdicionar: boolean;
  onAdicionarSala: () => void;
  onAbrirSala: (salaId: number) => void;
}

export default function ListaSalas({
  salas,
  podeAdicionar,
  onAdicionarSala,
  onAbrirSala,
}: Props) {
  const [filtro, setFiltro] = useState<Filtro>("todas");

  const filtroAtual = FILTROS.find((opcao) => opcao.valor === filtro)!;
  const grupos = agrupar(salas.filter(filtroAtual.aceita));

  return (
    <section className="secao" aria-labelledby="salas-titulo">
      <div className="secao-cabecalho">
        <div>
          <h2 id="salas-titulo" className="secao-titulo">
            Salas
          </h2>
          <p className="secao-descricao">
            Abra uma sala para conferir e cadastrar os equipamentos.
          </p>
        </div>

        <div className="filtros" role="group" aria-label="Filtrar salas">
          {FILTROS.map((opcao) => (
            <button
              key={opcao.valor}
              type="button"
              className="filtro"
              aria-pressed={filtro === opcao.valor}
              onClick={() => setFiltro(opcao.valor)}
            >
              {opcao.rotulo}
              <span className="filtro-contagem">{salas.filter(opcao.aceita).length}</span>
            </button>
          ))}
        </div>
      </div>

      {grupos.length === 0 ? (
        <div className="vazio">
          <p className="vazio-titulo">
            {salas.length === 0
              ? "Nenhuma sala cadastrada"
              : `Nenhuma sala ${filtro === "pendentes" ? "pendente" : "recolhida"}`}
          </p>

          {salas.length === 0 && podeAdicionar && (
            <button type="button" className="btn btn-primario" onClick={onAdicionarSala}>
              <Plus size={17} aria-hidden />
              Adicionar sala
            </button>
          )}
        </div>
      ) : (
        grupos.map(({ predio, andares }) => (
          <div key={predio} className="predio">
            <h3 className="predio-titulo">Prédio {predio}</h3>

            {andares.map(([andar, salasDoAndar]) => (
              <div key={andar} className="andar">
                <h4 className="andar-titulo">
                  {rotuloAndar(andar)}
                  <span>{salasDoAndar.length}</span>
                </h4>

                <div className="salas-grade">
                  {salasDoAndar.map((sala) => (
                    <SalaCard key={sala.id} sala={sala} onAbrir={() => onAbrirSala(sala.id)} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        ))
      )}
    </section>
  );
}
