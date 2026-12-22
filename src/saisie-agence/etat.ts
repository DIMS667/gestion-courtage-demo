// État de la saisie en agence et lecture des dossiers existants.
// Tout ce fichier est pur (aucun React) afin d'être testé simplement.
import {debutRenouvellement} from "../services/renouvellement";
import {normaliserGarantiesMoto} from "../services/garanties-moto";
import {
  objetAgence,
  personneAgenceVide,
  personneDepuisFiche,
  roleConducteurDepuisDonnees,
  vehiculeAgenceVide,
  type ClientAgence,
  type PersonneAgence,
  type RenouvellementAgence,
  type RoleConducteurAgence,
  type SourceAgence,
  type VehiculeAgence,
} from "../services/agence";
import type {DetailDemandeClient} from "../services/api-backoffice";

/** Qui est l'assuré : le souscripteur lui-même, ou une autre personne saisie à la main. */
export type ChoixAssure = "souscripteur" | "autre";
/** Qui conduit : le souscripteur, l'assuré (s'il est une autre personne) ou une autre personne. */
export type ChoixConducteur = RoleConducteurAgence;

export type MembreSante = {
  id: string;
  relationship: "spouse" | "child";
  firstNames: string;
  lastName: string;
  birthDate: string;
};

export type EtatSaisieAgence = {
  /** Famille choisie : automobile, sante, voyage… */
  assurance: string;
  /** Produit envoyé à l'API : automobile (voiture), moto, sante… */
  produit: string;
  /** Référence d'un ancien dossier dont les informations ont été reprises. */
  source: string;
  /** Fiche du client déjà enregistré, choisie à l’étape Souscripteur : le dossier lui est rattaché. */
  clientExistant: {id: string; nom: string} | null;
  client: PersonneAgence;
  assure: ChoixAssure;
  autreAssure: PersonneAgence;
  conducteur: ChoixConducteur;
  autreConducteur: PersonneAgence;
  vehicule: VehiculeAgence;
  dateEffet: string;
  duree: string;
  vignette: "" | "oui" | "non";
  garanties: string[];
  /** Formule de l’IPT, obligatoire dès que l’IPT est demandée. */
  formuleIpt: string;
  /** Renouvellement : bonus ou malus appliqué uniquement à la prime RC. */
  ajustementRc: {sens: "" | "bonus" | "malus"; taux: string};
  /** Réduction en % accordée sur les garanties « dommages » ; vide = aucune. */
  reductionDommages: string;
  risque: Record<string, string>;
  membres: MembreSante[];
  notes: string;
  /** "direct", "apporte" ou l'identifiant d'un apporteur enregistré. */
  apporteur: string;
  nomApporteur: string;
  /** Renseigné quand la saisie renouvelle un contrat déjà émis. */
  renouvellement: RenouvellementAgence | null;
};

export type EtapeSaisie = "assurance" | "typeVehicule" | "client" | "vehicule" | "conducteur" | "assure" | "couverture" | "recapitulatif";

export const TITRES_ETAPES: Record<EtapeSaisie, string> = {
  assurance: "Assurance",
  typeVehicule: "Type de véhicule",
  client: "Souscripteur",
  vehicule: "Véhicule et assuré",
  conducteur: "Conducteur",
  assure: "Assuré",
  couverture: "Couverture",
  recapitulatif: "Récapitulatif",
};

export const estMotorise = (etat: Pick<EtatSaisieAgence, "assurance">) => etat.assurance === "automobile";
export const estMoto = (etat: Pick<EtatSaisieAgence, "produit">) => etat.produit === "moto";

/** Le parcours suit les documents remis par le client : CNI, carte grise, permis. */
export function etapesSaisie(etat: Pick<EtatSaisieAgence, "assurance">): EtapeSaisie[] {
  if (estMotorise(etat)) return ["assurance", "typeVehicule", "client", "vehicule", "conducteur", "couverture", "recapitulatif"];
  if (etat.assurance) return ["assurance", "client", "assure", "couverture", "recapitulatif"];
  return ["assurance", "client", "couverture", "recapitulatif"];
}

/** Après un changement d'assurance ou de type de véhicule : on garde les écrans validés situés avant l'écran courant. */
export function validationsApresChoix(validees: Set<EtapeSaisie>, etapes: EtapeSaisie[], courante: EtapeSaisie): Set<EtapeSaisie> {
  const position = etapes.indexOf(courante);
  return new Set([...validees].filter(etape => {
    const rang = etapes.indexOf(etape);
    return rang >= 0 && rang < position;
  }));
}

