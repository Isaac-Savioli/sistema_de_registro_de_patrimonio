import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import {
  lerCorpo,
  lerId,
  respostaErro,
  textoObrigatorio,
  textoOpcional,
  validarSenha,
  violouUnicidade,
} from "@/lib/api";

const MENSAGEM_DUPLICADO =
  "Este número de patrimônio já está cadastrado neste inventário.";

/** Traduz os códigos de validação comuns a PUT e DELETE. */
function erroDeValidacao(codigo: string | null, acao: "alterações" | "exclusões") {
  switch (codigo) {
    case "NAO_ENCONTRADO":
      return respostaErro("Registro não encontrado.", 404);
    case "INVENTARIO_FINALIZADO":
      return respostaErro(`Este inventário está finalizado e não permite ${acao}.`, 409);
    case "SALA_RECOLHIDA":
      return respostaErro(`Esta sala foi recolhida. Reabra-a para fazer ${acao}.`, 409);
    case "PATRIMONIO_DUPLICADO":
      return respostaErro(MENSAGEM_DUPLICADO, 409);
    default:
      return null;
  }
}

// PUT: alterar um patrimônio
export async function PUT(
  request: NextRequest,
  { params }: RouteContext<"/api/registros/[id]">
) {
  try {
    const registroId = lerId((await params).id);

    if (!registroId) {
      return respostaErro("ID de registro inválido.", 400);
    }

    const corpo = await lerCorpo(request);

    if (!corpo) {
      return respostaErro("Corpo da requisição inválido.", 400);
    }

    const erroSenha = validarSenha(corpo.senha, "UPDATE_PASSWORD");
    if (erroSenha) return erroSenha;

    const temNumero = "numero_patrimonio" in corpo;
    const temSerie = "numero_serie" in corpo;
    const temNome = "nome_equipamento" in corpo;

    if (!temNumero && !temSerie && !temNome) {
      return respostaErro("Informe pelo menos um campo para alteração.", 400);
    }

    const numeroPatrimonio = temNumero
      ? textoObrigatorio(corpo.numero_patrimonio, 80)
      : null;
    if (temNumero && !numeroPatrimonio) {
      return respostaErro("Número de patrimônio inválido.", 400);
    }

    const numeroSerie = textoOpcional(corpo.numero_serie, 80);
    if (numeroSerie === undefined) {
      return respostaErro("Número de série inválido (máx. 80 caracteres).", 400);
    }

    const nomeEquipamento = temNome
      ? textoObrigatorio(corpo.nome_equipamento, 120)
      : null;
    if (temNome && !nomeEquipamento) {
      return respostaErro("Nome de equipamento inválido.", 400);
    }

    const [dados] = await sql`
      WITH alvo AS MATERIALIZED (
        SELECT r.id, r.inventario_id, r.sala_id
        FROM registros r
        WHERE r.id = ${registroId}
        FOR UPDATE
      ),
      inventario AS MATERIALIZED (
        SELECT i.status
        FROM inventarios i
        INNER JOIN alvo a ON a.inventario_id = i.id
        FOR UPDATE OF i
      ),
      validacao AS MATERIALIZED (
        SELECT CASE
          WHEN NOT EXISTS (SELECT 1 FROM alvo)
            THEN 'NAO_ENCONTRADO'
          WHEN (SELECT status FROM inventario) <> 'em_andamento'
            THEN 'INVENTARIO_FINALIZADO'
          WHEN EXISTS (
            SELECT 1
            FROM inventario_salas_recolhidas rec
            INNER JOIN alvo a
              ON a.inventario_id = rec.inventario_id AND a.sala_id = rec.sala_id
          )
            THEN 'SALA_RECOLHIDA'
          WHEN ${temNumero} AND EXISTS (
            SELECT 1
            FROM registros r
            INNER JOIN alvo a ON a.inventario_id = r.inventario_id
            WHERE LOWER(r.numero_patrimonio) = LOWER(${numeroPatrimonio})
              AND r.id <> ${registroId}
          )
            THEN 'PATRIMONIO_DUPLICADO'
        END AS erro
      ),
      atualizado AS (
        UPDATE registros r
        SET
          numero_patrimonio = CASE WHEN ${temNumero} THEN ${numeroPatrimonio} ELSE r.numero_patrimonio END,
          numero_serie      = CASE WHEN ${temSerie}  THEN ${numeroSerie}      ELSE r.numero_serie END,
          nome_equipamento  = CASE WHEN ${temNome}   THEN ${nomeEquipamento}  ELSE r.nome_equipamento END,
          atualizado_em     = NOW()
        FROM alvo a
        CROSS JOIN validacao v
        WHERE r.id = a.id AND v.erro IS NULL
        RETURNING r.*
      )
      SELECT
        v.erro,
        (SELECT row_to_json(a) FROM atualizado a) AS registro
      FROM validacao v;
    `;

    return (
      erroDeValidacao(dados.erro, "alterações") ??
      NextResponse.json({
        mensagem: "Patrimônio atualizado com sucesso.",
        registro: dados.registro,
      })
    );
  } catch (error) {
    if (violouUnicidade(error)) {
      return respostaErro(MENSAGEM_DUPLICADO, 409);
    }

    console.error("Erro ao atualizar patrimônio:", error);
    return respostaErro("Não foi possível atualizar o patrimônio.", 500);
  }
}

// DELETE: excluir um patrimônio
export async function DELETE(
  request: NextRequest,
  { params }: RouteContext<"/api/registros/[id]">
) {
  try {
    const registroId = lerId((await params).id);

    if (!registroId) {
      return respostaErro("ID de registro inválido.", 400);
    }

    const corpo = await lerCorpo(request);

    const erroSenha = validarSenha(corpo?.senha, "DELETE_PASSWORD");
    if (erroSenha) return erroSenha;

    const [dados] = await sql`
      WITH alvo AS MATERIALIZED (
        SELECT r.id, r.inventario_id, r.sala_id
        FROM registros r
        WHERE r.id = ${registroId}
        FOR UPDATE
      ),
      inventario AS MATERIALIZED (
        SELECT i.status
        FROM inventarios i
        INNER JOIN alvo a ON a.inventario_id = i.id
        FOR UPDATE OF i
      ),
      validacao AS MATERIALIZED (
        SELECT CASE
          WHEN NOT EXISTS (SELECT 1 FROM alvo)
            THEN 'NAO_ENCONTRADO'
          WHEN (SELECT status FROM inventario) <> 'em_andamento'
            THEN 'INVENTARIO_FINALIZADO'
          WHEN EXISTS (
            SELECT 1
            FROM inventario_salas_recolhidas rec
            INNER JOIN alvo a
              ON a.inventario_id = rec.inventario_id AND a.sala_id = rec.sala_id
          )
            THEN 'SALA_RECOLHIDA'
        END AS erro
      ),
      excluido AS (
        DELETE FROM registros r
        USING alvo a, validacao v
        WHERE r.id = a.id AND v.erro IS NULL
        RETURNING r.*
      )
      SELECT
        v.erro,
        (SELECT row_to_json(e) FROM excluido e) AS registro
      FROM validacao v;
    `;

    return (
      erroDeValidacao(dados.erro, "exclusões") ??
      NextResponse.json({
        mensagem: "Patrimônio excluído com sucesso.",
        registro: dados.registro,
      })
    );
  } catch (error) {
    console.error("Erro ao excluir patrimônio:", error);
    return respostaErro("Não foi possível excluir o patrimônio.", 500);
  }
}
