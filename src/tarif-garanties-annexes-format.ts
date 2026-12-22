import type { DetailCompagniePartenaire } from "@/src/services/api-backoffice";

type Regle = DetailCompagniePartenaire["garanties_tarifaires"][number];

const TOUTES = "toutes";

const categories: Record<string, string> = {
  "1": "1 — Tourisme",
  "2": "2 — Transport de produits",
  "3": "3 — Marchandises de tiers",
  "4A": "4 A — Taxis",
  "4B": "4 B — Transport interurbain",
  "4C": "4 C — Personnel et élèves",
  "4": "4 — Transport public de voyageurs",
  "5": "5 — Motos",
  "6": "6 — Garagistes et vendeurs",
  "7": "7 — Auto-école",
  "8": "8 — Location",
  "6A": "6 A — Garagistes et vendeurs, tourisme",
  "6B": "6 B — Garagistes et vendeurs, utilitaires",
  "7A": "7 A — Auto-école, tourisme, sans double commande",
  "7B": "7 B — Auto-école, utilitaires et cars, sans double commande",
  "7C": "7 C — Auto-école, tourisme, avec double commande",
  "7D": "7 D — Auto-école, utilitaires et cars, avec double commande",
  "8A": "8 A — Location avec chauffeur",
  "8B": "8 B — Location sans chauffeur",
  "9": "9 — Engins de chantier",
  "10": "10 — Ambulances et véhicules funéraires",
  [TOUTES]: "Toutes catégories : bonus, malus, recours, remorquage",
};

const assiettes: Record<string, string> = {
  valeur_venale: "Valeur vénale",
  valeur_neuve_actualisee: "Valeur neuve actualisée",
  valeur_neuve: "Valeur neuve",
  prix_concessionnaire: "Prix chez le concessionnaire",
  valeur_vehicule_remorque: "Valeur du véhicule et de la remorque",
  prime_rc: "Prime RC",
  prime_dommages: "Prime dommages",
  prime: "Prime",
  va: "« VA » (non défini)",
  vd: "« VD » (non défini)",
  vn: "« VN » (non défini)",
};

const nombre = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 4 });

export const cleCategorie = (regle: Pick<Regle, "categorie" | "sous_categorie">) =>
  regle.categorie === null ? TOUTES : `${regle.categorie}${regle.sous_categorie ?? ""}`;

export const libelleCategorie = (cle: string) => categories[cle] ?? cle;

export const libelleAssiette = (assiette: string | null) => (assiette ? assiettes[assiette] ?? assiette : "—");

export const afficherTaux = (taux: string | number | null | undefined) =>
  taux === null || taux === undefined ? "—" : `${nombre.format(Number(taux))} %`;

export const afficherMontant = (montant: number | null | undefined) =>
  montant === null || montant === undefined ? "—" : nombre.format(montant);

export function afficherPrime(regle: Pick<Regle, "montant_min_xaf" | "montant_max_xaf">) {
  if (regle.montant_min_xaf === null) return "—";
  const montant = `${afficherMontant(regle.montant_min_xaf)} FCFA`;
  return regle.montant_min_xaf === regle.montant_max_xaf ? montant : `Minimum ${montant}`;
}

export function afficherFranchise(
  regle: Pick<Regle, "franchise_taux_pourcent" | "franchise_min_xaf" | "franchise_max_xaf">,
) {
  const { franchise_taux_pourcent: taux, franchise_min_xaf: minimum, franchise_max_xaf: maximum } = regle;
  if (taux !== null && Number(taux) === 0 && minimum === null) return "Aucune";
  if (taux === null && minimum !== null && minimum === maximum) return `${afficherMontant(minimum)} FCFA`;
  const morceaux = [
    taux === null ? null : afficherTaux(taux),
    minimum === null ? null : `minimum ${afficherMontant(minimum)} FCFA`,
    maximum === null ? null : `maximum ${afficherMontant(maximum)} FCFA`,
  ].filter(Boolean);
  return morceaux.length ? morceaux.join(", ") : "—";
}
