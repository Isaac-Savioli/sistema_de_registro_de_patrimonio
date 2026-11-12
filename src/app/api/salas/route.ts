import { NextResponse } from "next/server";
import { sql } from "@/lib/db";

export async function GET() {
  try {
    const resultado = await sql`
      SELECT
        s.id,
        s.nome,
        s.predio,
        s.andar,
        s.recolhida,
        COUNT(r.id)::INTEGER AS total_equipamentos
      FROM salas s
      LEFT JOIN registros r
        ON r.sala_id = s.id
      GROUP BY
        s.id,
        s.nome,
        s.predio,
        s.andar,
        s.recolhida
      ORDER BY
        s.predio,
        s.andar,
        s.id;
    `;

    return NextResponse.json(resultado);
  } catch (error) {
    console.error("Erro ao consultar salas:", error);

    return NextResponse.json(
      { erro: "Não foi possível consultar as salas." },
      { status: 500 }
    );
  }
}
