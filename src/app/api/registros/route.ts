import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";

// GET - Consultar patrimônios
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    const inventarioId = searchParams.get("inventarioId");
    const salaId = searchParams.get("salaId");

    const filtros: string[] = [];
    const valores: number[] = [];

    if (inventarioId !== null) {
      const id = Number(inventarioId);

      if (!Number.isInteger(id) || id <= 0) {
        return NextResponse.json(
          { erro: "ID de inventário inválido." },
          { status: 400 }
        );
      }

      valores.push(id);
      filtros.push(`r.inventario_id = $${valores.length}`);
    }

    if (salaId !== null) {
      const id = Number(salaId);

      if (!Number.isInteger(id) || id <= 0) {
        return NextResponse.json(
          { erro: "ID de sala inválido." },
          { status: 400 }
        );
      }

      valores.push(id);
      filtros.push(`r.sala_id = $${valores.length}`);
    }

    const where = filtros.length
      ? `WHERE ${filtros.join(" AND ")}`
      : "";

    const resultado = await sql.query(
      `
        SELECT
          r.id,
          r.numero_patrimonio,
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
        INNER JOIN inventarios i
          ON i.id = r.inventario_id
        INNER JOIN salas s
          ON s.id = r.sala_id
        ${where}
        ORDER BY
          r.inventario_id DESC,
          s.predio,
          s.andar,
          s.id,
          r.numero_patrimonio;
      `,
      valores
    );

    return NextResponse.json(resultado);
  } catch (error) {
    console.error("Erro ao consultar patrimônios:", error);

    return NextResponse.json(
      { erro: "Não foi possível consultar os patrimônios." },
      { status: 500 }
    );
  }
}

