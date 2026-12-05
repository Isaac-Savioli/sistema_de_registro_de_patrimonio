import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { lerId, respostaErro } from "@/lib/api";
import {
  CAMPOS_BUSCA,
  type CampoBusca,
  type RespostaBusca,
  type ResultadoBusca,
} from "@/types/inventario";

const TAMANHO_MINIMO = 2;
const TAMANHO_MAXIMO = 120;
const LIMITE_RESULTADOS = 50;

/**
 * Colunas pesquisadas em cada filtro. Valores fixos (whitelist), nunca
 * vindos do usuário, então é seguro interpolá-los no SQL.
 * Todas são cobertas por índices GIN trigram (ILIKE '%termo%').
 */
const COLUNAS: Record<CampoBusca, readonly string[]> = {
  todos: ["r.nome_equipamento", "r.numero_patrimonio", "r.numero_serie"],
  nome: ["r.nome_equipamento"],
  patrimonio: ["r.numero_patrimonio"],
  serie: ["r.numero_serie"],
};

/** Escapa curingas do LIKE para que o termo seja tratado literalmente. */
function escaparLike(termo: string) {
  return termo.replace(/[\\%_]/g, "\\$&");
}

function ehCampoBusca(valor: string | null): valor is CampoBusca {
  return CAMPOS_BUSCA.includes(valor as CampoBusca);
}

/*
 * GET /api/inventarios/:id/busca?q=termo&campo=todos|nome|patrimonio|serie
 *
 * Ordenação por relevância:
 *   0 · correspondência exata (ex.: patrimônio lido pelo scanner)
 *   1 · começa com o termo
 *   2 · contém o termo
 */
export async function GET(
  request: NextRequest,
  { params }: RouteContext<"/api/inventarios/[id]/busca">
) {
  try {
    const inventarioId = lerId((await params).id);

    if (!inventarioId) {
      return respostaErro("ID de inventário inválido.", 400);
    }

    const { searchParams } = request.nextUrl;
    const termo = (searchParams.get("q") ?? "").trim();
    const campoParam = searchParams.get("campo") ?? "todos";

    if (!ehCampoBusca(campoParam)) {
      return respostaErro("Filtro de busca inválido.", 400);
    }

    if (termo.length < TAMANHO_MINIMO || termo.length > TAMANHO_MAXIMO) {
      return respostaErro(
        `Digite entre ${TAMANHO_MINIMO} e ${TAMANHO_MAXIMO} caracteres para buscar.`,
        400
      );
    }

    const colunas = COLUNAS[campoParam];
    const escapado = escaparLike(termo);

    // $1 inventário · $2 contém · $3 começa com · $4 exato
    const qualquer = (condicao: (coluna: string) => string) =>
      colunas.map(condicao).join(" OR ");

    const linhas = await sql.query(
      `
        SELECT
          JSON_BUILD_OBJECT(
            'id',                r.id,
            'numero_patrimonio', r.numero_patrimonio,
            'numero_serie',      r.numero_serie,
            'nome_equipamento',  r.nome_equipamento,
            'criado_em',         r.criado_em,
            'atualizado_em',     r.atualizado_em,
            'sala_id',           s.id,
            'sala_nome',         s.nome,
            'predio',            s.predio,
            'andar',             s.andar,
            'sala_recolhida',    rec.sala_id IS NOT NULL
          ) AS resultado,
          COUNT(*) OVER ()::INTEGER AS total
        FROM registros r
        INNER JOIN salas s
          ON s.id = r.sala_id
        LEFT JOIN inventario_salas_recolhidas rec
          ON rec.inventario_id = r.inventario_id
         AND rec.sala_id = r.sala_id
        WHERE r.inventario_id = $1
          AND (${qualquer((c) => `${c} ILIKE $2`)})
        ORDER BY
          CASE
            WHEN ${qualquer((c) => `LOWER(${c}) = LOWER($4)`)} THEN 0
            WHEN ${qualquer((c) => `${c} ILIKE $3`)} THEN 1
            ELSE 2
          END,
          r.nome_equipamento,
          r.id
        LIMIT ${LIMITE_RESULTADOS};
      `,
      [inventarioId, `%${escapado}%`, `${escapado}%`, termo]
    );

    const resposta: RespostaBusca = {
      termo,
      campo: campoParam,
      // COUNT(*) OVER () conta todos os encontrados, antes do LIMIT.
      total: (linhas[0]?.total as number | undefined) ?? 0,
      resultados: linhas.map((linha) => linha.resultado as ResultadoBusca),
    };

    return NextResponse.json(resposta);
  } catch (error) {
    console.error("Erro na busca de equipamentos:", error);
    return respostaErro("Não foi possível realizar a busca.", 500);
  }
}
