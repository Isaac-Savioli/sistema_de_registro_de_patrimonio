-- =====================================================================
-- 000 · Esquema inicial
-- Cria as tabelas base em um banco vazio. Idempotente: em um banco que
-- já possui as tabelas, nada é alterado.
-- =====================================================================

BEGIN;

-- Catálogo de salas, compartilhado entre inventários.
-- Prédio 1 tem apenas o térreo; o Prédio 2 tem o 1º e o 2º andar.
CREATE TABLE IF NOT EXISTS salas (
  id        INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nome      VARCHAR(50) NOT NULL UNIQUE,
  predio    INTEGER     NOT NULL CHECK (predio IN (1, 2)),
  andar     INTEGER     NOT NULL CHECK (andar IN (0, 1, 2)),
  -- Legado: substituída por inventario_salas_recolhidas (migração 001).
  recolhida BOOLEAN     NOT NULL DEFAULT FALSE,
  CONSTRAINT salas_predio_andar_check CHECK (
    (predio = 1 AND andar = 0) OR (predio = 2 AND andar IN (1, 2))
  )
);

CREATE TABLE IF NOT EXISTS inventarios (
  id               SERIAL PRIMARY KEY,
  nome             VARCHAR(120) NOT NULL,
  descricao        TEXT,
  data_criacao     TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  data_finalizacao TIMESTAMPTZ,
  status           VARCHAR(20)  NOT NULL DEFAULT 'em_andamento',
  CONSTRAINT chk_inventario_status CHECK (status IN ('em_andamento', 'finalizado'))
);

CREATE INDEX IF NOT EXISTS idx_inventarios_data_criacao
  ON inventarios (data_criacao DESC, id DESC);

-- Equipamentos registrados em uma sala durante um inventário.
CREATE TABLE IF NOT EXISTS registros (
  id                SERIAL PRIMARY KEY,
  inventario_id     INTEGER      NOT NULL,
  sala_id           INTEGER      NOT NULL,
  numero_patrimonio VARCHAR(80)  NOT NULL,
  nome_equipamento  VARCHAR(120) NOT NULL,
  criado_em         TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  atualizado_em     TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  CONSTRAINT fk_registro_inventario FOREIGN KEY (inventario_id) REFERENCES inventarios (id),
  CONSTRAINT fk_registro_sala       FOREIGN KEY (sala_id)       REFERENCES salas (id)
);

-- Um patrimônio aparece no máximo uma vez por inventário (sem diferenciar maiúsculas).
CREATE UNIQUE INDEX IF NOT EXISTS idx_registros_inventario_patrimonio
  ON registros (inventario_id, LOWER(numero_patrimonio));

CREATE INDEX IF NOT EXISTS idx_registros_inventario_sala
  ON registros (inventario_id, sala_id);

CREATE INDEX IF NOT EXISTS idx_registros_sala
  ON registros (sala_id);

COMMIT;