// POST - Cadastrar vários patrimônios
type EquipamentoInput = {
  numero_patrimonio: string;
  nome_equipamento: string;
};

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const { inventario_id, sala_id, equipamentos } = body;

    // Validar inventário e sala
    if (
      !Number.isSafeInteger(inventario_id) ||
      inventario_id <= 0 ||
      !Number.isSafeInteger(sala_id) ||
      sala_id <= 0
    ) {
      return NextResponse.json(
        { erro: "Informe um inventário e uma sala válidos." },
        { status: 400 }
      );
    }

    // Validar lista de equipamentos
    if (
      !Array.isArray(equipamentos) ||
      equipamentos.length === 0
    ) {
      return NextResponse.json(
        { erro: "Informe pelo menos um equipamento." },
        { status: 400 }
      );
    }

    if (equipamentos.length > 200) {
      return NextResponse.json(
        { erro: "O limite é de 200 equipamentos por cadastro." },
        { status: 400 }
      );
    }

    // Validar e normalizar equipamentos
    const equipamentosNormalizados: EquipamentoInput[] = [];

    for (const equipamento of equipamentos) {
      if (
        !equipamento ||
        typeof equipamento.numero_patrimonio !== "string" ||
        !equipamento.numero_patrimonio.trim() ||
        equipamento.numero_patrimonio.trim().length > 80
      ) {
        return NextResponse.json(
          { erro: "Existe um número de patrimônio inválido." },
          { status: 400 }
        );
      }

      if (
        typeof equipamento.nome_equipamento !== "string" ||
        !equipamento.nome_equipamento.trim() ||
        equipamento.nome_equipamento.trim().length > 120
      ) {
        return NextResponse.json(
          { erro: "Existe um nome de equipamento inválido." },
          { status: 400 }
        );
      }

      equipamentosNormalizados.push({
        numero_patrimonio: equipamento.numero_patrimonio.trim(),
        nome_equipamento: equipamento.nome_equipamento.trim(),
      });
    }

    // Verificar patrimônios duplicados no próprio cadastro
    const numerosNormalizados = equipamentosNormalizados.map(
      (equipamento) =>
        equipamento.numero_patrimonio.toLowerCase()
    );

    if (
      new Set(numerosNormalizados).size !==
      numerosNormalizados.length
    ) {
      return NextResponse.json(
        {
          erro: "Existem patrimônios duplicados neste cadastro.",
        },
        { status: 409 }
      );
    }

    // Executar validações e inserção em uma única operação SQL
    const resultado = await sql`
      WITH entrada AS MATERIALIZED (
        SELECT
          numero_patrimonio,
          nome_equipamento
        FROM jsonb_to_recordset(
          ${JSON.stringify(equipamentosNormalizados)}::jsonb
        ) AS e(
          numero_patrimonio TEXT,
          nome_equipamento TEXT
        )
      ),

      inventario AS MATERIALIZED (
        SELECT id, status
        FROM inventarios
        WHERE id = ${inventario_id}
        FOR UPDATE
      ),

      sala AS MATERIALIZED (
        SELECT id, recolhida
        FROM salas
        WHERE id = ${sala_id}
        FOR UPDATE
      ),

      duplicados AS MATERIALIZED (
        SELECT DISTINCT r.numero_patrimonio
        FROM registros r
        INNER JOIN entrada e
          ON LOWER(r.numero_patrimonio) =
             LOWER(e.numero_patrimonio)
        WHERE r.inventario_id = ${inventario_id}
      ),

      validacao AS MATERIALIZED (
        SELECT
          CASE
            WHEN NOT EXISTS (
              SELECT 1 FROM inventario
            )
              THEN 'INVENTARIO_NAO_ENCONTRADO'

            WHEN (
              SELECT status FROM inventario
            ) <> 'em_andamento'
              THEN 'INVENTARIO_FINALIZADO'

            WHEN NOT EXISTS (
              SELECT 1 FROM sala
            )
              THEN 'SALA_NAO_ENCONTRADA'

            WHEN (
              SELECT recolhida FROM sala
            ) = TRUE
              THEN 'SALA_RECOLHIDA'

            WHEN EXISTS (
              SELECT 1 FROM duplicados
            )
              THEN 'PATRIMONIO_DUPLICADO'

            ELSE NULL
          END AS erro
      ),

      cadastrados AS (
        INSERT INTO registros (
          inventario_id,
          sala_id,
          numero_patrimonio,
          nome_equipamento
        )

        SELECT
          ${inventario_id},
          ${sala_id},
          e.numero_patrimonio,
          e.nome_equipamento

        FROM entrada e
        CROSS JOIN validacao v

        WHERE v.erro IS NULL

        RETURNING
          id,
          inventario_id,
          sala_id,
          numero_patrimonio,
          nome_equipamento
      )

      SELECT
        v.erro,

        COALESCE(
          (
            SELECT JSON_AGG(
              d.numero_patrimonio
            )
            FROM duplicados d
          ),
          '[]'::JSON
        ) AS duplicados,

        COALESCE(
          (
            SELECT JSON_AGG(
              c ORDER BY c.id
            )
            FROM cadastrados c
          ),
          '[]'::JSON
        ) AS registros

      FROM validacao v;
    `;

    const dados = resultado[0];

    // Tratar erros de validação
    switch (dados.erro) {
      case "INVENTARIO_NAO_ENCONTRADO":
        return NextResponse.json(
          { erro: "Inventário não encontrado." },
          { status: 404 }
        );

      case "INVENTARIO_FINALIZADO":
        return NextResponse.json(
          {
            erro:
              "Não é possível cadastrar em um inventário finalizado.",
          },
          { status: 409 }
        );

      case "SALA_NAO_ENCONTRADA":
        return NextResponse.json(
          { erro: "Sala não encontrada." },
          { status: 404 }
        );

      case "SALA_RECOLHIDA":
        return NextResponse.json(
          {
            erro:
              "Não é possível cadastrar em uma sala recolhida.",
          },
          { status: 409 }
        );

      case "PATRIMONIO_DUPLICADO":
        return NextResponse.json(
          {
            erro:
              "Um ou mais patrimônios já estão cadastrados neste inventário.",
            duplicados: dados.duplicados,
          },
          { status: 409 }
        );
    }

    // Sucesso
    return NextResponse.json(
      {
        mensagem: "Patrimônios cadastrados com sucesso.",
        total_cadastrado: dados.registros.length,
        registros: dados.registros,
      },
      { status: 201 }
    );

  } catch (error) {
    console.error("Erro ao cadastrar patrimônios:", error);

    return NextResponse.json(
      {
        erro: "Não foi possível cadastrar os patrimônios.",
      },
      { status: 500 }
    );
  }
}

