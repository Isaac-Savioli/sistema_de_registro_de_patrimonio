import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";

// GET: Listar todos os inventários
export async function GET() {
  try {
    const inventarios = await sql`
      WITH resumo AS (
        SELECT
          inventario_id,
          COUNT(*)::INTEGER AS total_equipamentos,
          COUNT(DISTINCT sala_id)::INTEGER AS total_salas_utilizadas
        FROM registros
        GROUP BY inventario_id
      )

      SELECT
        i.id,
        i.nome,
        i.descricao,
        i.status,
        i.data_criacao,
        i.data_finalizacao,

        COALESCE(
          r.total_equipamentos,
          0
        ) AS total_equipamentos,

        COALESCE(
          r.total_salas_utilizadas,
          0
        ) AS total_salas_utilizadas

      FROM inventarios i

      LEFT JOIN resumo r
        ON r.inventario_id = i.id

      ORDER BY i.data_criacao DESC, i.id DESC;
    `;

    return NextResponse.json(inventarios);

  } catch (error) {
    console.error("Erro ao listar inventários:", error);

    return NextResponse.json(
      {
        erro: "Não foi possível carregar os inventários.",
      },
      { status: 500 }
    );
  }
}


// POST: Criar um novo inventário
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const { nome, descricao } = body;

    // Validação do nome
    if (
      typeof nome !== "string" ||
      !nome.trim() ||
      nome.trim().length > 120
    ) {
      return NextResponse.json(
        {
          erro: "O nome é obrigatório e deve possuir até 120 caracteres.",
        },
        { status: 400 }
      );
    }

    // Validação da descrição
    if (
      descricao !== undefined &&
      descricao !== null &&
      typeof descricao !== "string"
    ) {
      return NextResponse.json(
        { erro: "A descrição deve ser um texto válido." },
        { status: 400 }
      );
    }

    const resultado = await sql.query(
      `
        INSERT INTO inventarios (
          nome,
          descricao
        )
        VALUES ($1, $2)
        RETURNING
          id,
          nome,
          descricao,
          status,
          data_criacao,
          data_finalizacao;
      `,
      [
        nome.trim(),
        descricao?.trim() || null,
      ]
    );

    return NextResponse.json(
      {
        mensagem: "Inventário criado com sucesso!",
        inventario: resultado[0],
      },
      { status: 201 }
    );

  } catch (error) {
    console.error("Erro ao criar inventário:", error);

    return NextResponse.json(
      { erro: "Erro interno ao criar inventário." },
      { status: 500 }
    );
  }
}
