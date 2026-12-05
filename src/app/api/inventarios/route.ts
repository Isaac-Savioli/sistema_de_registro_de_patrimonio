import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { lerCorpo, respostaErro, textoObrigatorio, textoOpcional } from "@/lib/api";
import { listarInventarios } from "@/lib/inventarios";

// GET: listar inventários
export async function GET() {
  try {
    return NextResponse.json(await listarInventarios());
  } catch (error) {
    console.error("Erro ao listar inventários:", error);
    return respostaErro("Não foi possível carregar os inventários.", 500);
  }
}

// POST: criar inventário
export async function POST(request: NextRequest) {
  try {
    const corpo = await lerCorpo(request);

    const nome = textoObrigatorio(corpo?.nome, 120);
    if (!nome) {
      return respostaErro(
        "O nome é obrigatório e deve possuir até 120 caracteres.",
        400
      );
    }

    const descricao = textoOpcional(corpo?.descricao, 1000);
    if (descricao === undefined) {
      return respostaErro("A descrição deve ter até 1000 caracteres.", 400);
    }

    const [inventario] = await sql`
      INSERT INTO inventarios (nome, descricao)
      VALUES (${nome}, ${descricao})
      RETURNING id, nome, descricao, status, data_criacao, data_finalizacao;
    `;

    return NextResponse.json(
      { mensagem: "Inventário criado com sucesso!", inventario },
      { status: 201 }
    );
  } catch (error) {
    console.error("Erro ao criar inventário:", error);
    return respostaErro("Erro interno ao criar inventário.", 500);
  }
}
