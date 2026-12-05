import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";

/* Utilitários compartilhados pelos Route Handlers. */

export function respostaErro(
  mensagem: string,
  status: number,
  extra?: Record<string, unknown>
) {
  return NextResponse.json({ erro: mensagem, ...extra }, { status });
}

/** Converte um identificador em inteiro positivo, ou null se inválido. */
export function lerId(valor: unknown): number | null {
  const numero = typeof valor === "string" ? Number(valor) : valor;

  return typeof numero === "number" &&
    Number.isSafeInteger(numero) &&
    numero > 0
    ? numero
    : null;
}

/** Lê o corpo JSON como objeto; retorna null se ausente ou malformado. */
export async function lerCorpo(
  request: Request
): Promise<Record<string, unknown> | null> {
  try {
    const corpo = await request.json();
    return corpo && typeof corpo === "object" && !Array.isArray(corpo)
      ? corpo
      : null;
  } catch {
    return null;
  }
}

/** Texto obrigatório aparado, ou null se vazio, de outro tipo ou longo demais. */
export function textoObrigatorio(valor: unknown, max: number): string | null {
  if (typeof valor !== "string") return null;

  const texto = valor.trim();
  return texto && texto.length <= max ? texto : null;
}

/**
 * Texto opcional aparado. Retorna null quando vazio/ausente e
 * `undefined` quando inválido (tipo errado ou longo demais).
 */
export function textoOpcional(
  valor: unknown,
  max: number
): string | null | undefined {
  if (valor === undefined || valor === null) return null;
  if (typeof valor !== "string") return undefined;

  const texto = valor.trim();
  if (!texto) return null;
  return texto.length <= max ? texto : undefined;
}

type VariavelSenha = "UPDATE_PASSWORD" | "DELETE_PASSWORD";

/**
 * Valida a senha administrativa. Retorna uma resposta de erro
 * quando a senha é inválida, ou null quando está correta.
 */
export function validarSenha(senha: unknown, variavel: VariavelSenha) {
  const esperada = process.env[variavel];

  if (!esperada) {
    console.error(`${variavel} não configurada.`);
    return respostaErro("Configuração de segurança indisponível.", 500);
  }

  if (typeof senha !== "string" || !comparacaoSegura(senha, esperada)) {
    return respostaErro("Senha administrativa incorreta.", 401);
  }

  return null;
}

function comparacaoSegura(a: string, b: string) {
  const bufferA = Buffer.from(a);
  const bufferB = Buffer.from(b);

  return (
    bufferA.length === bufferB.length && timingSafeEqual(bufferA, bufferB)
  );
}

/** Código de violação de unicidade do PostgreSQL. */
export function violouUnicidade(error: unknown) {
  return (error as { code?: string })?.code === "23505";
}