export const garantiesParDefaut = (produit: string) =>
  produit === "moto" ? normaliserGarantiesMoto([]) : ["responsabilite_civile", "defense_et_recours"];

export function etatVide(): EtatSaisieAgence {
  return {
    assurance: "",
    produit: "",
    source: "",
    clientExistant: null,
    client: personneAgenceVide(),
    assure: "souscripteur",
    autreAssure: personneAgenceVide(),
    conducteur: "souscripteur",
    autreConducteur: personneAgenceVide(),
    vehicule: vehiculeAgenceVide(),
    dateEffet: "",
    duree: "",
    vignette: "",
    garanties: [],
    formuleIpt: "",
    ajustementRc: {sens: "", taux: ""},
    reductionDommages: "",
    risque: {},
    membres: [],
    notes: "",
    apporteur: "",
    nomApporteur: "",
    renouvellement: null,
  };
}

/** Personne qui conduit réellement, selon la réponse à « Qui conduit le véhicule ? ». */
export function personneConductrice(etat: EtatSaisieAgence): PersonneAgence {
  if (etat.conducteur === "assure" && etat.assure === "autre") return etat.autreAssure;
  if (etat.conducteur === "autre") return etat.autreConducteur;
  return etat.client;
}

/** Le conducteur « assuré » n'a de sens que si l'assuré est une autre personne. */
export function conducteurCoherent(conducteur: ChoixConducteur, assure: ChoixAssure): ChoixConducteur {
  return conducteur === "assure" && assure !== "autre" ? "souscripteur" : conducteur;
}

/** Changer la réponse « Qui est l'assuré ? » sans laisser un conducteur impossible. */
export function changerAssure(etat: EtatSaisieAgence, assure: ChoixAssure): EtatSaisieAgence {
  return {...etat, assure, conducteur: conducteurCoherent(etat.conducteur, assure)};
}

/** Choisir l'assurance et le type de véhicule remet à zéro ce qui dépend du produit. */
export function choisirProduit(etat: EtatSaisieAgence, assurance: string, produit: string): EtatSaisieAgence {
  if (etat.assurance === assurance && etat.produit === produit) return etat;
  return {
    ...etat,
    assurance,
    produit,
    assure: "souscripteur",
    conducteur: "souscripteur",
    vehicule: vehiculeAgenceVide(),
    dateEffet: "",
    duree: "",
    garanties: garantiesParDefaut(produit),
    formuleIpt: "",
    reductionDommages: "",
    risque: {},
    membres: [],
  };
}

const donneesMoto = (data: Record<string, unknown>, produit?: string | null) =>
  produit === "moto" ||
  produit === "moto_deux_trois_roues" ||
  data.sous_type_automobile === "moto_deux_trois_roues" ||
  objetAgence(data.vehicule).type_vehicule === "moto_deux_trois_roues";

export function lecturePersonne(data: Record<string, unknown>): PersonneAgence {
  const resultat = personneAgenceVide();
  for (const cle of Object.keys(resultat) as (keyof PersonneAgence)[]) {
    if (typeof data[cle] === "string") resultat[cle] = String(data[cle]);
  }
  if (!resultat.prenom && typeof data.prenoms === "string") resultat.prenom = data.prenoms;
  return resultat;
}

export function lectureVehicule(data: Record<string, unknown>): VehiculeAgence {
  const source = objetAgence(data.vehicule);
  const valeurs = vehiculeAgenceVide();
  for (const cle of Object.keys(valeurs) as (keyof VehiculeAgence)[]) {
    const valeur = source[cle];
    if (typeof valeur === "string" || typeof valeur === "number") Object.assign(valeurs, {[cle]: String(valeur)});
    if (typeof valeur === "boolean") Object.assign(valeurs, {[cle]: valeur});
  }
  if (typeof source.possede_licence_transport === "boolean") {
    valeurs.possede_licence_transport = source.possede_licence_transport ? "oui" : "non";
  }
  return valeurs;
}

