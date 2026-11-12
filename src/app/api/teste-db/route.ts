import { NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";

const sql = neon(process.env.DATABASE_URL!);

export async function GET() {
  try {
    const resultado = await sql`
      SELECT
        NOW() AS horario,
        COUNT(*)::INTEGER AS total_inventarios
      FROM inventarios;
    `;

    return NextResponse.json({
      sucesso: true,
      mensagem: "Conexão com Neon funcionando!",
      dados: resultado[0],
    });
  } catch (error) {
    console.error("Erro ao conectar com Neon:", error);

    return NextResponse.json(
      {
        sucesso: false,
        erro: "Não foi possível consultar o banco.",
      },
      { status: 500 }
    );
  }
}