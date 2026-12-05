/**
 * Andares válidos por prédio. Espelha a constraint `salas_predio_andar_check`
 * do banco: o Prédio 1 só tem térreo; o Prédio 2 tem 1º e 2º andar.
 */
export const ANDARES_POR_PREDIO: Readonly<Record<number, readonly number[]>> = {
  1: [0],
  2: [1, 2],
};

export const PREDIOS = Object.keys(ANDARES_POR_PREDIO).map(Number);

/** Valida a combinação prédio/andar; retorna null se não existir. */
export function lerLocalizacao(
  predio: unknown,
  andar: unknown
): { predio: number; andar: number } | null {
  return typeof predio === "number" &&
    typeof andar === "number" &&
    ANDARES_POR_PREDIO[predio]?.includes(andar)
    ? { predio, andar }
    : null;
}

export function rotuloAndar(andar: number): string {
  return andar === 0 ? "Térreo" : `${andar}º andar`;
}

export function rotuloLocalizacao(predio: number, andar: number): string {
  return `Prédio ${predio} · ${rotuloAndar(andar)}`;
}
