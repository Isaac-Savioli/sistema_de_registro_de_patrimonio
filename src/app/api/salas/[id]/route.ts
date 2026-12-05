import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { lerCorpo, lerId, respostaErro, validarSenha } from "@/lib/api";

/*
 * PATCH: recolher ou reabrir a sala dentro de um inventário em andamento.
 * Corpo: { recolhida: boolean, inventario_id: number, senha: string }
 */
export async function PATCH(
  request: NextRequest,
  { params }: RouteContext<"/api/salas/[id]">
) {
  try {
    const salaId = lerId((await params).id);

    if (!salaId) {
      return respostaErro("Identificador de sala inválido.", 400);
    }

    const corpo = await lerCorpo(request);
    const recolhida = corpo?.recolhida;
    const inventarioId = lerId(corpo?.inventario_id);

    if (typeof recolhida !== "boolean") {
      return respostaErro("Informe uma situação válida para a sala.", 400);
    }

    if (!inventarioId) {
      return respostaErro("Identificador de inventário inválido.", 400);
    }

    const erroSenha = validarSenha(corpo?.senha, "UPDATE_PASSWORD");
    if (erroSenha) return erroSenha;

    // O lock no inventário serializa recolhimento e cadastros concorrentes.
    const [dados] = await sql`
      WITH inventario AS MATERIALIZED (
        SELECT id
        FROM inventarios
        WHERE id = ${inventarioId} AND status = 'em_andamento'
        FOR UPDATE
      ),
      sala AS MATERIALIZED (
        SELECT id, nome, predio, andar FROM salas WHERE id = ${salaId}
      ),
      recolhimento AS (
        INSERT INTO inventario_salas_recolhidas (inventario_id, sala_id)
        SELECT i.id, s.id
        FROM inventario i CROSS JOIN sala s
        WHERE ${recolhida}
        ON CONFLICT (inventario_id, sala_id) DO NOTHING
        RETURNING recolhida_em
      ),
      reabertura AS (
        DELETE FROM inventario_salas_recolhidas rec
        USING inventario i, sala s
        WHERE NOT ${recolhida}
          AND rec.inventario_id = i.id
          AND rec.sala_id = s.id
        RETURNING rec.sala_id
      )
      SELECT
        EXISTS (SELECT 1 FROM inventario) AS inventario_ativo,
        (SELECT row_to_json(s) FROM sala s) AS sala,
        (SELECT recolhida_em FROM recolhimento) AS recolhida_em;
    `;

    if (!dados.inventario_ativo) {
      return respostaErro(
        "Este inventário não está em andamento. Não é possível alterar a situação da sala.",
        409
      );
    }

    if (!dados.sala) {
      return respostaErro("Sala não encontrada.", 404);
    }

    return NextResponse.json({
      mensagem: recolhida
        ? "Sala recolhida com sucesso."
        : "Sala reaberta com sucesso.",
      sala: { ...dados.sala, recolhida, recolhida_em: dados.recolhida_em },
    });
  } catch (error) {
    console.error("Erro ao atualizar sala:", error);
    return respostaErro("Não foi possível atualizar a sala.", 500);
  }
}
