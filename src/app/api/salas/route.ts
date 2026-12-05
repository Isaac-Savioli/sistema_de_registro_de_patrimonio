import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import {
  lerCorpo,
  lerId,
  respostaErro,
  textoObrigatorio,
  violouUnicidade,
} from "@/lib/api";
import { lerLocalizacao } from "@/lib/localizacao";

// GET: catálogo de salas
export async function GET() {
  try {
    const salas = await sql`
      SELECT
        s.id,
        s.nome,
        s.predio,
        s.andar,
        COUNT(r.id)::INTEGER AS total_equipamentos
      FROM salas s
      LEFT JOIN registros r ON r.sala_id = s.id
      GROUP BY s.id
      ORDER BY s.predio, s.andar, s.nome, s.id;
    `;

    return NextResponse.json(salas);
  } catch (error) {
    console.error("Erro ao consultar salas:", error);
    return respostaErro("Não foi possível consultar as salas.", 500);
  }
}

// POST: cadastrar sala (a partir de um inventário em andamento)
export async function POST(request: NextRequest) {
  try {
    const corpo = await lerCorpo(request);

    const nome = textoObrigatorio(corpo?.nome, 120);
    if (!nome) {
      return respostaErro("Informe um nome de sala válido (até 120 caracteres).", 400);
    }

    const localizacao = lerLocalizacao(corpo?.predio, corpo?.andar);
    if (!localizacao) {
      return respostaErro(
        "Localização inválida: o Prédio 1 tem apenas térreo e o Prédio 2 tem 1º e 2º andar.",
        400
      );
    }

    const inventarioId = lerId(corpo?.inventario_id);
    if (!inventarioId) {
      return respostaErro("Informe um inventário válido.", 400);
    }

    const [dados] = await sql`
      WITH inventario AS MATERIALIZED (
        SELECT status FROM inventarios WHERE id = ${inventarioId} FOR UPDATE
      ),
      inserida AS (
        INSERT INTO salas (nome, predio, andar)
        SELECT ${nome}, ${localizacao.predio}, ${localizacao.andar}
        FROM inventario
        WHERE status = 'em_andamento'
        RETURNING id, nome, predio, andar
      )
      SELECT
        CASE
          WHEN NOT EXISTS (SELECT 1 FROM inventario) THEN 'INVENTARIO_NAO_ENCONTRADO'
          WHEN (SELECT status FROM inventario) <> 'em_andamento' THEN 'INVENTARIO_FINALIZADO'
        END AS erro,
        (SELECT row_to_json(inserida) FROM inserida) AS sala;
    `;

    if (dados.erro === "INVENTARIO_NAO_ENCONTRADO") {
      return respostaErro("Inventário não encontrado.", 404);
    }

    if (dados.erro === "INVENTARIO_FINALIZADO") {
      return respostaErro("Não é possível adicionar salas a um inventário finalizado.", 409);
    }

    return NextResponse.json(
      { mensagem: "Sala cadastrada com sucesso.", sala: dados.sala },
      { status: 201 }
    );
  } catch (error) {
    if (violouUnicidade(error)) {
      return respostaErro("Já existe uma sala com esse nome.", 409);
    }

    console.error("Erro ao cadastrar sala:", error);
    return respostaErro("Não foi possível cadastrar a sala.", 500);
  }
}
