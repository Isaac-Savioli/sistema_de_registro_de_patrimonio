"use client";

import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type Ref,
  type SubmitEvent,
} from "react";
import { ChevronRight, LoaderCircle, MapPin, ScanLine, Search, X } from "lucide-react";
import ScannerCodigo from "@/components/ui/ScannerCodigo";
import { rotuloLocalizacao } from "@/lib/localizacao";
import { plural } from "@/lib/formatacao";
import { mensagemErro, requisitar } from "@/lib/requisicao";
import {
  CAMPOS_BUSCA,
  type CampoBusca,
  type RespostaBusca,
  type ResultadoBusca,
} from "@/types/inventario";

const TAMANHO_MINIMO = 2;

const FILTROS: Record<CampoBusca, { rotulo: string; placeholder: string }> = {
  todos: { rotulo: "Tudo", placeholder: "Nome, patrimônio ou número de série" },
  nome: { rotulo: "Nome", placeholder: "Ex.: Notebook Dell" },
  patrimonio: { rotulo: "Patrimônio", placeholder: "Ex.: 123456" },
  serie: { rotulo: "Nº de série", placeholder: "Ex.: 5CD1234XYZ" },
};

type Consulta = { termo: string; campo: CampoBusca };

type Estado =
  | { tipo: "ocioso" }
  | { tipo: "carregando" }
  | { tipo: "erro"; mensagem: string }
  | { tipo: "pronto"; resposta: RespostaBusca };

export interface BuscaHandle {
  /** Refaz a busca ativa (após cadastros, edições e exclusões). */
  atualizar: () => void;
}

interface Props {
  ref?: Ref<BuscaHandle>;
  inventarioId: number;
  onAbrirSala: (salaId: number, equipamentoId: number) => void;
}

export default function BuscaEquipamentos({ ref, inventarioId, onAbrirSala }: Props) {
  const [termo, setTermo] = useState("");
  const [campo, setCampo] = useState<CampoBusca>("todos");
  const [consulta, setConsulta] = useState<Consulta | null>(null);
  const [estado, setEstado] = useState<Estado>({ tipo: "ocioso" });
  const [lendo, setLendo] = useState(false);
  const requisicaoAtual = useRef<AbortController | null>(null);

  /** Faz a requisição, cancelando a anterior. Só altera estado após a resposta. */
  const executar = useCallback(
    async ({ termo, campo }: Consulta) => {
      requisicaoAtual.current?.abort();
      const controle = new AbortController();
      requisicaoAtual.current = controle;

      try {
        const parametros = new URLSearchParams({ q: termo, campo });
        const resposta = await requisitar<RespostaBusca>(
          `/api/inventarios/${inventarioId}/busca?${parametros}`,
          { signal: controle.signal }
        );
        setEstado({ tipo: "pronto", resposta });
      } catch (error) {
        if (!controle.signal.aborted) {
          setEstado({ tipo: "erro", mensagem: mensagemErro(error, "Não foi possível buscar.") });
        }
      }
    },
    [inventarioId]
  );

  function buscar({ termo, campo }: Consulta) {
    const limpo = termo.trim();

    if (limpo.length < TAMANHO_MINIMO) {
      setEstado({
        tipo: "erro",
        mensagem: `Digite pelo menos ${TAMANHO_MINIMO} caracteres para buscar.`,
      });
      return;
    }

    const nova = { termo: limpo, campo };
    setConsulta(nova);
    setEstado({ tipo: "carregando" });
    executar(nova);
  }

  useImperativeHandle(
    ref,
    () => ({
      atualizar: () => {
        if (consulta) executar(consulta);
      },
    }),
    [consulta, executar]
  );

  useEffect(() => () => requisicaoAtual.current?.abort(), []);

  function enviar(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    buscar({ termo, campo });
  }

  function trocarCampo(novo: CampoBusca) {
    setCampo(novo);
    if (consulta && termo.trim()) buscar({ termo, campo: novo });
  }

  function limpar() {
    requisicaoAtual.current?.abort();
    setTermo("");
    setConsulta(null);
    setEstado({ tipo: "ocioso" });
  }

  return (
    <section className="cartao busca" aria-labelledby="busca-titulo">
      <div className="secao-cabecalho">
        <div>
          <h2 id="busca-titulo" className="secao-titulo">
            Buscar equipamento
          </h2>
          <p className="secao-descricao">
            Localize em qual sala um equipamento foi registrado.
          </p>
        </div>
      </div>

      <form role="search" className="busca-form" onSubmit={enviar}>
        <div className="busca-barra">
          <div className="busca-campo">
            <Search size={18} className="busca-icone" aria-hidden />
            <input
              type="text"
              inputMode="search"
              enterKeyHint="search"
              className="entrada"
              value={termo}
              onChange={(event) => setTermo(event.target.value)}
              placeholder={FILTROS[campo].placeholder}
              aria-label="Termo de busca"
              maxLength={120}
              autoComplete="off"
              spellCheck={false}
            />
            {termo && (
              <button
                type="button"
                className="busca-limpar"
                onClick={limpar}
                aria-label="Limpar busca"
              >
                <X size={16} />
              </button>
            )}
          </div>

          <button
            type="button"
            className="btn btn-secundario"
            onClick={() => setLendo(true)}
            aria-label="Ler código pela câmera"
            title="Ler código pela câmera"
          >
            <ScanLine size={17} aria-hidden />
            <span className="ocultar-mobile">Ler código</span>
          </button>

          <button
            type="submit"
            className="btn btn-primario"
            disabled={estado.tipo === "carregando"}
          >
            Buscar
          </button>
        </div>

        <div className="filtros" role="group" aria-label="Buscar em">
          {CAMPOS_BUSCA.map((opcao) => (
            <button
              key={opcao}
              type="button"
              className="filtro"
              aria-pressed={campo === opcao}
              onClick={() => trocarCampo(opcao)}
            >
              {FILTROS[opcao].rotulo}
            </button>
          ))}
        </div>
      </form>

      <div aria-live="polite">
        <Resultados estado={estado} consulta={consulta} onAbrirSala={onAbrirSala} />
      </div>

      {lendo && (
        <ScannerCodigo
          titulo="Ler patrimônio ou série"
          onFechar={() => setLendo(false)}
          onLido={(valor) => {
            const campoLeitura = campo === "nome" ? "todos" : campo;
            setLendo(false);
            setTermo(valor);
            setCampo(campoLeitura);
            buscar({ termo: valor, campo: campoLeitura });
          }}
        />
      )}
    </section>
  );
}

