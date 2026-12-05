import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import {
  lerCorpo,
  lerId,
  respostaErro,
  textoObrigatorio,
  textoOpcional,
  violouUnicidade,
} from "@/lib/api";

// GET: consultar patrimônios (filtros opcionais: inventarioId, salaId)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const filtros: string[] = [];
    const valores: number[] = [];

    for (const [parametro, coluna, rotulo] of [
      ["inventarioId", "r.inventario_id", "inventário"],
      ["salaId", "r.sala_id", "sala"],
    ] as const) {
      const bruto = searchParams.get(parametro);
      if (bruto === null) continue;

      const id = lerId(bruto);
      if (!id) return respostaErro(`ID de ${rotulo} inválido.`, 400);

      valores.push(id);
      filtros.push(`${coluna} = $${valores.length}`);
    }

    const where = filtros.length ? `WHERE ${filtros.join(" AND ")}` : "";

    const resultado = await sql.query(
      `
        SELECT
          r.id,
          r.numero_patrimonio,
          r.numero_serie,
          r.nome_equipamento,
          r.inventario_id,
          r.sala_id,
          r.criado_em,
          r.atualizado_em,
          i.nome AS nome_inventario,
          s.nome AS nome_sala,
          s.predio,
          s.andar
        FROM registros r
        INNER JOIN inventarios i ON i.id = r.inventario_id
        INNER JOIN salas s       ON s.id = r.sala_id
        ${where}
        ORDER BY r.inventario_id DESC, s.predio, s.andar, s.id, r.numero_patrimonio;
      `,
      valores
    );

    return NextResponse.json(resultado);
  } catch (error) {
    console.error("Erro ao consultar patrimônios:", error);
    return respostaErro("Não foi possível consultar os patrimônios.", 500);
  }
}

type EquipamentoEntrada = {
  numero_patrimonio: string;
  numero_serie: string | null;
  nome_equipamento: string;
};

const LIMITE_POR_CADASTRO = 200;

function normalizarEquipamento(bruto: unknown): EquipamentoEntrada | string {
  const item = (bruto ?? {}) as Record<string, unknown>;

  const numero_patrimonio = textoObrigatorio(item.numero_patrimonio, 80);
  if (!numero_patrimonio) return "Existe um número de patrimônio inválido.";

  const numero_serie = textoOpcional(item.numero_serie, 80);
  if (numero_serie === undefined) return "Existe um número de série inválido (máx. 80 caracteres).";

  const nome_equipamento = textoObrigatorio(item.nome_equipamento, 120);
  if (!nome_equipamento) return "Existe um nome de equipamento inválido.";

  return { numero_patrimonio, numero_serie, nome_equipamento };
}

