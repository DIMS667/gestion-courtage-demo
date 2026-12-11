const JOUR_MS = 86_400_000;

function lireDate(valeur: string): Date | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valeur)) return undefined;
  const date = new Date(`${valeur}T00:00:00Z`);
  return Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === valeur ? date : undefined;
}

/** Dernier jour couvert : 30 jours par mois, 365 jours par année entière. */
export function dateEcheanceAssurance(dateEffet: string, dureeMois: number | null): string {
  const date = lireDate(dateEffet);
  if (!date || dureeMois === null || !Number.isInteger(dureeMois) || dureeMois < 1 || dureeMois > 120) return "";
  const jours = Math.floor(dureeMois / 12) * 365 + (dureeMois % 12) * 30;
  return new Date(date.valueOf() + (jours - 1) * JOUR_MS).toISOString().slice(0, 10);
}

export function lendemain(date: string): string {
  const valeur = lireDate(date);
  return valeur ? new Date(valeur.valueOf() + JOUR_MS).toISOString().slice(0, 10) : "";
}
