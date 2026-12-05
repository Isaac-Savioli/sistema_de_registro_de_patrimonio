export type StatusInventario = "em_andamento" | "finalizado";

export interface Equipamento {
  id: number;
  numero_patrimonio: string;
  numero_serie: string | null;
  nome_equipamento: string;
  criado_em?: string;
  atualizado_em?: string;
}

export interface Sala {
  id: number;
  nome: string;
  predio: number;
  andar: number;
  /** Recolhimento é por inventário (tabela inventario_salas_recolhidas). */
  recolhida: boolean;
  recolhida_em: string | null;
  total_equipamentos: number;
  equipamentos: Equipamento[];
}

/** Dados usados na listagem de inventários. */
export interface InventarioResumo {
  id: number;
  nome: string;
  descricao: string | null;
  status: StatusInventario;
  data_criacao: string;
  data_finalizacao: string | null;
  total_equipamentos: number;
  total_salas_utilizadas: number;
  total_salas_recolhidas: number;
  total_salas: number;
}

/** Inventário completo, com salas e equipamentos. */
export interface Inventario extends InventarioResumo {
  salas: Sala[];
}

/* ---------- Busca ---------- */

export const CAMPOS_BUSCA = ["todos", "nome", "patrimonio", "serie"] as const;

export type CampoBusca = (typeof CAMPOS_BUSCA)[number];

export interface ResultadoBusca extends Equipamento {
  sala_id: number;
  sala_nome: string;
  predio: number;
  andar: number;
  sala_recolhida: boolean;
}

export interface RespostaBusca {
  termo: string;
  campo: CampoBusca;
  total: number;
  resultados: ResultadoBusca[];
}
