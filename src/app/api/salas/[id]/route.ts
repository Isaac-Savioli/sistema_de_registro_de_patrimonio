
import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const salaId = Number(id);

    if (!Number.isSafeInteger(salaId) || salaId <= 0) {
      return NextResponse.json(
        { erro: "Identificador de sala inválido." },
        { status: 400 }
      );
    }

    const body = await request.json();
    const { recolhida, senha, inventario_id } = body;

    if (typeof recolhida !== "boolean") {
      return NextResponse.json(
        { erro: "Informe uma situação válida para a sala." },
        { status: 400 }
      );
    }

    if (
      !Number.isSafeInteger(inventario_id) ||
      inventario_id <= 0
    ) {
      return NextResponse.json(
        { erro: "Identificador de inventário inválido." },
        { status: 400 }
      );
    }

    if (
      !process.env.UPDATE_PASSWORD ||
      senha !== process.env.UPDATE_PASSWORD
    ) {
      return NextResponse.json(
        { erro: "Senha administrativa incorreta." },
        { status: 401 }
      );
    }

    const resultado = await sql`
      WITH inventario AS MATERIALIZED (
        SELECT id
        FROM inventarios
        WHERE id = ${inventario_id}
          AND status = 'em_andamento'
        FOR UPDATE
      ),

      sala_existente AS MATERIALIZED (
        SELECT id
        FROM salas
        WHERE id = ${salaId}
      ),

      atualizada AS (
        UPDATE salas
        SET recolhida = ${recolhida}
        WHERE id = ${salaId}
          AND EXISTS (
            SELECT 1 FROM inventario
          )
        RETURNING id, nome, predio, andar, recolhida
      )

      SELECT
        EXISTS (
          SELECT 1 FROM inventario
        ) AS inventario_ativo,

        EXISTS (
          SELECT 1 FROM sala_existente
        ) AS sala_existe,

        (
          SELECT row_to_json(a)
          FROM atualizada a
        ) AS sala;
    `;

    const dados = resultado[0];

    if (!dados.inventario_ativo) {
      return NextResponse.json(
        {
          erro:
            "Este inventário não está em andamento. Não é possível alterar a situação da sala.",
        },
        { status: 409 }
      );
    }

    if (!dados.sala_existe) {
      return NextResponse.json(
        { erro: "Sala não encontrada." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      mensagem: "Situação da sala atualizada com sucesso.",
      sala: dados.sala,
    });
  } catch (error) {
    console.error("Erro ao atualizar sala:", error);

    return NextResponse.json(
      { erro: "Não foi possível atualizar a sala." },
      { status: 500 }
    );
  }
}
