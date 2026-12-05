// Copia o binário WebAssembly do leitor de códigos (zxing-wasm) para
// public/, para que o scanner funcione sem depender de CDN externa
// (redes institucionais costumam bloquear). Roda no postinstall,
// mantendo o arquivo sempre na mesma versão da dependência instalada.

import { copyFile, mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";

const require = createRequire(import.meta.url);

try {
  const origem = require.resolve("zxing-wasm/reader/zxing_reader.wasm");
  const destino = path.resolve("public/wasm/zxing_reader.wasm");

  await mkdir(path.dirname(destino), { recursive: true });
  await copyFile(origem, destino);

  console.log("zxing_reader.wasm copiado para public/wasm/");
} catch (error) {
  console.warn("Não foi possível copiar zxing_reader.wasm:", error.message);
}
