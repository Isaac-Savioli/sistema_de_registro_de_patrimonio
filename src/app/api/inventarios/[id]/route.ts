import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";

type Context = {
  params: Promise<{ id: string }>;
};

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

type PatchBody = {
  nome?: string;
  descricao?: string | null;
  finalizar?: boolean;
};

// GET - Consultar um inventário completo
export async function GET(
  request: NextRequest,
  { params }: RouteContext
) {
  try {
    const { id } = await params;

    // Validar ID
    const inventarioId = Number(id);

    if (
      !Number.isSafeInteger(inventarioId) ||
      inventarioId <= 0
    ) {
      return NextResponse.json(
        { erro: "ID de inventário inválido." },
        { status: 400 }
      );
    }

    const resultado = await sql`
      WITH inventario_info AS (
        SELECT
          i.id,
          i.nome,
          i.descricao,
          i.status,
          i.data_criacao,
          i.data_finalizacao,

          COUNT(r.id)::INTEGER AS total_equipamentos,

          COUNT(DISTINCT r.sala_id)::INTEGER
            AS total_salas_utilizadas

        FROM inventarios i

        LEFT JOIN registros r
          ON r.inventario_id = i.id

        WHERE i.id = ${inventarioId}

        GROUP BY i.id
      ),

      equipamentos_por_sala AS (
        SELECT
          r.sala_id,

          COUNT(*)::INTEGER AS total_equipamentos,

          JSON_AGG(
            JSON_BUILD_OBJECT(
              'id', r.id,
              'numero_patrimonio', r.numero_patrimonio,
              'nome_equipamento', r.nome_equipamento,
              'criado_em', r.criado_em,
              'atualizado_em', r.atualizado_em
            )
            ORDER BY r.id
          ) AS equipamentos

        FROM registros r

        WHERE r.inventario_id = ${inventarioId}

        GROUP BY r.sala_id
      ),

      salas_info AS (
SELECT
  COUNT(*)::INTEGER AS total_salas,

  COUNT(*) FILTER (
    WHERE s.recolhida = TRUE
  )::INTEGER AS total_salas_recolhidas,

          COALESCE(
            JSON_AGG(
              JSON_BUILD_OBJECT(
                'id', s.id,
                'nome', s.nome,
                'predio', s.predio,
                'andar', s.andar,
                'recolhida', s.recolhida,

                'total_equipamentos',
                  COALESCE(e.total_equipamentos, 0),

                'equipamentos',
                  COALESCE(e.equipamentos, '[]'::JSON)
              )
              ORDER BY s.predio, s.andar, s.nome
            ),
            '[]'::JSON
          ) AS salas

        FROM salas s

        LEFT JOIN equipamentos_por_sala e
          ON e.sala_id = s.id
      )

      SELECT
        i.*,
        s.total_salas,
        s.total_salas_recolhidas,
        s.salas

      FROM inventario_info i

      CROSS JOIN salas_info s;
    `;

    // Inventário não encontrado
    if (resultado.length === 0) {
      return NextResponse.json(
        { erro: "Inventário não encontrado." },
        { status: 404 }
      );
    }

    return NextResponse.json(resultado[0]);

  } catch (error) {
    console.error("Erro ao buscar inventário:", error);

    return NextResponse.json(
      {
        erro: "Não foi possível carregar o inventário.",
      },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: Context
) {
  try {
    const { id } = await params;
    const inventarioId = Number(id);

    // Validar identificador
    if (
      !Number.isSafeInteger(inventarioId) ||
      inventarioId <= 0
    ) {
      return NextResponse.json(
        { erro: "Identificador de inventário inválido." },
        { status: 400 }
      );
    }

    const body = await request.json() as PatchBody;

    const { nome, descricao, finalizar } = body;

    // Verificar se existe alguma alteração
    if (
      nome === undefined &&
      descricao === undefined &&
      finalizar === undefined
    ) {
      return NextResponse.json(
        { erro: "Informe pelo menos uma alteração." },
        { status: 400 }
      );
    }

    // Validar nome
    if (
      nome !== undefined &&
      (
        typeof nome !== "string" ||
        !nome.trim() ||
        nome.trim().length > 120
      )
    ) {
      return NextResponse.json(
        {
          erro: "Nome inválido. Utilize até 120 caracteres.",
        },
        { status: 400 }
      );
    }

    // Validar descrição
    if (
      descricao !== undefined &&
      descricao !== null &&
      typeof descricao !== "string"
    ) {
      return NextResponse.json(
        { erro: "Descrição inválida." },
        { status: 400 }
      );
    }

    // Validar finalização
    if (
      finalizar !== undefined &&
      finalizar !== true
    ) {
      return NextResponse.json(
        {
          erro:
            "A finalização deve ser solicitada com finalizar: true.",
        },
        { status: 400 }
      );
    }

    // Atualizar inventário
    const resultado = await sql`
      UPDATE inventarios

      SET
        nome = CASE
          WHEN ${nome !== undefined}
            THEN ${nome?.trim() ?? null}
          ELSE nome
        END,

        descricao = CASE
          WHEN ${descricao !== undefined}
            THEN ${descricao?.trim() || null}
          ELSE descricao
        END,

        status = CASE
          WHEN ${finalizar === true}
            THEN 'finalizado'
          ELSE status
        END,

        data_finalizacao = CASE
          WHEN ${finalizar === true}
            THEN COALESCE(data_finalizacao, NOW())
          ELSE data_finalizacao
        END

      WHERE
        id = ${inventarioId}
        AND status = 'em_andamento'

      RETURNING
        id,
        nome,
        descricao,
        status,
        data_criacao,
        data_finalizacao;
    `;

    // Inventário atualizado
    if (resultado.length > 0) {
      return NextResponse.json({
        mensagem: finalizar
          ? "Inventário finalizado com sucesso."
          : "Inventário atualizado com sucesso.",
        inventario: resultado[0],
      });
    }

    // Verificar por que nenhuma linha foi atualizada
    const consulta = await sql`
      SELECT id, status
      FROM inventarios
      WHERE id = ${inventarioId}
      LIMIT 1;
    `;

    if (consulta.length === 0) {
      return NextResponse.json(
        { erro: "Inventário não encontrado." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        erro:
          "Este inventário já foi finalizado e não pode ser alterado.",
      },
      { status: 409 }
    );

  } catch (error) {
    console.error("Erro ao atualizar inventário:", error);

    return NextResponse.json(
      {
        erro: "Não foi possível atualizar o inventário.",
      },
      { status: 500 }
    );
  }
}