// POST: cadastrar um ou mais patrimônios em uma sala
export async function POST(request: NextRequest) {
  try {
    const corpo = await lerCorpo(request);
    const inventarioId = lerId(corpo?.inventario_id);
    const salaId = lerId(corpo?.sala_id);

    if (!inventarioId || !salaId) {
      return respostaErro("Informe um inventário e uma sala válidos.", 400);
    }

    const lista = corpo?.equipamentos;

    if (!Array.isArray(lista) || lista.length === 0) {
      return respostaErro("Informe pelo menos um equipamento.", 400);
    }

    if (lista.length > LIMITE_POR_CADASTRO) {
      return respostaErro(
        `O limite é de ${LIMITE_POR_CADASTRO} equipamentos por cadastro.`,
        400
      );
    }

    const equipamentos: EquipamentoEntrada[] = [];

    for (const bruto of lista) {
      const resultado = normalizarEquipamento(bruto);
      if (typeof resultado === "string") return respostaErro(resultado, 400);
      equipamentos.push(resultado);
    }

    const numeros = equipamentos.map((e) => e.numero_patrimonio.toLowerCase());

    if (new Set(numeros).size !== numeros.length) {
      return respostaErro("Existem patrimônios duplicados neste cadastro.", 409);
    }

    // Validações e inserção em uma única ida ao banco
    const [dados] = await sql`
      WITH entrada AS MATERIALIZED (
        SELECT *
        FROM jsonb_to_recordset(${JSON.stringify(equipamentos)}::jsonb)
          AS e(numero_patrimonio TEXT, numero_serie TEXT, nome_equipamento TEXT)
      ),
      inventario AS MATERIALIZED (
        SELECT status FROM inventarios WHERE id = ${inventarioId} FOR UPDATE
      ),
      duplicados AS MATERIALIZED (
        SELECT DISTINCT r.numero_patrimonio
        FROM registros r
        INNER JOIN entrada e
          ON LOWER(r.numero_patrimonio) = LOWER(e.numero_patrimonio)
        WHERE r.inventario_id = ${inventarioId}
      ),
      validacao AS MATERIALIZED (
        SELECT CASE
          WHEN NOT EXISTS (SELECT 1 FROM inventario)
            THEN 'INVENTARIO_NAO_ENCONTRADO'
          WHEN (SELECT status FROM inventario) <> 'em_andamento'
            THEN 'INVENTARIO_FINALIZADO'
          WHEN NOT EXISTS (SELECT 1 FROM salas WHERE id = ${salaId})
            THEN 'SALA_NAO_ENCONTRADA'
          WHEN EXISTS (
            SELECT 1 FROM inventario_salas_recolhidas
            WHERE inventario_id = ${inventarioId} AND sala_id = ${salaId}
          )
            THEN 'SALA_RECOLHIDA'
          WHEN EXISTS (SELECT 1 FROM duplicados)
            THEN 'PATRIMONIO_DUPLICADO'
        END AS erro
      ),
      cadastrados AS (
        INSERT INTO registros (inventario_id, sala_id, numero_patrimonio, numero_serie, nome_equipamento)
        SELECT ${inventarioId}, ${salaId}, e.numero_patrimonio, e.numero_serie, e.nome_equipamento
        FROM entrada e
        CROSS JOIN validacao v
        WHERE v.erro IS NULL
        RETURNING id, inventario_id, sala_id, numero_patrimonio, numero_serie,
                  nome_equipamento, criado_em, atualizado_em
      )
      SELECT
        v.erro,
        COALESCE((SELECT JSON_AGG(numero_patrimonio) FROM duplicados), '[]'::JSON) AS duplicados,
        COALESCE((SELECT JSON_AGG(c ORDER BY c.id) FROM cadastrados c), '[]'::JSON) AS registros
      FROM validacao v;
    `;

    switch (dados.erro) {
      case "INVENTARIO_NAO_ENCONTRADO":
        return respostaErro("Inventário não encontrado.", 404);
      case "INVENTARIO_FINALIZADO":
        return respostaErro("Não é possível cadastrar em um inventário finalizado.", 409);
      case "SALA_NAO_ENCONTRADA":
        return respostaErro("Sala não encontrada.", 404);
      case "SALA_RECOLHIDA":
        return respostaErro("Esta sala já foi recolhida. Reabra-a para cadastrar.", 409);
      case "PATRIMONIO_DUPLICADO":
        return respostaErro(
          "Este patrimônio já está cadastrado neste inventário.",
          409,
          { duplicados: dados.duplicados }
        );
    }

    return NextResponse.json(
      {
        mensagem: "Patrimônios cadastrados com sucesso.",
        total_cadastrado: dados.registros.length,
        registros: dados.registros,
      },
      { status: 201 }
    );
  } catch (error) {
    if (violouUnicidade(error)) {
      return respostaErro("Este patrimônio já está cadastrado neste inventário.", 409);
    }

    console.error("Erro ao cadastrar patrimônios:", error);
    return respostaErro("Não foi possível cadastrar os patrimônios.", 500);
  }
}
