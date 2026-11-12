"use server";

import { neon } from "@neondatabase/serverless";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error(
    "A variável DATABASE_URL não foi configurada no ambiente."
  );
}

export const sql = neon(databaseUrl);