function Resultados({
  estado,
  consulta,
  onAbrirSala,
}: {
  estado: Estado;
  consulta: Consulta | null;
  onAbrirSala: Props["onAbrirSala"];
}) {
  switch (estado.tipo) {
    case "ocioso":
      return null;

    case "carregando":
      return (
        <p className="busca-status">
          <LoaderCircle size={18} className="girando" aria-hidden />
          Buscando…
        </p>
      );

    case "erro":
      return <p className="alerta alerta-erro">{estado.mensagem}</p>;

    case "pronto": {
      const { resposta } = estado;

      if (resposta.total === 0) {
        return (
          <div className="vazio vazio-compacto">
            <p className="vazio-titulo">
              Nenhum equipamento encontrado para “{resposta.termo}”.
            </p>
            <p>Confira a digitação ou tente buscar em “Tudo”.</p>
          </div>
        );
      }

      return (
        <div className="resultados">
          <p className="resultados-resumo">
            <strong>{plural(resposta.total, "resultado", "resultados")}</strong> para “
            {resposta.termo}”
            {resposta.total > resposta.resultados.length &&
              ` · mostrando os ${resposta.resultados.length} mais relevantes`}
          </p>

          <ul className="resultados-lista">
            {resposta.resultados.map((resultado) => (
              <li key={resultado.id}>
                <ItemResultado
                  resultado={resultado}
                  termo={consulta?.termo ?? ""}
                  onAbrir={() => onAbrirSala(resultado.sala_id, resultado.id)}
                />
              </li>
            ))}
          </ul>
        </div>
      );
    }
  }
}

function ItemResultado({
  resultado,
  termo,
  onAbrir,
}: {
  resultado: ResultadoBusca;
  termo: string;
  onAbrir: () => void;
}) {
  return (
    <button type="button" className="resultado" onClick={onAbrir}>
      <span className="resultado-info">
        <span className="resultado-nome">
          <Destaque texto={resultado.nome_equipamento} termo={termo} />
        </span>

        <span className="codigos">
          <span>
            Patrimônio <Destaque texto={resultado.numero_patrimonio} termo={termo} />
          </span>
          {resultado.numero_serie && (
            <span>
              Série <Destaque texto={resultado.numero_serie} termo={termo} />
            </span>
          )}
        </span>

        <span className="resultado-local">
          <MapPin size={14} aria-hidden />
          {resultado.sala_nome} · {rotuloLocalizacao(resultado.predio, resultado.andar)}
          {resultado.sala_recolhida && <span className="selo selo-sucesso">Recolhida</span>}
        </span>
      </span>

      <span className="resultado-acao">
        Abrir sala
        <ChevronRight size={16} aria-hidden />
      </span>
    </button>
  );
}

/** Realça a primeira ocorrência do termo (sem diferenciar maiúsculas). */
function Destaque({ texto, termo }: { texto: string; termo: string }) {
  const inicio = termo ? texto.toLowerCase().indexOf(termo.toLowerCase()) : -1;

  if (inicio < 0) return <>{texto}</>;

  const fim = inicio + termo.length;

  return (
    <>
      {texto.slice(0, inicio)}
      <mark>{texto.slice(inicio, fim)}</mark>
      {texto.slice(fim)}
    </>
  );
}
