"use client";

import { useEffect, useState, type FormEvent } from "react";
import { X, RefreshCw, PlusCircleIcon} from "lucide-react";

type Inventario = {
  id: number;
  nome: string;
  descricao: string | null;
  status: "em_andamento" | "finalizado";
  data_criacao: string;
  data_finalizacao: string | null;
  total_equipamentos: number;
  total_salas_utilizadas: number;
};

// Busca os inventários na API
async function buscarInventarios(): Promise<Inventario[]> {
  const resposta = await fetch("/api/inventarios", {
    cache: "no-store",
  });

  const contentType = resposta.headers.get("content-type");

  if (!contentType?.includes("application/json")) {
    const texto = await resposta.text();

    console.error("Resposta inesperada da API:", texto);

    throw new Error(
      `A API retornou uma resposta inválida. HTTP ${resposta.status}.`
    );
  }

  const dados = await resposta.json();

  if (!resposta.ok) {
    throw new Error(
      dados.erro || "Erro ao carregar inventários."
    );
  }

  if (!Array.isArray(dados)) {
    throw new Error("Formato de resposta da API inválido.");
  }

  return dados;
}

export default function Home() {
  const [inventarios, setInventarios] = useState<Inventario[]>([]);

  const [carregando, setCarregando] = useState(true);
  const [criando, setCriando] = useState(false);
  const [salvando, setSalvando] = useState(false);

  const [nome, setNome] = useState("");
  const [descricao, setDescricao] = useState("");

  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");

  // Carregamento inicial
  useEffect(() => {
    let ativo = true;

    buscarInventarios()
      .then((dados) => {
        if (ativo) {
          setInventarios(dados);
        }
      })
      .catch((error) => {
        if (ativo) {
          setErro(
            error instanceof Error
              ? error.message
              : "Não foi possível carregar os inventários."
          );
        }
      })
      .finally(() => {
        if (ativo) {
          setCarregando(false);
        }
      });

    return () => {
      ativo = false;
    };
  }, []);

  // Atualizar listagem
  async function carregarInventarios() {
    try {
      setCarregando(true);
      setErro("");

      const dados = await buscarInventarios();

      setInventarios(dados);
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível carregar os inventários."
      );
    } finally {
      setCarregando(false);
    }
  }

  // Criar inventário
  async function criarInventario(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setErro("");
    setSucesso("");

    if (!nome.trim()) {
      setErro("Informe o nome do inventário.");
      return;
    }

    try {
      setSalvando(true);

      const resposta = await fetch("/api/inventarios", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          nome: nome.trim(),
          descricao: descricao.trim(),
        }),
      });

      const contentType = resposta.headers.get("content-type");

      if (!contentType?.includes("application/json")) {
        throw new Error(
          `A API retornou uma resposta inválida. HTTP ${resposta.status}.`
        );
      }

      const dados = await resposta.json();

      if (!resposta.ok) {
        throw new Error(
          dados.erro || "Não foi possível criar o inventário."
        );
      }

      setNome("");
      setDescricao("");
      setCriando(false);
      setSucesso("Inventário criado com sucesso!");

      await carregarInventarios();
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Erro ao criar inventário."
      );
    } finally {
      setSalvando(false);
    }
  }

  // Indicadores
  const emAndamento = inventarios.filter(
    (item) => item.status === "em_andamento"
  ).length;

  const finalizados = inventarios.filter(
    (item) => item.status === "finalizado"
  ).length;

  const totalEquipamentos = inventarios.reduce(
    (total, item) => total + Number(item.total_equipamentos || 0),
    0
  );

  // Formatação de datas
  function formatarData(data: string) {
    return new Date(data).toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  }

  return (
    <main className="container">

      {/* CABEÇALHO */}
      <header className="header">
        <div>
          <span className="eyebrow">
            SISTEMA DE VERIFICAÇÃO DE PATRIMÔNIO
          </span>

          <h1>Inventários</h1>

          <p>
            Gerencie os levantamentos patrimoniais da instituição.
          </p>
        </div>

        <button
          className="primaryButton"
          onClick={() => {
            setCriando(!criando);
            setErro("");
            setSucesso("");
          }}
        >
          <span><PlusCircleIcon size={20} /></span>
          Novo inventário
        </button>
      </header>

      {/* MENSAGENS */}
      {erro && (
        <div className="errorMessage">
          {erro}
        </div>
      )}

      {sucesso && (
        <div className="successMessage">
          {sucesso}
        </div>
      )}

      {/* INDICADORES */}
      <section className="stats">

        <article className="statCard">
          <span>Total de inventários</span>
          <strong>{inventarios.length}</strong>
        </article>

        <article className="statCard">
          <span>Em andamento</span>
          <strong>{emAndamento}</strong>
        </article>

        <article className="statCard">
          <span>Finalizados</span>
          <strong>{finalizados}</strong>
        </article>

        <article className="statCard">
          <span>Registros contabilizados</span>
          <strong>{totalEquipamentos}</strong>
        </article>

      </section>

      {/* FORMULÁRIO DE CRIAÇÃO */}
      {criando && (
        <section className="formCard">

          <div className="formHeader">
            <div>
              <h2>Novo inventário</h2>
              <p>
                Informe os dados do novo levantamento patrimonial.
              </p>
            </div>

            <button
              className="closeButton"
              onClick={() => setCriando(false)}
              type="button"
              aria-label="Fechar formulário"
            >
              <X size={18} />
            </button>
          </div>

          <form onSubmit={criarInventario}>

            <label htmlFor="nome">
              Nome do inventário
            </label>

            <input
              id="nome"
              type="text"
              placeholder="Ex.: Inventário Geral - Novembro 2026"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              maxLength={120}
              required
            />

            <label htmlFor="descricao">
              Descrição (opcional)
            </label>

            <textarea
              id="descricao"
              placeholder="Descreva o objetivo deste levantamento..."
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              rows={3}
            />

            <div className="formActions">

              <button
                type="button"
                className="secondaryButton"
                onClick={() => setCriando(false)}
              >
                Cancelar
              </button>

              <button
                type="submit"
                className="primaryButton"
                disabled={salvando}
              >
                {salvando ? "Criando..." : "Criar inventário"}
              </button>

            </div>
          </form>
        </section>
      )}

      {/* LISTAGEM DE INVENTÁRIOS */}
      <section className="listSection">

        <div className="sectionHeader">
          <div>
            <h2>Seus inventários</h2>
            <p>
              Histórico de levantamentos patrimoniais.
            </p>
          </div>

          <button
            className="refreshButton"
            onClick={carregarInventarios}
            disabled={carregando}
          >
            ↻ Atualizar
          </button>
        </div>

        {carregando ? (

          <div className="emptyState">
            Carregando inventários...
          </div>

        ) : inventarios.length === 0 ? (

          <div className="emptyState">

            <div className="emptyIcon">▤</div>

            <h3>Nenhum inventário encontrado</h3>

            <p>
              Crie seu primeiro inventário para começar a
              contabilizar os patrimônios.
            </p>

            <button
              className="primaryButton"
              onClick={() => setCriando(true)}
            >
              + Criar primeiro inventário
            </button>

          </div>

        ) : (

          <div className="inventoryGrid">

            {inventarios.map((inventario) => (

              <article
                key={inventario.id}
                className="inventoryCard"
              >

                <div className="cardTop">

                  <span className="cardId">
                    INVENTÁRIO #
                    {String(inventario.id).padStart(3, "0")}
                  </span>

                  <span
                    className={
                      inventario.status === "em_andamento"
                        ? "statusActive"
                        : "statusFinished"
                    }
                  >
                    {inventario.status === "em_andamento"
                      ? "Em andamento"
                      : "Finalizado"}
                  </span>

                </div>

                <h3>{inventario.nome}</h3>

                <p className="description">
                  {inventario.descricao ||
                    "Nenhuma descrição informada."}
                </p>

                <div className="cardDate">
                  Criado em {formatarData(inventario.data_criacao)}
                </div>

                <div className="cardStats">

                  <div>
                    <strong>
                      {inventario.total_equipamentos}
                    </strong>
                    <span>Equipamentos</span>
                  </div>

                  <div>
                    <strong>
                      {inventario.total_salas_utilizadas}
                    </strong>
                    <span>Salas utilizadas</span>
                  </div>

                </div>

                <a
                  href={`/inventarios/${inventario.id}`}
                  className="openButton"
                >
                  {inventario.status === "em_andamento"
                    ? "Continuar inventário"
                    : "Visualizar inventário"}

                  <span>→</span>
                </a>

              </article>

            ))}

          </div>

        )}

      </section>

    </main>
  );
}
