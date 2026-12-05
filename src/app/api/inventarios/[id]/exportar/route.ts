import type { NextRequest } from "next/server";
import writeXlsxFile, {
  getSheetData,
  type Cell,
  type Column,
  type Sheet,
} from "write-excel-file/node";
import { lerId, respostaErro } from "@/lib/api";
import { obterInventario } from "@/lib/inventarios";
import { FUSO_HORARIO } from "@/lib/formatacao";
import { rotuloAndar } from "@/lib/localizacao";
import type { Equipamento, Inventario, Sala } from "@/types/inventario";

type Aba = Sheet<Buffer>;

const FORMATO_DATA_HORA = "dd/mm/yyyy hh:mm";

/**
 * O Excel não guarda fuso horário: converte o instante para uma data
 * cujos componentes UTC são o horário local de Brasília.
 */
function horarioLocal(data: string | null | undefined): Date | undefined {
  if (!data) return undefined;

  const partes = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: FUSO_HORARIO,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    })
      .formatToParts(new Date(data))
      .map(({ type, value }) => [type, Number(value)])
  );

  return new Date(
    Date.UTC(
      partes.year,
      partes.month - 1,
      partes.day,
      partes.hour,
      partes.minute,
      partes.second
    )
  );
}

/* ---------- Células ---------- */

const cabecalho = (valor: string): Cell => ({
  value: valor,
  fontWeight: "bold",
  textColor: "#ffffff",
  backgroundColor: "#171717",
});

// Formato texto ("@") preserva zeros à esquerda e números longos.
const texto = (valor: string | null): Cell => ({
  value: valor ?? "",
  type: String,
  format: "@",
});

const dataHora = (valor: string | null | undefined): Cell =>
  valor
    ? { value: horarioLocal(valor), type: Date, format: FORMATO_DATA_HORA }
    : "—";

const situacaoSala = (sala: Sala) => (sala.recolhida ? "Recolhida" : "Pendente");

/* ---------- Abas ---------- */

/** Monta uma aba a partir de objetos e colunas tipadas. */
function aba<T>(nome: string, objetos: T[], colunas: Column<T>[]): Aba {
  return {
    sheet: nome,
    stickyRowsCount: 1,
    columns: colunas,
    data: getSheetData(objetos, colunas),
  };
}

type LinhaEquipamento = { sala: Sala; equipamento: Equipamento };

function abaEquipamentos(inventario: Inventario) {
  const linhas = inventario.salas.flatMap((sala) =>
    sala.equipamentos.map((equipamento) => ({ sala, equipamento }))
  );

  return aba<LinhaEquipamento>("Equipamentos", linhas, [
    { header: cabecalho("Prédio"), width: 9, cell: ({ sala }) => sala.predio },
    { header: cabecalho("Andar"), width: 11, cell: ({ sala }) => rotuloAndar(sala.andar) },
    { header: cabecalho("Sala"), width: 26, cell: ({ sala }) => sala.nome },
    { header: cabecalho("Situação da sala"), width: 16, cell: ({ sala }) => situacaoSala(sala) },
    { header: cabecalho("Nº patrimônio"), width: 18, cell: ({ equipamento }) => texto(equipamento.numero_patrimonio) },
    { header: cabecalho("Nº de série"), width: 22, cell: ({ equipamento }) => texto(equipamento.numero_serie) },
    { header: cabecalho("Equipamento"), width: 36, cell: ({ equipamento }) => equipamento.nome_equipamento },
    { header: cabecalho("Cadastrado em"), width: 18, cell: ({ equipamento }) => dataHora(equipamento.criado_em) },
    { header: cabecalho("Atualizado em"), width: 18, cell: ({ equipamento }) => dataHora(equipamento.atualizado_em) },
  ]);
}

function abaSalas(inventario: Inventario) {
  return aba<Sala>("Salas", inventario.salas, [
    { header: cabecalho("Prédio"), width: 9, cell: (sala) => sala.predio },
    { header: cabecalho("Andar"), width: 11, cell: (sala) => rotuloAndar(sala.andar) },
    { header: cabecalho("Sala"), width: 26, cell: (sala) => sala.nome },
    { header: cabecalho("Situação"), width: 12, cell: (sala) => situacaoSala(sala) },
    { header: cabecalho("Recolhida em"), width: 18, cell: (sala) => dataHora(sala.recolhida_em) },
    { header: cabecalho("Equipamentos"), width: 14, cell: (sala) => sala.total_equipamentos },
  ]);
}

function abaResumo(inventario: Inventario): Aba {
  const linha = (rotulo: string, valor: Cell): Cell[] => [
    { value: rotulo, fontWeight: "bold" },
    valor,
  ];

  return {
    sheet: "Resumo",
    columns: [{ width: 26 }, { width: 48 }],
    data: [
      linha("Inventário", `#${inventario.id} · ${inventario.nome}`),
      linha("Descrição", inventario.descricao ?? "—"),
      linha("Situação", inventario.status === "finalizado" ? "Finalizado" : "Em andamento"),
      linha("Criado em", dataHora(inventario.data_criacao)),
      linha("Finalizado em", dataHora(inventario.data_finalizacao)),
      linha("Equipamentos cadastrados", inventario.total_equipamentos),
      linha("Salas com equipamentos", inventario.total_salas_utilizadas),
      linha("Salas recolhidas", `${inventario.total_salas_recolhidas} de ${inventario.total_salas}`),
      linha("Exportado em", dataHora(new Date().toISOString())),
    ],
  };
}

function nomeArquivo(inventario: Inventario) {
  const slug = inventario.nome
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);

  return `inventario-${inventario.id}${slug ? `-${slug}` : ""}.xlsx`;
}

// GET: baixa o inventário como planilha .xlsx (em andamento ou finalizado)
export async function GET(
  _request: NextRequest,
  { params }: RouteContext<"/api/inventarios/[id]/exportar">
) {
  try {
    const inventarioId = lerId((await params).id);

    if (!inventarioId) {
      return respostaErro("ID de inventário inválido.", 400);
    }

    const inventario = await obterInventario(inventarioId);

    if (!inventario) {
      return respostaErro("Inventário não encontrado.", 404);
    }

    const buffer = await writeXlsxFile([
      abaEquipamentos(inventario),
      abaSalas(inventario),
      abaResumo(inventario),
    ]).toBuffer();

    return new Response(new Uint8Array(buffer), {
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${nomeArquivo(inventario)}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Erro ao exportar inventário:", error);
    return respostaErro("Não foi possível exportar o inventário.", 500);
  }
}
