export const CATEGORIES_MOTO_AGENCE: Record<string, string> = {
  cat5: "CAT5A — Usage privé",
  cat5_bis: "CAT5B — Transport payant",
};

const HISTORIQUES: Record<string, string> = {
  cat1_professionnel: "CAT1 — Usage professionnel",
  cat4b_transport_urbain: "CAT4 B — Transport urbain",
};

export function categoriesVoitureAgence(catalogue: Record<string, string>, usageActuel: string): Record<string, string> {
  return HISTORIQUES[usageActuel] && !catalogue[usageActuel]
    ? {...catalogue, [usageActuel]: HISTORIQUES[usageActuel]}
    : catalogue;
}
