// Normaliza texto para matching de heurísticas: minúsculas, sin diacríticos, espacios colapsados.
// NO se usa para mostrar al usuario — solo para clasificar.

export function normalizeForMatch(s) {
  if (!s) return '';
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // quita diacríticos combinantes
    .replace(/\s+/g, ' ')
    .trim();
}

// BOE devuelve fechas como '20240515'. Las pasamos a ISO date (YYYY-MM-DD).
export function boeDateToIso(yyyymmdd) {
  if (!yyyymmdd || yyyymmdd.length !== 8) return null;
  return `${yyyymmdd.slice(0, 4)}-${yyyymmdd.slice(4, 6)}-${yyyymmdd.slice(6, 8)}`;
}
