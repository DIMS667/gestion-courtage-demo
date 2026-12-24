// Conversion de la saisie vers l'API et contrôles métier qui ne relèvent pas
// des simples champs obligatoires du navigateur. Fichier pur, testé.
import {personneVersApi} from "../services/agence";
import {concerneLicenceTransport} from "../services/automobile-dta";
import {dateEffetAutorisee} from "../services/dates";
import {normaliserGarantiesMoto} from "../services/garanties-moto";
import {REDUCTION_DOMMAGES_MAXIMALE, reductionDommagesPossible, reductionValide, valeursDemandees, valeursNecessaires} from "../services/garanties-valeur";
import {calculerPoidsTotal} from "../services/vehicule-poids";
import {
  estMoto,
  estMotorise,
  personneConductrice,
  type EtapeSaisie,
  type EtatSaisieAgence,
} from "./etat";

export type ContexteRequete = {
  identifiantSaisie: string;
  clientAgenceId: string | null;
  /** Date de modification connue, pour une correction d'un dossier déjà enregistré. */
  modifieLeAttendu?: string;
};

export const licenceTransportConcernee = (etat: EtatSaisieAgence) =>
  etat.produit === "automobile" && concerneLicenceTransport(etat.vehicule.usage);

function donneesProduit(etat: EtatSaisieAgence): Record<string, unknown> {
  if (!estMotorise(etat)) {
    const donnees: Record<string, unknown> = {
      informations_risque: etat.risque,
      notes_gestionnaire: etat.notes,
      date_effet: etat.dateEffet,
    };
    if (etat.produit === "sante") {
      const assure = etat.assure === "autre" ? etat.autreAssure : etat.client;
      donnees.healthRequest = {
        insuredName: `${assure.nom} ${assure.prenom}`,
        insuredPeople: [
          {
            id: "principal",
            relationship: "principal",
            firstNames: assure.prenom,
            lastName: assure.nom,
            birthDate: assure.date_naissance,
            desiredStartDate: etat.dateEffet,
          },
          ...etat.membres,
        ],
      };
    }
    return donnees;
  }

  const v = etat.vehicule;
  const moto = estMoto(etat);
  const valeurs = valeursVehicule(etat);
  return {
    notes_gestionnaire: etat.notes,
    vehicule: {
      ...v,
      type_vehicule: moto ? "moto_deux_trois_roues" : "voiture",
      annee: Number(v.date_premiere_mise_circulation.slice(0, 4)),
      puissance_fiscale: Number(v.puissance_fiscale || 0),
      nombre_places: Number(v.nombre_places),
      carrosserie: v.carrosserie || null,
      cylindree_cm3: v.cylindree_cm3 ? Number(v.cylindree_cm3) : null,
      charge_utile_kg: v.charge_utile_kg !== "" ? Number(v.charge_utile_kg) : null,
      poids_vide_kg: v.poids_vide_kg !== "" ? Number(v.poids_vide_kg) : null,
      poids_total_kg: calculerPoidsTotal(v.charge_utile_kg, v.poids_vide_kg),
      valeur_estimee: valeurs.venale && v.valeur_estimee ? Number(v.valeur_estimee) : null,
      valeur_neuve: valeurs.neuve && v.valeur_neuve ? Number(v.valeur_neuve) : null,
      possede_licence_transport: licenceTransportConcernee(etat) ? v.possede_licence_transport === "oui" : null,
    },
    couverture: {
      duree_mois: Number(etat.duree),
      date_effet_souhaitee: etat.dateEffet,
      garanties: moto ? normaliserGarantiesMoto(etat.garanties) : etat.garanties,
      formule_ipt: !moto && etat.garanties.includes("ipt") ? etat.formuleIpt || null : null,
      ajustement_rc: ajustementRcConcerne(etat) && etat.ajustementRc.sens ? {sens: etat.ajustementRc.sens, taux_pourcent: Number(etat.ajustementRc.taux.replace(",", "."))} : null,
      reduction_dommages_pourcent: reductionDommagesConcernee(etat) && etat.reductionDommages ? Number(etat.reductionDommages.replace(",", ".")) : null,
    },
    possede_dta: etat.vignette === "oui",
  };
}

/** Le bonus ou le malus sur la RC n'existe qu'au renouvellement d'une voiture (tarif RC calculé automatiquement). */
export const ajustementRcConcerne = (etat: EtatSaisieAgence) => !!etat.renouvellement && etat.produit === "automobile";

export const TAUX_MAXIMAL_AJUSTEMENT_RC = {bonus: 50, malus: 100} as const;

/** Valeurs du véhicule demandées au gestionnaire : aucune sans une garantie qui en dépend. */
export const valeursVehicule = (etat: EtatSaisieAgence) =>
  valeursDemandees(!estMotorise(etat) ? [] : estMoto(etat) ? normaliserGarantiesMoto(etat.garanties) : etat.garanties);

/** Réduction de la compagnie sur les garanties « dommages » d'une voiture. */
export const reductionDommagesConcernee = (etat: EtatSaisieAgence) =>
  etat.produit === "automobile" && reductionDommagesPossible(etat.garanties, etat.vehicule.usage);

