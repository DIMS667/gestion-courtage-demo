const categoriesAvecLicenceTransport = new Set([
  "cat3_transport", "cat4a_city_taxi", "cat4b_interurban_transport", "transport",
  "cat3_transport_marchandises_tiers", "cat4a_taxi_ville",
  "cat4b_transport_urbain", "cat4b_transport_interurbain",
]);

export const concerneLicenceTransport = (usage: string) => categoriesAvecLicenceTransport.has(usage);

export function montantDta(usage: string, puissance: number, licenceTransport: boolean | null, possedeDta = false): number | undefined {
  if (possedeDta) return 0;
  if (!Number.isInteger(puissance) || puissance < 2 || puissance > 99) return undefined;
  const avecLt = concerneLicenceTransport(usage) && licenceTransport === true;
  const tranche = puissance <= 7 ? 0 : puissance <= 13 ? 1 : puissance <= 20 ? 2 : 3;
  return (avecLt ? [15000, 25000, 50000, 150000] : [30000, 50000, 75000, 200000])[tranche];
}

export function explicationDta(value: unknown): string | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  const detail = value as Record<string, unknown>;
  if (detail.tarif === "deja_acquittee") return "DTA déjà acquittée : aucun montant ajouté à cette offre.";
  if (detail.tarif === "avec_lt") return "DTA au tarif avec licence de transport (LT).";
  if (detail.tarif === "general") return detail.possede_licence_transport === false
    ? "Sans licence de transport, le tarif général de la DTA s’applique."
    : "DTA au tarif général.";
  return undefined;
}