function lectureMembres(data: Record<string, unknown>): MembreSante[] {
  const personnes = objetAgence(data.healthRequest).insuredPeople;
  if (!Array.isArray(personnes)) return [];
  return personnes.flatMap(personne => {
    const m = objetAgence(personne);
    if (m.relationship !== "spouse" && m.relationship !== "child") return [];
    return [{
      id: String(m.id ?? crypto.randomUUID()),
      relationship: m.relationship,
      firstNames: String(m.firstNames ?? ""),
      lastName: String(m.lastName ?? ""),
      birthDate: String(m.birthDate ?? ""),
    }];
  });
}

const lectureTextes = (valeur: unknown) =>
  Object.fromEntries(Object.entries(objetAgence(valeur)).filter((e): e is [string, string] => typeof e[1] === "string"));

const lectureVignette = (data: Record<string, unknown>): EtatSaisieAgence["vignette"] => {
  const valeur = data.possede_dta ?? data.possede_vignette;
  return valeur === true ? "oui" : valeur === false ? "non" : "";
};

function lectureGaranties(couverture: Record<string, unknown>, moto: boolean): string[] {
  const choix = Array.isArray(couverture.garanties)
    ? couverture.garanties.filter((g): g is string => typeof g === "string")
    : [];
  return moto ? normaliserGarantiesMoto(choix) : [...new Set(["responsabilite_civile", "defense_et_recours", ...choix])];
}

function lectureRenouvellement(valeur: unknown): RenouvellementAgence | null {
  const r = objetAgence(valeur);
  if (typeof r.contrat_id !== "string" || typeof r.date_expiration !== "string") return null;
  return {
    contrat_id: r.contrat_id,
    contrat_reference: String(r.contrat_reference ?? ""),
    numero_police: typeof r.numero_police === "string" ? r.numero_police : null,
    assureur: String(r.assureur ?? ""),
    date_expiration: r.date_expiration,
    ...(typeof r.duree_mois === "number" ? {duree_mois: r.duree_mois} : {}),
  };
}

function lectureAjustementRc(couverture: Record<string, unknown>): EtatSaisieAgence["ajustementRc"] {
  const a = objetAgence(couverture.ajustement_rc);
  return a.sens === "bonus" || a.sens === "malus" ? {sens: a.sens, taux: String(a.taux_pourcent ?? "")} : {sens: "", taux: ""};
}

const lectureFormuleIpt = (couverture: Record<string, unknown>) =>
  Array.isArray(couverture.garanties) && couverture.garanties.includes("ipt") && typeof couverture.formule_ipt === "string"
    ? couverture.formule_ipt : "";

/** Rouvre un dossier agence déjà enregistré, avec les réponses qui avaient été données. */
export function etatDepuisDossier(dossier: DetailDemandeClient): EtatSaisieAgence {
  const data = dossier.donnees ?? {};
  const couverture = objetAgence(data.couverture);
  const saisie = dossier.saisie_backoffice ?? {};
  const moto = donneesMoto(data, dossier.sous_type ?? dossier.produit);
  const assure: ChoixAssure = objetAgence(data.beneficiaire).pour_autrui === true ? "autre" : "souscripteur";
  return {
    ...etatVide(),
    assurance: dossier.produit === "moto" || moto ? "automobile" : dossier.produit,
    produit: moto ? "moto" : dossier.produit,
    client: lecturePersonne(objetAgence(data.souscripteur)),
    assure,
    autreAssure: lecturePersonne(objetAgence(data.assure)),
    conducteur: conducteurCoherent(roleConducteurDepuisDonnees(data), assure),
    autreConducteur: lecturePersonne(objetAgence(data.conducteur)),
    vehicule: lectureVehicule(data),
    dateEffet: String(couverture.date_effet_souhaitee ?? data.date_effet ?? ""),
    duree: couverture.duree_mois ? String(couverture.duree_mois) : "",
    vignette: lectureVignette(data),
    garanties: lectureGaranties(couverture, moto),
    formuleIpt: lectureFormuleIpt(couverture),
    ajustementRc: lectureAjustementRc(couverture),
    reductionDommages: couverture.reduction_dommages_pourcent ? String(Number(couverture.reduction_dommages_pourcent)) : "",
    risque: lectureTextes(data.informations_risque),
    membres: lectureMembres(data),
    notes: String(data.notes_gestionnaire ?? ""),
    apporteur: saisie.affaire_directe === true
      ? "direct"
      : String(saisie.apporteur_id ?? (saisie.apporteur_libelle ? "apporte" : "")),
    nomApporteur: String(saisie.apporteur_libelle ?? ""),
    renouvellement: lectureRenouvellement(saisie.renouvellement),
  };
}

