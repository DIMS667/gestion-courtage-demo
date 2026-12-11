export function calculerPoidsTotal(chargeUtile: string, poidsVide: string): number | null {
  if (!chargeUtile.trim() || !poidsVide.trim()) return null;
  const charge = Number(chargeUtile), vide = Number(poidsVide);
  return Number.isInteger(charge) && charge >= 0 && charge <= 100_000 &&
    Number.isInteger(vide) && vide > 0 && vide <= 100_000 ? charge + vide : null;
}
