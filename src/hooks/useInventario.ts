"use client";

import { useCallback, useEffect, useState } from "react";
import { mensagemErro, requisitar } from "@/lib/requisicao";
import type { Inventario } from "@/types/inventario";

/** Carrega o inventário completo e expõe `recarregar` após mutações. */
export function useInventario(id: string) {
  const [inventario, setInventario] = useState<Inventario | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  const recarregar = useCallback(async () => {
    setInventario(await requisitar<Inventario>(`/api/inventarios/${id}`));
  }, [id]);

  useEffect(() => {
    let ativo = true;

    requisitar<Inventario>(`/api/inventarios/${id}`)
      .then((dados) => ativo && setInventario(dados))
      .catch((error) => {
        if (ativo) setErro(mensagemErro(error, "Não foi possível carregar o inventário."));
      })
      .finally(() => ativo && setCarregando(false));

    return () => {
      ativo = false;
    };
  }, [id]);

  return { inventario, carregando, erro, recarregar };
}
