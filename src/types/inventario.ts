export interface Equipamento {
  id: number;
  numero_patrimonio: string;
  nome_equipamento: string;
  criado_em?: string;
  atualizado_em?: string;
}

export interface Sala {
  id: number;
  nome: string;
  predio: number;
  andar: number;
  recolhida: boolean;
  total_equipamentos: number;
  equipamentos: Equipamento[];
}

export interface Inventario {
  id: number;
  nome: string;
  descricao: string | null;
  status: "em_andamento" | "finalizado";
  data_criacao: string;
  data_finalizacao: string | null;
  total_equipamentos: number;
  total_salas_utilizadas: number;
  total_salas_recolhidas: number;
  total_salas: number;
  salas: Sala[];
}