/** Corps envoyé à POST/PATCH /backoffice/agence/souscriptions — inchangé côté serveur. */
export function construireRequete(etat: EtatSaisieAgence, contexte: ContexteRequete): Record<string, unknown> {
  const motorise = estMotorise(etat);
  const moto = estMoto(etat);
  const autreAssure = etat.assure === "autre";
  const role = motorise ? etat.conducteur : null;
  const assureConduit = motorise && autreAssure && role === "assure";
  return {
    identifiant_saisie: contexte.identifiantSaisie,
    client_agence_id: contexte.clientAgenceId,
    reference_reprise: etat.source || null,
    contrat_a_renouveler_id: etat.renouvellement?.contrat_id ?? null,
    produit: etat.produit,
    client: personneVersApi(etat.client, {souscripteur: true, chauffeur: motorise && role === "souscripteur"}, moto),
    assure: autreAssure
      ? personneVersApi(etat.autreAssure, {souscripteur: false, chauffeur: assureConduit, naissance: !motorise}, moto)
      : null,
    conducteur: motorise && role === "autre"
      ? personneVersApi(etat.autreConducteur, {souscripteur: false, chauffeur: true}, moto)
      : null,
    role_conducteur: role,
    affaire_directe: etat.apporteur === "direct",
    apporteur_id: ["direct", "apporte", ""].includes(etat.apporteur) ? null : etat.apporteur,
    apporteur_nom: etat.apporteur === "apporte" ? etat.nomApporteur.trim() : null,
    donnees: donneesProduit(etat),
    ...(contexte.modifieLeAttendu ? {modifie_le_attendu: contexte.modifieLeAttendu} : {}),
  };
}

/**
 * Contrôles d'une étape en plus des champs obligatoires du navigateur.
 * Retourne des phrases prêtes à afficher, vides si l'étape est correcte.
 */
export function controlerEtape(etat: EtatSaisieAgence, etape: EtapeSaisie): string[] {
  const erreurs: string[] = [];
  if (etape === "assurance") {
    if (!etat.assurance) erreurs.push("Choisissez l’assurance à souscrire.");
  }
  if (etape === "typeVehicule" && estMotorise(etat) && !etat.produit) {
    erreurs.push("Indiquez s’il s’agit d’une voiture ou d’une moto.");
  }
  if (etape === "client") {
    if (!etat.client.adresse_email.trim()) erreurs.push("L’adresse e-mail du souscripteur est obligatoire.");
    if (!etat.client.nui.trim()) erreurs.push("Le NIU du souscripteur est obligatoire.");
  }
  if (etape === "vehicule" && estMotorise(etat) && !etat.vehicule.carrosserie) {
    erreurs.push("Sélectionnez la carrosserie du véhicule (carte grise).");
  }
  if (etape === "conducteur" && estMotorise(etat) && !personneConductrice(etat).profession) {
    erreurs.push("Choisissez le métier du conducteur : il sert au tarif de la compagnie.");
  }
  if (etape === "couverture") {
    if (!dateEffetAutorisee(etat.dateEffet)) erreurs.push("La date d’effet doit être aujourd’hui ou une date future.");
    if (!etat.apporteur) erreurs.push("Indiquez l’origine de l’affaire.");
    if (etat.apporteur === "apporte" && etat.nomApporteur.trim().length < 2) erreurs.push("Renseignez le nom de l’apporteur.");
    if (estMotorise(etat) && etat.vignette === "") erreurs.push("Indiquez si le souscripteur a déjà sa vignette.");
    if (ajustementRcConcerne(etat) && etat.ajustementRc.sens) {
      const taux = Number(etat.ajustementRc.taux.replace(",", "."));
      const maximum = TAUX_MAXIMAL_AJUSTEMENT_RC[etat.ajustementRc.sens];
      if (!etat.ajustementRc.taux || !Number.isFinite(taux) || taux <= 0 || taux > maximum) {
        erreurs.push(`Indiquez le taux du ${etat.ajustementRc.sens} sur la RC : plus de 0 % et au plus ${maximum} %.`);
      }
    }
    if (etat.produit === "automobile") {
      const valeurs = valeursNecessaires(etat.garanties, etat.vehicule.usage);
      if (valeurs.neuve && !(Number(etat.vehicule.valeur_neuve) > 0)) erreurs.push("Indiquez la valeur neuve du véhicule : elle sert au prix des garanties choisies.");
      if (valeurs.venale && !(Number(etat.vehicule.valeur_estimee) > 0)) erreurs.push("Indiquez la valeur vénale du véhicule : elle sert au prix des garanties choisies.");
      if (reductionDommagesConcernee(etat) && !reductionValide(etat.reductionDommages)) {
        erreurs.push(`La réduction sur les garanties dommages doit être comprise entre 0 et ${REDUCTION_DOMMAGES_MAXIMALE} %.`);
      }
    }
    if (!estMoto(etat) && etat.garanties.includes("ipt") && !etat.formuleIpt) erreurs.push("Choisissez la formule de l’IPT demandée par le client.");
  }
  return erreurs;
}

/** Première étape encore incorrecte, pour y ramener le gestionnaire avant l'enregistrement. */
export function premiereEtapeIncorrecte(etat: EtatSaisieAgence, etapes: EtapeSaisie[]): {etape: EtapeSaisie; erreurs: string[]} | null {
  for (const etape of etapes) {
    const erreurs = controlerEtape(etat, etape);
    if (erreurs.length) return {etape, erreurs};
  }
  return null;
}
