export const FUSO_HORARIO = "America/Sao_Paulo";

const formatoData = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: FUSO_HORARIO,
});

const formatoDataHora = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: FUSO_HORARIO,
});

export function formatarData(data: string | null | undefined) {
  return data ? formatoData.format(new Date(data)) : "—";
}

export function formatarDataHora(data: string | null | undefined) {
  return data ? formatoDataHora.format(new Date(data)) : "—";
}

export function codigoInventario(id: number) {
  return `#${String(id).padStart(3, "0")}`;
}

export function plural(quantidade: number, singular: string, pluralTexto: string) {
  return `${quantidade} ${quantidade === 1 ? singular : pluralTexto}`;
}

export function percentual(parte: number, total: number) {
  return total > 0 ? Math.round((parte / total) * 100) : 0;
}
