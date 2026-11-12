import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const salaId = Number(id);

    if (!Number.isInteger(salaId) || salaId <= 0) {
      return NextResponse.json(
        { erro: "Identificador de sala inválido." },
        { status: 400 }
      );
    }

    const { recolhida, senha } = await request.json();

    if (typeof recolhida !== "boolean") {
      return NextResponse.json(
        { erro: "Informe uma situação válida para a sala." },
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
      UPDATE salas
      SET recolhida = ${recolhida}
      WHERE id = ${salaId}
      RETURNING id, nome, predio, andar, recolhida;
    `;

    if (resultado.length === 0) {
      return NextResponse.json(
        { erro: "Sala não encontrada." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      mensagem: "Situação da sala atualizada com sucesso.",
      sala: resultado[0],
    });
  } catch (error) {
    console.error("Erro ao atualizar sala:", error);

    return NextResponse.json(
      { erro: "Não foi possível atualizar a sala." },
      { status: 500 }
    );
  }
}
