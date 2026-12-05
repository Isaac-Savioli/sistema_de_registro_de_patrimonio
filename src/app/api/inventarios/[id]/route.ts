import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import {
  lerCorpo,
  lerId,
  respostaErro,
  textoObrigatorio,
  textoOpcional,
  validarSenha,
} from "@/lib/api";
import { obterInventario } from "@/lib/inventarios";

// GET: inventário completo
export async function GET(
  _request: NextRequest,
  { params }: RouteContext<"/api/inventarios/[id]">
) {
  try {
    const inventarioId = lerId((await params).id);

    if (!inventarioId) {
      return respostaErro("ID de inventário inválido.", 400);
    }

    const inventario = await obterInventario(inventarioId);

    if (!inventario) {
      return respostaErro("Inventário não encontrado.", 404);
    }

    return NextResponse.json(inventario);
  } catch (error) {
    console.error("Erro ao buscar inventário:", error);
    return respostaErro("Não foi possível carregar o inventário.", 500);
  }
}

/*
 * PATCH: três operações exclusivas entre si
 *   { nome?, descricao? }     edita os dados (somente em andamento)
 *   { finalizar: true }       fecha o inventário
 *   { reabrir: true, senha }  reabre um inventário finalizado
 */
export async function PATCH(
  request: NextRequest,
  { params }: RouteContext<"/api/inventarios/[id]">
) {
  try {
    const inventarioId = lerId((await params).id);

    if (!inventarioId) {
      return respostaErro("Identificador de inventário inválido.", 400);
    }

    const corpo = await lerCorpo(request);

    if (!corpo) {
      return respostaErro("Corpo da requisição inválido.", 400);
    }

    if (corpo.reabrir !== undefined) {
      return reabrir(inventarioId, corpo);
    }

    return atualizarOuFinalizar(inventarioId, corpo);
  } catch (error) {
    console.error("Erro ao atualizar inventário:", error);
    return respostaErro("Não foi possível atualizar o inventário.", 500);
  }
}

async function reabrir(inventarioId: number, corpo: Record<string, unknown>) {
  if (corpo.reabrir !== true) {
    return respostaErro("A reabertura deve ser solicitada com reabrir: true.", 400);
  }

  const erroSenha = validarSenha(corpo.senha, "UPDATE_PASSWORD");
  if (erroSenha) return erroSenha;

  const [inventario] = await sql`
    UPDATE inventarios
    SET status = 'em_andamento', data_finalizacao = NULL
    WHERE id = ${inventarioId} AND status = 'finalizado'
    RETURNING id, nome, descricao, status, data_criacao, data_finalizacao;
  `;

  if (inventario) {
    return NextResponse.json({
      mensagem: "Inventário reaberto com sucesso.",
      inventario,
    });
  }

  return explicarFalha(inventarioId, "Este inventário já está em andamento.");
}

async function atualizarOuFinalizar(
  inventarioId: number,
  corpo: Record<string, unknown>
) {
  const { finalizar } = corpo;
  const alterarNome = corpo.nome !== undefined;
  const alterarDescricao = corpo.descricao !== undefined;

  if (!alterarNome && !alterarDescricao && finalizar === undefined) {
    return respostaErro("Informe pelo menos uma alteração.", 400);
  }

  const nome = alterarNome ? textoObrigatorio(corpo.nome, 120) : null;
  if (alterarNome && !nome) {
    return respostaErro("Nome inválido. Utilize até 120 caracteres.", 400);
  }

  const descricao = textoOpcional(corpo.descricao, 1000);
  if (descricao === undefined) {
    return respostaErro("Descrição inválida.", 400);
  }

  if (finalizar !== undefined && finalizar !== true) {
    return respostaErro("A finalização deve ser solicitada com finalizar: true.", 400);
  }

  const finalizando = finalizar === true;

  const [inventario] = await sql`
    UPDATE inventarios
    SET
      nome             = CASE WHEN ${alterarNome}      THEN ${nome}      ELSE nome END,
      descricao        = CASE WHEN ${alterarDescricao} THEN ${descricao} ELSE descricao END,
      status           = CASE WHEN ${finalizando} THEN 'finalizado' ELSE status END,
      data_finalizacao = CASE WHEN ${finalizando} THEN NOW() ELSE data_finalizacao END
    WHERE id = ${inventarioId} AND status = 'em_andamento'
    RETURNING id, nome, descricao, status, data_criacao, data_finalizacao;
  `;

  if (inventario) {
    return NextResponse.json({
      mensagem: finalizando
        ? "Inventário finalizado com sucesso."
        : "Inventário atualizado com sucesso.",
      inventario,
    });
  }

  return explicarFalha(
    inventarioId,
    "Este inventário está finalizado. Reabra-o para fazer alterações."
  );
}

/** Diferencia "não encontrado" (404) de "estado incompatível" (409). */
async function explicarFalha(inventarioId: number, mensagemConflito: string) {
  const [existe] = await sql`SELECT 1 FROM inventarios WHERE id = ${inventarioId}`;

  return existe
    ? respostaErro(mensagemConflito, 409)
    : respostaErro("Inventário não encontrado.", 404);
}
