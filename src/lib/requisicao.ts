/* Cliente HTTP usado pelos componentes. */

type Opcoes = Omit<RequestInit, "body"> & { json?: unknown };

/**
 * Faz uma requisição à API e devolve o JSON da resposta.
 * Lança um Error com a mensagem `erro` da API quando a resposta não é ok.
 */
export async function requisitar<T>(url: string, opcoes: Opcoes = {}): Promise<T> {
  const { json, headers, ...resto } = opcoes;

  const resposta = await fetch(url, {
    cache: "no-store",
    ...resto,
    headers:
      json === undefined
        ? headers
        : { "Content-Type": "application/json", ...headers },
    body: json === undefined ? undefined : JSON.stringify(json),
  });

  const tipo = resposta.headers.get("content-type") ?? "";
  const dados = tipo.includes("application/json")
    ? await resposta.json()
    : null;

  if (!resposta.ok) {
    throw new Error(
      dados?.erro ?? `Falha na comunicação com o servidor (HTTP ${resposta.status}).`
    );
  }

  if (dados === null) {
    throw new Error("O servidor retornou uma resposta inválida.");
  }

  return dados as T;
}

export function mensagemErro(error: unknown, padrao: string) {
  return error instanceof Error && error.message ? error.message : padrao;
}
