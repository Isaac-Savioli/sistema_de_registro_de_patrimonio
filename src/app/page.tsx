"use client";

import { useCallback, useEffect, useState } from "react";
import { ClipboardList, Plus, RefreshCw } from "lucide-react";
import InventarioCard from "@/components/inventarios/InventarioCard";
import ModalNovoInventario from "@/components/inventarios/ModalNovoInventario";
import { mensagemErro, requisitar } from "@/lib/requisicao";
import type { InventarioResumo } from "@/types/inventario";

function buscarInventarios() {
  return requisitar<InventarioResumo[]>("/api/inventarios");
}

export default function Home() {
  const [inventarios, setInventarios] = useState<InventarioResumo[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [criando, setCriando] = useState(false);

  const atualizar = useCallback(async () => {
    try {
      setCarregando(true);
      setErro("");
      setInventarios(await buscarInventarios());
    } catch (error) {
      setErro(mensagemErro(error, "Não foi possível carregar os inventários."));
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    let ativo = true;

    buscarInventarios()
      .then((dados) => ativo && setInventarios(dados))
      .catch((error) => {
        if (ativo) setErro(mensagemErro(error, "Não foi possível carregar os inventários."));
      })
      .finally(() => ativo && setCarregando(false));

    return () => {
      ativo = false;
    };
  }, []);

  const emAndamento = inventarios.filter((item) => item.status === "em_andamento");
  const finalizados = inventarios.filter((item) => item.status === "finalizado");
  const totalEquipamentos = inventarios.reduce(
    (total, item) => total + item.total_equipamentos,
    0
  );

  return (
    <main className="pagina">
      <header className="pagina-cabecalho">
        <div className="pagina-cabecalho-linha">
          <div className="pagina-cabecalho-texto">
            <span className="sobretitulo">Verificação de patrimônio</span>
            <h1 className="pagina-titulo">Inventários</h1>
            <p className="pagina-descricao">
              Acompanhe os levantamentos em andamento e consulte os já finalizados.
            </p>
          </div>

          <div className="pagina-acoes">
            <button
              type="button"
              className="btn btn-secundario"
              onClick={atualizar}
              disabled={carregando}
            >
              <RefreshCw size={16} className={carregando ? "girando" : undefined} aria-hidden />
              Atualizar
            </button>
            <button type="button" className="btn btn-primario" onClick={() => setCriando(true)}>
              <Plus size={17} aria-hidden />
              Novo inventário
            </button>
          </div>
        </div>
      </header>

      {erro && (
        <p className="alerta alerta-erro" role="alert">
          {erro}
        </p>
      )}

      <section className="metricas" aria-label="Resumo geral">
        <Metrica rotulo="Em andamento" valor={emAndamento.length} />
        <Metrica rotulo="Finalizados" valor={finalizados.length} />
        <Metrica rotulo="Total de inventários" valor={inventarios.length} />
        <Metrica rotulo="Equipamentos registrados" valor={totalEquipamentos} />
      </section>

      {carregando && inventarios.length === 0 ? (
        <div className="inventarios-grade" aria-busy="true">
          {[1, 2, 3].map((n) => (
            <div key={n} className="esqueleto esqueleto-inventario" />
          ))}
        </div>
      ) : inventarios.length === 0 ? (
        !erro && (
          <div className="vazio">
            <ClipboardList size={36} className="vazio-icone" aria-hidden />
            <p className="vazio-titulo">Nenhum inventário ainda</p>
            <p>Crie o primeiro levantamento para começar a registrar os equipamentos.</p>
            <button type="button" className="btn btn-primario" onClick={() => setCriando(true)}>
              <Plus size={17} aria-hidden />
              Criar primeiro inventário
            </button>
          </div>
        )
      ) : (
        <>
          <GrupoInventarios
            titulo="Em andamento"
            descricao="Continue de onde parou."
            inventarios={emAndamento}
            vazio="Nenhum inventário em andamento."
          />
          <GrupoInventarios
            titulo="Finalizados"
            descricao="Disponíveis para consulta e exportação."
            inventarios={finalizados}
            vazio="Nenhum inventário finalizado."
          />
        </>
      )}

      {criando && <ModalNovoInventario onFechar={() => setCriando(false)} />}
    </main>
  );
}

function Metrica({ rotulo, valor }: { rotulo: string; valor: number }) {
  return (
    <article className="metrica">
      <span className="metrica-rotulo">{rotulo}</span>
      <p className="metrica-valor">{valor}</p>
    </article>
  );
}

function GrupoInventarios({
  titulo,
  descricao,
  inventarios,
  vazio,
}: {
  titulo: string;
  descricao: string;
  inventarios: InventarioResumo[];
  vazio: string;
}) {
  return (
    <section className="secao">
      <div className="secao-cabecalho">
        <div>
          <h2 className="secao-titulo">
            {titulo} <span className="contador">{inventarios.length}</span>
          </h2>
          <p className="secao-descricao">{descricao}</p>
        </div>
      </div>

      {inventarios.length === 0 ? (
        <p className="vazio vazio-compacto">{vazio}</p>
      ) : (
        <div className="inventarios-grade">
          {inventarios.map((inventario) => (
            <InventarioCard key={inventario.id} inventario={inventario} />
          ))}
        </div>
      )}
    </section>
  );
}
