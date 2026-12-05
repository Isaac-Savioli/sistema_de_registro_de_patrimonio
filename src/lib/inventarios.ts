import { sql } from "@/lib/db";
import type { Inventario, InventarioResumo } from "@/types/inventario";

/* Consultas de inventário compartilhadas entre Route Handlers. */

export async function listarInventarios(): Promise<InventarioResumo[]> {
  const linhas = await sql`
    WITH registros_por_inventario AS (
      SELECT
        inventario_id,
        COUNT(*)::INTEGER                AS total_equipamentos,
        COUNT(DISTINCT sala_id)::INTEGER AS total_salas_utilizadas
      FROM registros
      GROUP BY inventario_id
    ),
    recolhidas_por_inventario AS (
      SELECT inventario_id, COUNT(*)::INTEGER AS total_salas_recolhidas
      FROM inventario_salas_recolhidas
      GROUP BY inventario_id
    )
    SELECT
      i.id,
      i.nome,
      i.descricao,
      i.status,
      i.data_criacao,
      i.data_finalizacao,
      COALESCE(r.total_equipamentos, 0)      AS total_equipamentos,
      COALESCE(r.total_salas_utilizadas, 0)  AS total_salas_utilizadas,
      COALESCE(c.total_salas_recolhidas, 0)  AS total_salas_recolhidas,
      (SELECT COUNT(*)::INTEGER FROM salas)  AS total_salas
    FROM inventarios i
    LEFT JOIN registros_por_inventario r  ON r.inventario_id = i.id
    LEFT JOIN recolhidas_por_inventario c ON c.inventario_id = i.id
    ORDER BY i.data_criacao DESC, i.id DESC;
  `;

  return linhas as InventarioResumo[];
}

/** Inventário completo com todas as salas do catálogo e seus equipamentos. */
export async function obterInventario(id: number): Promise<Inventario | null> {
  const linhas = await sql`
    WITH recolhidas AS (
      SELECT sala_id, recolhida_em
      FROM inventario_salas_recolhidas
      WHERE inventario_id = ${id}
    ),
    equipamentos_por_sala AS (
      SELECT
        sala_id,
        COUNT(*)::INTEGER AS total,
        JSON_AGG(
          JSON_BUILD_OBJECT(
            'id',                id,
            'numero_patrimonio', numero_patrimonio,
            'numero_serie',      numero_serie,
            'nome_equipamento',  nome_equipamento,
            'criado_em',         criado_em,
            'atualizado_em',     atualizado_em
          )
          ORDER BY id
        ) AS equipamentos
      FROM registros
      WHERE inventario_id = ${id}
      GROUP BY sala_id
    )
    SELECT
      i.id,
      i.nome,
      i.descricao,
      i.status,
      i.data_criacao,
      i.data_finalizacao,
      (SELECT COALESCE(SUM(total), 0)::INTEGER FROM equipamentos_por_sala) AS total_equipamentos,
      (SELECT COUNT(*)::INTEGER FROM equipamentos_por_sala)                AS total_salas_utilizadas,
      (SELECT COUNT(*)::INTEGER FROM recolhidas)                           AS total_salas_recolhidas,
      (SELECT COUNT(*)::INTEGER FROM salas)                                AS total_salas,
      (
        SELECT COALESCE(
          JSON_AGG(
            JSON_BUILD_OBJECT(
              'id',                 s.id,
              'nome',               s.nome,
              'predio',             s.predio,
              'andar',              s.andar,
              'recolhida',          r.sala_id IS NOT NULL,
              'recolhida_em',       r.recolhida_em,
              'total_equipamentos', COALESCE(e.total, 0),
              'equipamentos',       COALESCE(e.equipamentos, '[]'::JSON)
            )
            ORDER BY s.predio, s.andar, s.nome, s.id
          ),
          '[]'::JSON
        )
        FROM salas s
        LEFT JOIN recolhidas r            ON r.sala_id = s.id
        LEFT JOIN equipamentos_por_sala e ON e.sala_id = s.id
      ) AS salas
    FROM inventarios i
    WHERE i.id = ${id};
  `;

  return (linhas[0] as Inventario | undefined) ?? null;
}
