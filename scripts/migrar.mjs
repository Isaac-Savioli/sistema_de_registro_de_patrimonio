// Executa, em ordem, todas as migrações de database/migrations.
// As migrações são idempotentes, então rodar novamente é seguro.
//
// Uso: npm run db:migrate   (lê DATABASE_URL de .env.local)

import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import pg from "pg";

const pasta = path.resolve("database/migrations");

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL não configurada.");
  process.exit(1);
}

const cliente = new pg.Client({ connectionString: process.env.DATABASE_URL });

try {
  await cliente.connect();

  const arquivos = (await readdir(pasta))
    .filter((arquivo) => arquivo.endsWith(".sql"))
    .sort();

  for (const arquivo of arquivos) {
    const conteudo = await readFile(path.join(pasta, arquivo), "utf8");
    await cliente.query(conteudo);
    console.log(`✔ ${arquivo}`);
  }
} catch (error) {
  console.error("Falha ao executar migração:", error);
  process.exitCode = 1;
} finally {
  await cliente.end();
}
