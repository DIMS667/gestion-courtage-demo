// Règles du règlement en agence, sans affichage : montant dû, période réglée, contrôle du formulaire.
// Elles reprennent celles de l'enregistrement manuel d'un paiement du backoffice.
import type {OffreAssuranceBackoffice, PaiementManuelCreation, SuiviFractionnement} from "../services/api-backoffice";

export type ModePaiement = PaiementManuelCreation["mode_paiement"];
export type FormulaireReglement = {mode: "" | ModePaiement; reference: string; date: string};

export const MODES_PAIEMENT: {code: ModePaiement; libelle: string}[] = [
  {code: "especes", libelle: "Espèces"},
  {code: "mtn_momo", libelle: "MTN MoMo"},
  {code: "orange_money", libelle: "Orange Money"},
  {code: "virement", libelle: "Virement"},
];

export const LIBELLES_MODES: Record<string, string> = {
  ...Object.fromEntries(MODES_PAIEMENT.map(m => [m.code, m.libelle])),
  mobile_money: "Mobile Money",
};

export function dateLocaleCourante(maintenant = new Date()): string {
  return new Date(maintenant.getTime() - maintenant.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

function dateIsoValide(valeur: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valeur)) return false;
  const date = new Date(`${valeur}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === valeur;
}

/** Premier problème du formulaire, ou null quand il peut être envoyé. */
export function erreurFormulaire(formulaire: FormulaireReglement, aujourdHui = dateLocaleCourante()): string | null {
  if (!formulaire.mode) return "Choisissez le moyen de paiement.";
  if (!dateIsoValide(formulaire.date) || formulaire.date > aujourdHui) return "Indiquez une date de paiement valide, au plus tard aujourd’hui.";
  if (!formulaire.reference.trim()) return "Renseignez la référence de la transaction ou le numéro du reçu.";
  if (formulaire.reference.trim().length > 120) return "La référence ne doit pas dépasser 120 caractères.";
  return null;
}

/** Le suivi annuel ne vaut que pour l'offre retenue. */
export const suiviDeLOffre = (suivi: SuiviFractionnement | null, offre: OffreAssuranceBackoffice) =>
  suivi?.offre_id === offre.id ? suivi : null;

/** Le paiement de toute l'année n'est possible que si rien n'a encore été versé. */
export const integralAutorise = (suivi: SuiviFractionnement | null) =>
  !suivi || (suivi.mois_regles === 0 && suivi.total_encaisse_xaf === 0 && !suivi.termine);

export const periodeInitiale = (suivi: SuiviFractionnement | null) =>
  suivi && suivi.mois_regles > 0 ? String(suivi.fractions[0]?.duree_mois ?? "") : "integral";

/** Montant à encaisser pour la période choisie, et la fraction correspondante. */
export function calculerReglement(offre: OffreAssuranceBackoffice, suivi: SuiviFractionnement | null, periode: string) {
  const fraction = periode === "integral" ? undefined : suivi?.fractions.find(f => String(f.duree_mois) === periode);
  const valide = periode === "integral" ? integralAutorise(suivi) : Boolean(fraction && !suivi?.termine);
  const montant = periode === "integral" ? offre.prime_xaf : fraction?.montant_xaf;
  return {fraction, valide, montant};
}