/** Nouvelle souscription pour une fiche client agence déjà connue. */
export function etatDepuisClient(fiche: ClientAgence): EtatSaisieAgence {
  return choisirClientExistant(etatVide(), fiche);
}

/** Affaire nouvelle : seules les informations personnelles du client sont reprises, jamais son véhicule. */
export function choisirClientExistant(etat: EtatSaisieAgence, fiche: ClientAgence): EtatSaisieAgence {
  return {...etat, client: personneDepuisFiche(fiche), clientExistant: {id: fiche.id, nom: fiche.nom_complet}};
}

export function retirerClientExistant(etat: EtatSaisieAgence): EtatSaisieAgence {
  return {...etat, client: personneAgenceVide(), clientExistant: null};
}

/** Reprend un ancien dossier du même client sans écraser ce qui est déjà saisi pour lui. */
export function appliquerReprise(etat: EtatSaisieAgence, ancien: SourceAgence): EtatSaisieAgence {
  const data = ancien.donnees;
  const couverture = objetAgence(data.couverture);
  const beneficiaire = objetAgence(data.beneficiaire);
  const profil = objetAgence(data.conducteur);
  const souscripteur = lecturePersonne(objetAgence(data.souscripteur));
  const moto = donneesMoto(data, ancien.produit);

  const client = {...etat.client};
  for (const cle of Object.keys(client) as (keyof PersonneAgence)[]) {
    if (!client[cle] && souscripteur[cle]) client[cle] = souscripteur[cle];
  }
  if (profil.est_souscripteur !== false) {
    for (const cle of ["date_naissance", "profession", "numero_permis", "categorie_permis", "permis_delivre_le", "permis_valide_jusqu_au"] as const) {
      if (!client[cle] && typeof profil[cle] === "string") client[cle] = String(profil[cle]);
    }
  }

  const assure: ChoixAssure = beneficiaire.pour_autrui === true ? "autre" : "souscripteur";
  const conducteur = conducteurCoherent(roleConducteurDepuisDonnees(data), assure);
  let autreAssure = assure === "autre" ? lecturePersonne(objetAgence(data.assure)) : etat.autreAssure;
  if (conducteur === "assure") {
    const assureSource = objetAgence(data.assure);
    autreAssure = {
      ...autreAssure,
      ...lecturePersonne({...assureSource, ...profil, prenom: profil.prenoms ?? profil.prenom ?? assureSource.prenom}),
    };
  }

  return {
    ...etat,
    source: ancien.reference,
    assurance: moto || ancien.produit === "automobile" ? "automobile" : ancien.produit,
    produit: moto ? "moto" : ancien.produit,
    client,
    assure,
    autreAssure,
    conducteur,
    autreConducteur: conducteur === "autre" ? lecturePersonne(profil) : etat.autreConducteur,
    vehicule: lectureVehicule(data),
    duree: couverture.duree_mois ? String(couverture.duree_mois) : "",
    dateEffet: "",
    vignette: lectureVignette(data),
    garanties: lectureGaranties(couverture, moto),
    formuleIpt: lectureFormuleIpt(couverture),
    risque: lectureTextes(data.informations_risque),
  };
}

/** Lendemain de l’échéance, ou aujourd’hui si l’ancien contrat est déjà terminé. */
export const dateEffetRenouvellement = debutRenouvellement;

/** Renouvellement : tout est repris de l’ancien contrat, la date d’effet suit son échéance. */
export function appliquerRenouvellement(etat: EtatSaisieAgence, ancien: SourceAgence, renouvellement: RenouvellementAgence, aujourdhui: string): EtatSaisieAgence {
  return {
    ...appliquerReprise(etat, ancien),
    renouvellement,
    dateEffet: dateEffetRenouvellement(renouvellement.date_expiration, aujourdhui),
    // Un renouvellement garde la durée de la souscription d'origine.
    ...(renouvellement.duree_mois ? {duree: String(renouvellement.duree_mois)} : {}),
  };
}

export const nomComplet = (personne: Pick<PersonneAgence, "nom" | "prenom">) =>
  [personne.nom, personne.prenom].map(v => v.trim()).filter(Boolean).join(" ");
