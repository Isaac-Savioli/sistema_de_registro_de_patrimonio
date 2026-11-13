import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";

export async function GET() {
  try {
    const resultado = await sql`
      SELECT
        s.id,
        s.nome,
        s.predio,
        s.andar,
        s.recolhida,
        COUNT(r.id)::INTEGER AS total_equipamentos
      FROM salas s
      LEFT JOIN registros r
        ON r.sala_id = s.id
      GROUP BY
        s.id,
        s.nome,
        s.predio,
        s.andar,
        s.recolhida
      ORDER BY
        s.predio,
        s.andar,
        s.id;
    `;

    return NextResponse.json(resultado);
  } catch (error) {
    console.error("Erro ao consultar salas:", error);

    return NextResponse.json(
      { erro: "Não foi possível consultar as salas." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const nome =
      typeof body.nome === "string" ? body.nome.trim() : "";

    const predio = body.predio;
    const andar = body.andar;
    const inventarioId = body.inventario_id;

    if (!nome || nome.length > 120) {
      return NextResponse.json(
        { erro: "Informe um nome de sala válido (até 120 caracteres)." },
        { status: 400 }
      );
    }

    if (
      !Number.isSafeInteger(predio) ||
      ![1, 2].includes(predio) ||
      !Number.isSafeInteger(andar) ||
      ![0, 1].includes(andar)
    ) {
      return NextResponse.json(
        {
          erro: "O prédio deve ser 1 ou 2, e o andar deve ser 0 (térreo) ou 1.",
        },
        { status: 400 }
      );
    }

    if (!Number.isSafeInteger(inventarioId) || inventarioId <= 0) {
      return NextResponse.json(
        { erro: "Informe um inventário válido." },
        { status: 400 }
      );
    }

    const resultado = await sql`
      WITH inventario AS MATERIALIZED (
        SELECT id, status
        FROM inventarios
        WHERE id = ${inventarioId}
        FOR UPDATE
      ),
      inserida AS (
        INSERT INTO salas (
          nome,
          predio,
          andar,
          recolhida
        )
        SELECT
          ${nome},
          ${predio},
          ${andar},
          FALSE
        FROM inventario
        WHERE status = 'em_andamento'
        RETURNING
          id,
          nome,
          predio,
          andar,
          recolhida
      )
      SELECT
        CASE
          WHEN NOT EXISTS (SELECT 1 FROM inventario)
            THEN 'INVENTARIO_NAO_ENCONTRADO'
          WHEN (SELECT status FROM inventario) <> 'em_andamento'
            THEN 'INVENTARIO_FINALIZADO'
          ELSE NULL
        END AS erro,
        (
          SELECT row_to_json(inserida)
          FROM inserida
        ) AS sala;
    `;

    const dados = resultado[0];

    if (dados.erro === "INVENTARIO_NAO_ENCONTRADO") {
      return NextResponse.json(
        { erro: "Inventário não encontrado." },
        { status: 404 }
      );
    }

    if (dados.erro === "INVENTARIO_FINALIZADO") {
      return NextResponse.json(
        { erro: "Não é possível adicionar salas a um inventário finalizado." },
        { status: 409 }
      );
    }

    return NextResponse.json(
      {
        mensagem: "Sala cadastrada com sucesso.",
        sala: dados.sala,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Erro ao cadastrar sala:", error);

    return NextResponse.json(
      { erro: "Não foi possível cadastrar a sala." },
      { status: 500 }
    );
  }
}