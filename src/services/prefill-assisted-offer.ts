import { metierDuProfil } from "./metiers";
import { concerneLicenceTransport } from "./automobile-dta";
import type { OffreAssisteeCreation } from "./api-backoffice";

export type FormulaireOffreAssistee = {
  compagnieId: string; usage: string; energie: "" | "essence" | "diesel";
  puissanceFiscale: string; nombrePlaces: string; zone: "" | "A" | "B" | "C";
  possedeRemorque: boolean; possedeLicenceTransport: boolean | null; dureeMois: string; dateEffet: string;
  possedeDta: boolean | null;
  categorieProfession: OffreAssisteeCreation["conducteur"]["categorie_professionnelle"] | "";
  professionAutre: string; dateNaissance: string; permisDelivreLe: string;
  garanties: string[]; valeurNeuve: string; valeurVenale: string; reductionDommages: string; recommandee: boolean;
};

export const formulaireOffreAssisteeVide = (): FormulaireOffreAssistee => ({
  compagnieId: "", usage: "", energie: "", puissanceFiscale: "", nombrePlaces: "", zone: "",
  possedeRemorque: false, possedeLicenceTransport: null, dureeMois: "", dateEffet: "", categorieProfession: "",
  possedeDta: null,
  professionAutre: "", dateNaissance: "", permisDelivreLe: "", garanties: [], valeurNeuve: "", valeurVenale: "", reductionDommages: "", recommandee: true,
});

const objet = (value: unknown): Record<string, unknown> => value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
const texte = (value: unknown) => typeof value === "string" ? value.trim() : "";
const nombre = (value: unknown) => typeof value === "number" && Number.isInteger(value) && value > 0 ? String(value) : "";

export function typeVehiculeOffre(donnees: Record<string, unknown>, sousType: string | null): "voiture" | "moto_deux_trois_roues" | "" {
  for (const valeur of [sousType, donnees.sous_type_automobile, objet(donnees.vehicule).type_vehicule]) {
    if (valeur === "voiture" || valeur === "moto_deux_trois_roues") return valeur;
  }
  return "";
}

export function preremplirOffreAssistee(donnees: Record<string, unknown>, conducteurHistorique: Record<string, unknown> = {}): FormulaireOffreAssistee {
  const vehicule = objet(donnees.vehicule);
  const couverture = objet(donnees.couverture);
  const conducteur = { ...conducteurHistorique, ...objet(donnees.conducteur) };
  const zone = texte(vehicule.zone_circulation_principale).toUpperCase().replace("ZONE", "").trim();
  const usage = texte(vehicule.usage);
  const metier = metierDuProfil(texte(conducteur.profession), texte(conducteur.categorie_professionnelle));
  const aliases: Record<string, string> = { cat1_professionnel: "cat1_tourisme", cat4b_transport_urbain: "cat4a_taxi_ville" };
  return {
    ...formulaireOffreAssisteeVide(),
    usage: aliases[usage] ?? usage,
    energie: vehicule.energie === "essence" || vehicule.energie === "diesel" ? vehicule.energie : "",
    puissanceFiscale: nombre(vehicule.puissance_fiscale),
    nombrePlaces: nombre(vehicule.nombre_places),
    zone: zone === "A" || zone === "B" || zone === "C" ? zone : "",
    possedeRemorque: vehicule.possede_remorque === true,
    possedeDta: typeof (donnees.possede_dta??donnees.possede_vignette)==="boolean" ? (donnees.possede_dta??donnees.possede_vignette) as boolean : null,
    possedeLicenceTransport: concerneLicenceTransport(usage) && typeof vehicule.possede_licence_transport === "boolean" ? vehicule.possede_licence_transport : null,
    dureeMois: nombre(couverture.duree_mois),
    dateEffet: couverture.date_effet_inconnue === true ? "" : texte(couverture.date_effet_souhaitee),
    categorieProfession: metier?.categorie ?? texte(conducteur.categorie_professionnelle) as FormulaireOffreAssistee["categorieProfession"],
    professionAutre: metier?.libelle ?? texte(conducteur.profession),
    valeurNeuve: nombre(vehicule.valeur_neuve),
    valeurVenale: nombre(vehicule.valeur_estimee),
    reductionDommages: Number(couverture.reduction_dommages_pourcent) > 0 ? String(Number(couverture.reduction_dommages_pourcent)) : "",
    dateNaissance: texte(conducteur.date_naissance),
    permisDelivreLe: texte(conducteur.permis_delivre_le),
    garanties: Array.isArray(couverture.garanties) ? [...new Set(couverture.garanties.filter((value): value is string => typeof value === "string"))] : [],
  };
}
