// Fiche « Véhicule assuré » de la consultation : tout ce qui a été saisi depuis la carte grise.
import { CATEGORIES_MOTO_AGENCE, categoriesVoitureAgence } from "./services/categories-agence";

const ENERGIES: Record<string, string> = { essence: "Essence", diesel: "Diesel", electrique: "Électrique" };
const nombre = (valeur: unknown, unite = "") =>
  typeof valeur === "number" ? `${valeur.toLocaleString("fr-FR")}${unite}` : `${String(valeur)}${unite}`;
const ouiNon = (valeur: unknown) => (valeur === true ? "Oui" : valeur === false ? "Non" : null);
const dateFr = (valeur: unknown) => String(valeur).slice(0, 10).split("-").reverse().join("/");

/** Libellé et valeur de chaque information renseignée, dans l'ordre de la saisie. */
export function champsVehicule(vehicule: Record<string, unknown>, categories: Record<string, string> = {}): [string, string][] {
  const moto = vehicule.type_vehicule === "moto_deux_trois_roues";
  const v = (cle: string) => (vehicule[cle] === "" || vehicule[cle] == null ? null : vehicule[cle]);
  const usage = v("usage");
  const libelleUsage = usage == null ? null
    : (moto ? CATEGORIES_MOTO_AGENCE : categoriesVoitureAgence(categories, String(usage)))[String(usage)] ?? String(usage);
  const lignes: [string, unknown][] = [
    ["Type", vehicule.type_vehicule ? (moto ? "Moto, scooter ou tricycle" : "Voiture") : null],
    ["Marque", v("marque")],
    ["Modèle", v("modele")],
    ["Immatriculation", v("immatriculation")],
    ["Numéro de châssis", v("numero_chassis")],
    ["Première mise en circulation", v("date_premiere_mise_circulation") && dateFr(v("date_premiere_mise_circulation"))],
    ["Année", v("date_premiere_mise_circulation") ? null : v("annee")],
    ["Énergie", v("energie") && (ENERGIES[String(v("energie"))] ?? v("energie"))],
    ["Puissance fiscale", v("puissance_fiscale") && nombre(v("puissance_fiscale"), " CV")],
    ["Carrosserie", v("carrosserie")],
    ["Cylindrée", v("cylindree_cm3") && nombre(v("cylindree_cm3"), " cm³")],
    ["Charge utile", v("charge_utile_kg") != null ? nombre(v("charge_utile_kg"), " kg") : null],
    ["Poids à vide", v("poids_vide_kg") && nombre(v("poids_vide_kg"), " kg")],
    ["Poids total", v("poids_total_kg") && nombre(v("poids_total_kg"), " kg")],
    ["Valeur vénale", v("valeur_estimee") && nombre(v("valeur_estimee"), " FCFA")],
    ["Valeur neuve", v("valeur_neuve") && nombre(v("valeur_neuve"), " FCFA")],
    ["Catégorie / usage", libelleUsage],
    ["Places, chauffeur compris", v("nombre_places")],
    ["Zone de circulation", v("zone_circulation_principale") && `Zone ${String(v("zone_circulation_principale")).replace(/^zone\s*/i, "")}`],
    ["Licence de transport (LT)", ouiNon(vehicule.possede_licence_transport)],
    ["Remorque", ouiNon(vehicule.possede_remorque)],
    ["Matières inflammables", ouiNon(vehicule.transporte_matieres_inflammables)],
  ];
  return lignes.flatMap(([libelle, valeur]): [string, string][] =>
    valeur == null || valeur === "" || valeur === 0 && libelle !== "Charge utile" ? [] : [[libelle, String(valeur)]]);
}
