import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

type RegistroBody = {
  senha?: string;
  numero_patrimonio?: string;
  nome_equipamento?: string;
};

// PUT: Alterar um patrimônio
export async function PUT(
  request: NextRequest,
  { params }: RouteContext
) {
  try {
    const { id } = await params;
    const registroId = Number(id);

    // Validar ID
    if (!Number.isSafeInteger(registroId) || registroId <= 0) {
      return NextResponse.json(
        { erro: "ID de registro inválido." },
        { status: 400 }
      );
    }

    const body = await request.json() as RegistroBody;

    // Verificar configuração da senha
    const senhaAdmin = process.env.UPDATE_PASSWORD;

    if (!senhaAdmin) {
      console.error("UPDATE_PASSWORD não configurada.");

      return NextResponse.json(
        { erro: "Configuração de segurança indisponível." },
        { status: 500 }
      );
    }

    // Validar senha
    if (
      typeof body.senha !== "string" ||
      body.senha !== senhaAdmin
    ) {
      return NextResponse.json(
        { erro: "Senha administrativa incorreta." },
        { status: 401 }
      );
    }

    // Verificar campos enviados
    const temNumero =
      Object.prototype.hasOwnProperty.call(
        body,
        "numero_patrimonio"
      );

    const temNome =
      Object.prototype.hasOwnProperty.call(
        body,
        "nome_equipamento"
      );

    if (!temNumero && !temNome) {
      return NextResponse.json(
        { erro: "Informe pelo menos um campo para alteração." },
        { status: 400 }
      );
    }

    // Validar número de patrimônio
    let numeroPatrimonio: string | null = null;

    if (temNumero) {
      if (
        typeof body.numero_patrimonio !== "string" ||
        !body.numero_patrimonio.trim() ||
        body.numero_patrimonio.trim().length > 80
      ) {
        return NextResponse.json(
          { erro: "Número de patrimônio inválido." },
          { status: 400 }
        );
      }

      numeroPatrimonio = body.numero_patrimonio.trim();
    }

    // Validar nome do equipamento
    let nomeEquipamento: string | null = null;

    if (temNome) {
      if (
        typeof body.nome_equipamento !== "string" ||
        !body.nome_equipamento.trim() ||
        body.nome_equipamento.trim().length > 120
      ) {
        return NextResponse.json(
          { erro: "Nome de equipamento inválido." },
          { status: 400 }
        );
      }

      nomeEquipamento = body.nome_equipamento.trim();
    }

    // Atualizar registro em uma única operação SQL
    const resultado = await sql`
      WITH alvo AS MATERIALIZED (
        SELECT
          r.id,
          r.inventario_id
        FROM registros r
        WHERE r.id = ${registroId}
        FOR UPDATE
      ),

      inventario AS MATERIALIZED (
        SELECT
          i.id,
          i.status
        FROM inventarios i
        INNER JOIN alvo a
          ON a.inventario_id = i.id
        FOR UPDATE OF i
      ),

      duplicado AS MATERIALIZED (
        SELECT r.id
        FROM registros r
        INNER JOIN alvo a
          ON a.inventario_id = r.inventario_id
        WHERE
          ${temNumero}
          AND LOWER(r.numero_patrimonio) =
              LOWER(${numeroPatrimonio})
          AND r.id <> ${registroId}
        LIMIT 1
      ),

      validacao AS MATERIALIZED (
        SELECT
          CASE
            WHEN NOT EXISTS (
              SELECT 1 FROM alvo
            )
              THEN 'NAO_ENCONTRADO'

            WHEN (
              SELECT status FROM inventario
            ) <> 'em_andamento'
              THEN 'INVENTARIO_FINALIZADO'

            WHEN EXISTS (
              SELECT 1 FROM duplicado
            )
              THEN 'PATRIMONIO_DUPLICADO'

            ELSE NULL
          END AS erro
      ),

      atualizado AS (
        UPDATE registros r

        SET
          numero_patrimonio = CASE
            WHEN ${temNumero}
              THEN ${numeroPatrimonio}
            ELSE r.numero_patrimonio
          END,

          nome_equipamento = CASE
            WHEN ${temNome}
              THEN ${nomeEquipamento}
            ELSE r.nome_equipamento
          END,

          atualizado_em = NOW()

        FROM alvo a
        CROSS JOIN validacao v

        WHERE
          r.id = a.id
          AND v.erro IS NULL

        RETURNING r.*
      )

      SELECT
        v.erro,
        (
          SELECT row_to_json(a)
          FROM atualizado a
        ) AS registro

      FROM validacao v;
    `;

    const dados = resultado[0];

    // Tratar erros
    if (dados.erro === "NAO_ENCONTRADO") {
      return NextResponse.json(
        { erro: "Registro não encontrado." },
        { status: 404 }
      );
    }

    if (dados.erro === "INVENTARIO_FINALIZADO") {
      return NextResponse.json(
        {
          erro: "Este inventário não permite alterações.",
        },
        { status: 409 }
      );
    }

    if (dados.erro === "PATRIMONIO_DUPLICADO") {
      return NextResponse.json(
        {
          erro:
            "Este número de patrimônio já está cadastrado neste inventário.",
        },
        { status: 409 }
      );
    }

    return NextResponse.json(
      {
        mensagem: "Patrimônio atualizado com sucesso.",
        registro: dados.registro,
      },
      { status: 200 }
    );

  } catch (error) {
    const dbError = error as { code?: string };

    if (dbError.code === "23505") {
      return NextResponse.json(
        {
          erro:
            "Este número de patrimônio já está cadastrado neste inventário.",
        },
        { status: 409 }
      );
    }

    console.error("Erro ao atualizar patrimônio:", error);

    return NextResponse.json(
      { erro: "Não foi possível atualizar o patrimônio." },
      { status: 500 }
    );
  }
}

