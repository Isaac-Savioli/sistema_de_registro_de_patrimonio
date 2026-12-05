-- =====================================================================
-- 001 · Recolhimento de salas por inventário + busca otimizada
-- Idempotente: pode ser executada mais de uma vez com segurança.
-- =====================================================================

BEGIN;

-- ---------------------------------------------------------------------
-- Número de série (já existente em alguns ambientes)
-- ---------------------------------------------------------------------
ALTER TABLE registros
  ADD COLUMN IF NOT EXISTS numero_serie VARCHAR(80);

CREATE INDEX IF NOT EXISTS idx_registros_inventario_numero_serie
  ON registros (inventario_id, LOWER(numero_serie))
  WHERE numero_serie IS NOT NULL;

-- ---------------------------------------------------------------------
-- Recolhimento por inventário
--
-- As salas são um catálogo compartilhado entre inventários. Antes, o
-- recolhimento era um flag global (salas.recolhida): recolher uma sala
-- em um inventário a deixava recolhida em todos os outros. Agora cada
-- inventário controla o próprio recolhimento.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS inventario_salas_recolhidas (
  inventario_id INTEGER     NOT NULL REFERENCES inventarios (id) ON DELETE CASCADE,
  sala_id       INTEGER     NOT NULL REFERENCES salas (id)       ON DELETE CASCADE,
  recolhida_em  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (inventario_id, sala_id)
);

-- Migra o flag legado para os inventários em andamento
-- (a API só permitia recolher salas em inventários em andamento).
INSERT INTO inventario_salas_recolhidas (inventario_id, sala_id)
SELECT i.id, s.id
FROM salas s
CROSS JOIN inventarios i
WHERE s.recolhida = TRUE
  AND i.status = 'em_andamento'
ON CONFLICT DO NOTHING;

-- ---------------------------------------------------------------------
-- Busca por trecho (nome, patrimônio e número de série)
--
-- Índices trigram aceleram ILIKE '%termo%' sem diferenciar maiúsculas.
-- O filtro por inventário usa o índice btree já existente
-- (idx_registros_inventario_sala) e o planner combina os dois.
-- ---------------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX IF NOT EXISTS idx_registros_nome_trgm
  ON registros USING GIN (nome_equipamento gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_registros_patrimonio_trgm
  ON registros USING GIN (numero_patrimonio gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_registros_serie_trgm
  ON registros USING GIN (numero_serie gin_trgm_ops)
  WHERE numero_serie IS NOT NULL;

COMMIT;
