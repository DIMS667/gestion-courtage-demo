// Garanties dont le prix est un pourcentage de la valeur du véhicule (vol, incendie, dommages…).
// Les taux restent sur le serveur ; ici on demande seulement les informations dont il a besoin.

export const BRIS_GLACES_TOUS_RISQUES = "bris_glaces_tous_risques";
export const REDUCTION_DOMMAGES_MAXIMALE = 20;
export const VALEUR_VEHICULE_MAXIMALE = 2_000_000_000;

const SUR_VALEUR_NEUVE = ["bris_glaces_hors_tous_risques", "bris_glaces_blocs_feux", "tierce_collision", "dommages_tous_accidents"];
const DOMMAGES_SUR_VALEUR_VENALE = ["incendie", "incendie_risques_electriques", "vol_braquage", "vol_total", "vol_total_partiel"];
const SUR_VALEUR_VENALE = [...DOMMAGES_SUR_VALEUR_VENALE, "avance_sur_recours"];

/** Seules les catégories 1 à 3 ont des prix pour ces garanties. */
const usageTarife = (usage: string) => /^cat[123]_/.test(usage);

/** Valeurs à demander : seulement quand une garantie choisie en dépend. */
export const valeursDemandees = (garanties: string[]) => ({
  neuve: garanties.some(g => SUR_VALEUR_NEUVE.includes(g)),
  venale: garanties.some(g => SUR_VALEUR_VENALE.includes(g)),
});

/** Valeurs sans lesquelles le prix automatique est impossible. */
export const valeursNecessaires = (garanties: string[], usage: string) =>
  usageTarife(usage) ? valeursDemandees(garanties) : {neuve: false, venale: false};

/** Catégories 7 à 10 : aucune compagnie n'a de tarif utilisable dans l'application. */
export const categorieSansTarif = (usage: string) => /^cat(7|8|9|10)/.test(usage);

/** Garanties cochées qu'aucune compagnie ne chiffre pour ce véhicule : avec elles, aucune offre ne sort. */
export const garantiesSansPrix = (garanties: string[], usage: string): string[] =>
  garanties.filter(g => !["responsabilite_civile", "defense_et_recours"].includes(g) && (
    g === "assistance_reparation"
    || (g === "avance_sur_recours" && usage.startsWith("cat3_"))
    || usage.startsWith("cat4")));

export const reductionDommagesPossible = (garanties: string[], usage: string) =>
  usageTarife(usage) && garanties.some(g => SUR_VALEUR_NEUVE.includes(g) || DOMMAGES_SUR_VALEUR_VENALE.includes(g));

export function reductionValide(reduction: string): boolean {
  const taux = Number(reduction.replace(",", ".") || 0);
  return Number.isFinite(taux) && taux >= 0 && taux <= REDUCTION_DOMMAGES_MAXIMALE;
}

/** Cocher « Dommages tous accidents » ajoute son bris de glaces, déjà compris dans le prix. */
export function basculerGarantie(garanties: string[], code: string, choisie: boolean): string[] {
  const autres = garanties.filter(g => g !== code);
  if (code !== "dommages_tous_accidents") return choisie ? [...autres, code] : autres;
  const sansBris = autres.filter(g => g !== BRIS_GLACES_TOUS_RISQUES && (!choisie || g !== "bris_glaces_hors_tous_risques"));
  return choisie ? [...sansBris, code, BRIS_GLACES_TOUS_RISQUES] : sansBris;
}

/** Le bris de glaces tous risques suit les dommages ; seul, il peut encore être décoché. */
export const brisGlacesVerrouille = (garanties: string[]) =>
  garanties.includes("dommages_tous_accidents") || !garanties.includes(BRIS_GLACES_TOUS_RISQUES);

/** Franchise à résumer en un mot : un montant unique, une franchise par garantie, ou aucune. */
export function resumeFranchise(franchiseXaf: number, garanties: {franchise?: unknown}[]): string {
  if (franchiseXaf > 0) return `${franchiseXaf.toLocaleString("fr-FR")} FCFA`;
  return garanties.some(g => typeof g.franchise === "string" && g.franchise.trim()) ? "Selon la garantie" : "Aucune";
}

const nombre = (valeur: unknown) => Number(valeur).toLocaleString("fr-FR", {maximumFractionDigits: 4});

/** Comment le prix d'une garantie a été obtenu : taux, valeur, durée, réduction, franchise. */
export function precisionsGarantieValeur(garantie: Record<string, unknown>): string[] {
  const lignes: string[] = [];
  if (garantie.capital_montant === "Incluse") lignes.push("Déjà comprise dans une autre garantie choisie");
  if (typeof garantie.assiette_xaf === "number") {
    const valeur = garantie.assiette === "valeur_neuve" ? "valeur neuve" : "valeur vénale";
    const duree = garantie.part_duree_pourcent === 100 ? "" : ` × ${nombre(garantie.part_duree_pourcent)} % (durée)`;
    lignes.push(`${nombre(garantie.taux_pourcent)} % de la ${valeur} (${nombre(garantie.assiette_xaf)} FCFA)${duree}`);
  }
  if (typeof garantie.reduction_xaf === "number" && garantie.reduction_xaf > 0) lignes.push(`Réduction : − ${nombre(garantie.reduction_xaf)} FCFA`);
  if (typeof garantie.franchise === "string" && garantie.franchise) lignes.push(`Franchise : ${garantie.franchise}`);
  return lignes;
}