// DELETE: Excluir um patrimônio
export async function DELETE(
  request: NextRequest,
  { params }: RouteContext
) {
  try {
    const { id } = await params;
    const registroId = Number(id);

    // Validar ID
    if (!Number.isSafeInteger(registroId) || registroId <= 0) {
      return NextResponse.json(
        { erro: "ID de registro inválido." },
        { status: 400 }
      );
    }

    const body = await request.json() as RegistroBody;

    // Verificar configuração da senha
    const senhaAdmin = process.env.DELETE_PASSWORD;

    if (!senhaAdmin) {
      console.error("DELETE_PASSWORD não configurada.");

      return NextResponse.json(
        { erro: "Configuração de segurança indisponível." },
        { status: 500 }
      );
    }

    // Validar senha
    if (
      typeof body.senha !== "string" ||
      body.senha !== senhaAdmin
    ) {
      return NextResponse.json(
        { erro: "Senha administrativa incorreta." },
        { status: 401 }
      );
    }

    // Excluir registro em uma única operação SQL
    const resultado = await sql`
      WITH alvo AS MATERIALIZED (
        SELECT
          r.id,
          r.inventario_id
        FROM registros r
        WHERE r.id = ${registroId}
        FOR UPDATE
      ),

      inventario AS MATERIALIZED (
        SELECT
          i.id,
          i.status
        FROM inventarios i
        INNER JOIN alvo a
          ON a.inventario_id = i.id
        FOR UPDATE OF i
      ),

      validacao AS MATERIALIZED (
        SELECT
          CASE
            WHEN NOT EXISTS (
              SELECT 1 FROM alvo
            )
              THEN 'NAO_ENCONTRADO'

            WHEN (
              SELECT status FROM inventario
            ) <> 'em_andamento'
              THEN 'INVENTARIO_FINALIZADO'

            ELSE NULL
          END AS erro
      ),

      excluido AS (
        DELETE FROM registros r

        USING alvo a, validacao v

        WHERE
          r.id = a.id
          AND v.erro IS NULL

        RETURNING r.*
      )

      SELECT
        v.erro,
        (
          SELECT row_to_json(e)
          FROM excluido e
        ) AS registro

      FROM validacao v;
    `;

    const dados = resultado[0];

    // Tratar erros
    if (dados.erro === "NAO_ENCONTRADO") {
      return NextResponse.json(
        { erro: "Registro não encontrado." },
        { status: 404 }
      );
    }

    if (dados.erro === "INVENTARIO_FINALIZADO") {
      return NextResponse.json(
        {
          erro: "Este inventário não permite exclusões.",
        },
        { status: 409 }
      );
    }

    return NextResponse.json(
      {
        mensagem: "Patrimônio excluído com sucesso.",
        registro: dados.registro,
      },
      { status: 200 }
    );

  } catch (error) {
    console.error("Erro ao excluir patrimônio:", error);

    return NextResponse.json(
      { erro: "Não foi possível excluir o patrimônio." },
      { status: 500 }
    );
  }
}
