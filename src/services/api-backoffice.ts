import {lireDetailsValidationApi,type DetailValidationApi} from "./erreurs-validation-api";

export type RoleBackoffice = "gestionnaire" | "admin" | "super_admin";
export type StatutBackoffice = "actif" | "bloque";
export type StatutCompteClient = "en_attente_verification" | "actif" | "bloque";

export type ClientBackoffice = {
  id: string;
  nom_complet: string;
  adresse_email: string;
  numero_telephone: string;
  adresse: string;
  ville: string;
  statut: StatutCompteClient;
  cree_le: string;
  nombre_demandes: number;
  nombre_sinistres: number;
  nombre_documents: number;
};

export type UtilisateurBackoffice = {
  id: string;
  nom_complet: string;
  adresse_email: string;
  numero_telephone: string;
  role: RoleBackoffice;
  statut: StatutBackoffice;
  mfa_active: boolean;
  doit_changer_mot_de_passe: boolean;
};

export type StatutDemande =
  | "nouvelle"
  | "en_analyse"
  | "propositions_disponibles"
  | "offre_selectionnee"
  | "documents_requis"
  | "paiement_en_attente"
  | "contrat_en_preparation"
  | "police_disponible"
  | "finalisee";

export type IntervenantDemande = {
  id: string;
  nom_complet: string;
  role: RoleBackoffice;
};

export type ResumeDemandeClient = {
  origine: "portail" | "agence";
  id: string;
  reference: string;
  produit: string;
  libelle_produit: string;
  sous_type: "voiture" | "moto_deux_trois_roues" | null;
  mode_preparation: "saisie_directe" | "delegation_courtier";
  statut: StatutDemande;
  responsable: IntervenantDemande | null;
  prise_en_charge_le: string | null;
  client: {
    id: string;
    nom_complet: string;
    adresse_email: string;
    numero_telephone: string;
  };
  cree_le: string;
  modifie_le: string;
};

export type DetailDemandeClient = ResumeDemandeClient & {
  saisie_backoffice?: Record<string,unknown> | null;
  donnees: Record<string, unknown>;
};

export type MessageConversationBackoffice = {
  id: string;
  demande_reference: string;
  type_auteur: "client" | "courtier";
  auteur_nom: string;
  contenu: string;
  cree_le: string;
};

export type CorrectionResponsabiliteCivile = {
  version_regles: string;
  base: "rc";
  date_reference: string;
  prime_initiale_xaf: number;
  taux_pourcent: -10 | 0 | 10;
  montant_xaf: number;
  prime_corrigee_xaf: number;
  motifs: string[];
};

export type OffreAssuranceBackoffice = {
  id: string;
  compagnie_id: string | null;
  origine: "manuelle" | "automatique" | "assistee";
  bareme_id: string | null;
  formule_tarifaire_code: string | null;
  detail_calcul: Record<string, unknown> & { correction_rc?: CorrectionResponsabiliteCivile };
  reference: string;
  demande_reference: string;
  produit: string;
  libelle_produit: string;
  assureur: string;
  prime_xaf: number;
  duree_mois: number;
  date_effet: string;
  franchise_xaf: number;
  garanties: string[];
  options: string[];
  exclusions: string[];
  documents_requis: string[];
  recommandee: boolean;
  conseil: string;
  transmise: boolean;
  publiee_le: string | null;
  selectionnee: boolean;
  cree_le: string;
};

export type CapitauxPersonnes = {
  deces_xaf: number;
  invalidite_xaf: number;
  frais_traitement_xaf: number;
};

export type LigneTarificationOffre = {
  code?: string | null;
  libelle: string;
  prime_xaf: number;
  annuite_xaf?: number | null;
  capital_montant?: string | null;
  franchise?: string | null;
  capitaux_personnes?: CapitauxPersonnes;
};

export type TarificationOffre = {
  garanties_detail: LigneTarificationOffre[];
  accessoires_xaf: number;
  fichier_asac_xaf: number;
  carte_cemac_xaf: number;
  dta_xaf: number;
  autres_frais_xaf: number;
};

export type GarantieCatalogueOffre = {
  code: string;
  libelle: string;
  obligatoire: boolean;
};

export type CatalogueOffreAssistee = {
  compagnie_id: string;
  compagnie_nom: string;
  bareme_code: string;
  categories: string[];
  durees_mois: number[];
  garanties: GarantieCatalogueOffre[];
  durees_par_categorie: Record<string, number[]>;
  garanties_par_categorie: Record<string, GarantieCatalogueOffre[]>;
};

export type OffreAssisteeCreation = {
  compagnie_id: string;
  sous_type_automobile?: "voiture" | "moto_deux_trois_roues";
  possede_dta?: boolean;
  usage: string;
  energie: "essence" | "diesel";
  puissance_fiscale: number;
  nombre_places: number;
  zone_circulation: "A" | "B" | "C";
  possede_remorque: boolean;
  possede_licence_transport: boolean | null;
  duree_mois: number;
  date_effet: string;
  conducteur: {
    categorie_professionnelle:
      | "delegue_medical"
      | "delegue_inspecteur_commercial"
      | "publicite"
      | "agent_attache_delegue_commercial"
      | "inspecteur_voyageur_commerce"
      | "representant_inspecteur_ventes"
      | "photographe_reporter"
      | "gardiennage_securite"
      | "boulangerie"
      | "clerge"
      | "autre";
    profession: string;
    date_naissance: string;
    permis_delivre_le: string;
  };
  garanties: string[];
  valeur_neuve?: number | null;
  valeur_estimee?: number | null;
  reduction_dommages_pourcent?: number | null;
  recommandee: boolean;
};

export type CompagniePartenaireResume = {
  id: string;
  code: string;
  nom: string;
  sigle: string;
  statut: string;
  logo_url: string | null;
  nombre_baremes: number;
  nombre_offres: number;
  nombre_contrats: number;
  nombre_sinistres: number;
};

export type DetailCompagniePartenaire = CompagniePartenaireResume & {
  logo_modifie_le: string | null;
  regles_profil_automobile: Array<{
    bareme_code: string;
    version_regles: string;
    assiette: "rc";
    age_seuil_ans: number;
    permis_seuil_ans: number;
    majoration_pourcent: number;
    reduction_clerge_pourcent: number;
    majorations_cumulables: boolean;
    professions_majorees: Array<{ code: string; libelle: string }>;
  }>;
  baremes: Array<{
    id: string;
    code: string;
    produit: string;
    libelle: string;
    partenaire: string | null;
    statut: string;
    date_signature_document: string | null;
    valide_du: string | null;
    valide_au: string | null;
    paiement_autorise: boolean;
    raison_suspension: string;
    notes?: string;
    nombre_regles: number;
    nombre_franchises: number;
    nombre_reductions: number;
    nombre_formules: number;
    nombre_tarifs: number;
    nombre_prestations: number;
  }>;
  garanties_tarifaires: Array<{
    categorie: number | null;
    sous_categorie: string;
    garantie_code: string;
    garantie_libelle: string;
    type_regle: string;
    taux_pourcent: string | null;
    montant_min_xaf: number | null;
    montant_max_xaf: number | null;
    assiette: string | null;
    taux_flotte_pourcent: string | null;
    franchise_taux_pourcent: string | null;
    franchise_min_xaf: number | null;
    franchise_max_xaf: number | null;
    a_confirmer: boolean;
    note: string;
    page_source: number;
  }>;
  options_ipt?: Array<{
    groupe: string;
    code: string;
    capital_deces_xaf: number;
    capital_ipt_xaf: number;
    frais_traitement_xaf: number | null;
    total_passagers_xaf: number;
    total_chauffeur_xaf: number | null;
    prime_nette_xaf: number | null;
    accessoires_xaf: number;
    taxes_xaf: number;
    prime_ttc_xaf: number;
    a_confirmer: boolean;
    note: string;
    page_source: number;
  }>;
  reductions_franchise?: Array<{
    type_portefeuille: string;
    franchise_taux_pourcent: string | null;
    franchise_min_xaf: number | null;
    franchise_max_xaf: number | null;
    taux_max_pourcent: string;
    page_source: number;
  }>;
  tarifs_automobile_lecture_directe: Array<{
    id: string;
    bareme_code: string;
    source_feuille: string;
    source_ligne: number;
    categorie_code: string;
    zone: string | null;
    energie: string | null;
    puissance_min: number | null;
    puissance_max: number | null;
    duree_mois: number;
    passagers_min: number | null;
    passagers_max: number | null;
    nombre_places_total: number | null;
    possede_remorque: boolean | null;
    garanties_codes: string[];
    prime_rc_rti_xaf: number | string;
    prime_defense_recours_xaf: number | string;
    prime_personnes_xaf: number | string;
    prime_nette_xaf: number | string;
    accessoires_xaf: number | string;
    fichier_asac_xaf: number | string;
    taxes_xaf: number | string;
    carte_regionale_xaf: number | string;
    prime_ttc_xaf: number | string;
    a_confirmer: boolean;
    note: string;
  }>;
  formules_sante: Array<{
    id: string;
    bareme_code: string;
    code: string;
    libelle: string;
    zone_couverture: string;
    reseau_soins: string;
    plafond_couverture_xaf: number;
    plafond_alternatif_xaf: number | null;
    plafond_note: string;
    responsabilite_civile_note: string;
    capital_assure_xaf: number;
    capital_conjoint_xaf: number;
    capital_enfant_xaf: number;
    assistance_xaf: number | null;
  }>;
  tarifs_sante: Array<{
    formule_code: string;
    formule_libelle: string;
    beneficiaire: string;
    prime_maladie_xaf: number;
    frais_funeraires_xaf: number;
    accessoires_xaf: number;
    tva_xaf: number;
    carte_biometrique_xaf: number;
    responsabilite_civile_xaf: number | null;
    assistance_xaf: number | null;
    prime_ttc_imprimee_xaf: number;
    ambiguite: boolean;
    note: string;
  }>;
  prestations_sante: Array<{
    formule_code: string;
    formule_libelle: string;
    code: string;
    libelle: string;
    montant_xaf: number | null;
    unite: string;
    taux_pourcent: string | null;
    note: string;
  }>;
  regles_age_sante: Array<{
    age_min: number;
    age_max: number | null;
    majoration_pourcent: string | null;
    exclu: boolean;
    note: string;
  }>;
  offres: Array<{
    id: string;
    reference: string;
    demande_reference: string;
    produit: string;
    origine: "manuelle" | "automatique";
    formule_tarifaire_code: string | null;
    prime_xaf: number;
    recommandee: boolean;
    transmise: boolean;
    selectionnee: boolean;
    cree_le: string;
  }>;
  contrats: Array<{
    id: string;
    reference: string;
    numero_police: string | null;
    demande_reference: string;
    produit: string;
    prime_xaf: number;
    statut: string;
    date_effet: string;
    date_expiration: string;
    cree_le: string;
  }>;
  paiements: Array<{
    id: string;
    reference: string;
    demande_reference: string;
    montant_xaf: number;
    statut: string;
    operateur: string | null;
    cree_le: string;
  }>;
  sinistres: Array<{
    id: string;
    reference: string;
    contrat_reference: string;
    produit: string;
    type_sinistre: string;
    date_sinistre: string;
    statut: string;
    cree_le: string;
  }>;
};

export type PaiementBackoffice = {
  id: string;
  reference: string;
  reference_externe: string;
  reference_prestataire: string | null;
  environnement_prestataire: string | null;
  demande_reference: string;
  offre_id: string;
  source: string;
  mode_paiement: string;
  reference_transaction: string | null;
  date_paiement: string | null;
  confirme_le: string | null;
  enregistre_par_id: string | null;
  enregistre_par_nom: string | null;
  fraction_debut_mois?: number | null;
  fraction_duree_mois?: number | null;
  detail_fraction?: {
    date_debut?: string;
    date_fin?: string;
    [cle: string]: unknown;
  } | null;
  montant_xaf: number;
  numero_telephone: string;
  statut: "initialisation" | "en_attente" | "reussi" | "echoue" | "a_verifier";
  operateur: string | null;
  code_ussd: string | null;
  contrat_reference: string | null;
  cree_le: string;
  modifie_le: string;
};

export type PaiementManuelCreation = {
  demande_reference: string;
  offre_id: string;
  mode_paiement: "especes" | "virement" | "mtn_momo" | "orange_money";
  reference_transaction: string;
  date_paiement: string;
  fraction_debut_mois?: number;
  fraction_duree_mois?: number;
};

export type SuiviFractionnement = {
  offre_id: string;
  offre_reference: string;
  demande_reference: string | null;
  annee_debut: string;
  annee_fin: string;
  prime_annuelle_xaf: number;
  plafond_xaf: number;
  total_encaisse_xaf: number;
  solde_plafond_xaf: number;
  mois_regles: number;
  termine: boolean;
  surcout_fractionnement_xaf: number;
  fractions: Array<{
    duree_mois: number;
    mois_debut: number;
    debut: string;
    fin: string;
    montant_tarif_xaf: number;
    montant_xaf: number;
    ajustement_plafond_xaf: number;
  }>;
};

export type ContratAssuranceBackoffice = {
  id: string;
  reference: string;
  numero_police: string | null;
  demande_reference: string;
  offre_id: string;
  offre_reference: string;
  paiement_id: string | null;
  produit: string;
  libelle_produit: string;
  assureur: string;
  prime_xaf: number;
  duree_mois: number;
  franchise_xaf: number;
  statut: "en_preparation" | "actif" | "expire" | "suspendu" | "resilie";
  date_effet: string;
  date_expiration: string;
  garanties: string[];
  options: string[];
  exclusions: string[];
  documents_requis: string[];
  informations_police: {
    paiement_fractionne?: boolean;
    numero_inscription?: string | null;
    numero_avenant?: string | null;
    numero_attestation?: string | null;
    numero_carte_rose?: string | null;
    nature_operation?: string | null;
    agence?: string | null;
    contact_agence?: string | null;
    reseau_code?: string | null;
    reseau_libelle?: string | null;
    apporteur_code?: string | null;
    apporteur_libelle?: string | null;
    branche?: string | null;
    numero_client?: string | null;
    civilite_souscripteur?: string | null;
    profession_souscripteur?: string | null;
    numero_contribuable?: string | null;
    numero_cni?: string | null;
    numero_assure?: string | null;
    profession_assure?: string | null;
    adresse_assure?: string | null;
    zone_tarification?: string | null;
    categorie_socioprofessionnelle?: string | null;
    type_conducteur?: string | null;
    date_premiere_mise_circulation?: string | null;
    charge_utile_kg?: number | null;
    carrosserie?: string | null;
    cylindree_cm3?: number | null;
    poids_vide_kg?: number | null;
    poids_total_kg?: number | null;
    valeur_neuve_xaf?: number | null;
    valeur_venale_xaf?: number | null;
    valeur_accessoires_xaf?: number | null;
    remorque_description?: string | null;
    lieu_emission?: string | null;
    date_emission?: string | null;
    heure_emission?: string | null;
    reconduction?: string | null;
    details_garanties?: LigneGarantiePolice[];
    prime_nette_xaf?: number;
    accessoires_xaf?: number;
    fichier_asac_xaf?: number;
    taxes_xaf?: number;
    carte_cemac_xaf?: number;
    dta_xaf?: number;
    autres_frais_xaf?: number;
    territoire_couverture?: string | null;
    nombre_exemplaires?: number | null;
    observations?: string | null;
  };
  police_disponible: boolean;
  police_nom_fichier: string | null;
  police_televersee_le: string | null;
  cree_le: string;
  /** Avis d'échéance envoyé par e-mail au souscripteur, 45 jours avant l'échéance. */
  avis_echeance?: {statut: string; destinataire: string | null; date_echeance: string; accepte_le: string | null; cree_le: string} | null;
};

export type LigneGarantiePolice = {
  libelle: string;
  capital_montant: string | null;
  franchise: string | null;
  annuite_xaf: number | null;
  prime_periode_xaf: number | null;
  reduction_xaf: number;
  prime_xaf: number | null;
};

export type StatutSinistre =
  | "declare"
  | "en_analyse"
  | "documents_en_attente"
  | "documents_verifies"
  | "transmis_assureur"
  | "expertise"
  | "decision"
  | "indemnisation_en_cours"
  | "indemnise"
  | "cloture";

export type ResumeSinistre = {
  id: string;
  reference: string;
  contrat_reference: string;
  produit: string;
  libelle_produit: string;
  type_sinistre: string;
  date_sinistre: string;
  lieu: string;
  description: string;
  statut: StatutSinistre;
  client: ResumeDemandeClient["client"];
  responsable: IntervenantDemande | null;
  prise_en_charge_le: string | null;
  cree_le: string;
  modifie_le: string;
};

export type DetailSinistre = ResumeSinistre & {
  donnees: Record<string, unknown>;
  historique_statuts: Array<{ statut: StatutSinistre; cree_le: string }>;
  prochain_statut: StatutSinistre | null;
};

export type TableauDeBordBackoffice = {
  indicateurs: {
    clients_total: number;
    clients_actifs: number;
    nouveaux_clients_mois: number;
    demandes_total: number;
    demandes_en_cours: number;
    demandes_non_affectees: number;
    sinistres_ouverts: number;
    sinistres_non_affectes: number;
  };
  evolution_mensuelle: Array<{
    mois: string;
    clients: number;
    demandes: number;
    sinistres: number;
  }>;
  repartition_demandes: Array<{ libelle: string; valeur: number }>;
  demandes_nouvelles: number;
  sinistres_declares: number;
};

export type RapportActiviteBackoffice = {
  indicateurs: {
    clients_total: number;
    demandes_total: number;
    demandes_finalisees: number;
    sinistres_total: number;
    sinistres_ouverts: number;
    documents_total: number;
    documents_correction_requise: number;
  };
  evolution_mensuelle: Array<{
    mois: string;
    clients: number;
    demandes: number;
    sinistres: number;
  }>;
  repartition_demandes: Array<{ libelle: string; valeur: number }>;
  repartition_sinistres: Array<{ libelle: string; valeur: number }>;
  repartition_documents: Array<{ libelle: string; valeur: number }>;
};

export type LienConsultationDocument = {
  url: string;
  expire_dans_secondes: number;
};

export type DecisionDocument = "valider" | "demander_correction";
export type MotifCorrectionDocument =
  | "illisible"
  | "mauvais_document"
  | "incomplet"
  | "expire"
  | "informations_non_concordantes"
  | "autre";

export type ReponseAuthentification =
  | { statut: "connecte"; utilisateur: UtilisateurBackoffice; jeton_csrf: string }
  | { statut: "mot_de_passe_a_changer"; defi: string }
  | { statut: "mfa_requis"; defi: string }
  | {
      statut: "configuration_mfa_requise";
      defi: string;
      secret_totp: string;
      uri_configuration: string;
    };

const URL_API = (
  import.meta.env.VITE_API_BASE_URL
  || (import.meta.env.DEV ? "http://127.0.0.1:8000/api/v1" : "https://api.followupassurance.com/api/v1")
).replace(/\/+$/, "");
const CLE_CSRF = "followup_backoffice_csrf";
const CLE_UTILISATEUR_ATTENDU = "followup_backoffice_utilisateur_attendu";
const CLE_SIGNAL_SESSION_ATTENDU = "followup_backoffice_signal_session_attendu";
export const CLE_SYNCHRONISATION_SESSION_BACKOFFICE = "followup_backoffice_session_active";
export const EVENEMENT_SESSION_BACKOFFICE_MODIFIEE = "followup:session-backoffice-modifiee";

export class ErreurApi extends Error {
  constructor(
    message: string,
    public readonly statut: number,
    public readonly details: DetailValidationApi[] = [],
  ) {
    super(message);
  }
}

function obtenirJetonCsrf() {
  return localStorage.getItem(CLE_CSRF) ?? "";
}

function signalerSession(utilisateurId: string | null) {
  if (typeof window === "undefined") return;
  const signal = JSON.stringify({
    utilisateur_id: utilisateurId,
    date: Date.now(),
    nonce: crypto.randomUUID(),
  });
  sessionStorage.setItem(CLE_SIGNAL_SESSION_ATTENDU, signal);
  localStorage.setItem(CLE_SYNCHRONISATION_SESSION_BACKOFFICE, signal);
}

export function sessionBackofficeDoitEtreSynchronisee(signal: string | null) {
  return Boolean(signal) && signal !== sessionStorage.getItem(CLE_SIGNAL_SESSION_ATTENDU);
}

export function enregistrerSession(
  reponse: Extract<ReponseAuthentification, { statut: "connecte" }>,
  diffuser = true,
) {
  localStorage.setItem(CLE_CSRF, reponse.jeton_csrf);
  sessionStorage.setItem(CLE_UTILISATEUR_ATTENDU, reponse.utilisateur.id);
  if (diffuser) signalerSession(reponse.utilisateur.id);
  else {
    const signal = localStorage.getItem(CLE_SYNCHRONISATION_SESSION_BACKOFFICE);
    if (signal) sessionStorage.setItem(CLE_SIGNAL_SESSION_ATTENDU, signal);
  }
}

export function oublierSession(diffuser = true) {
  localStorage.removeItem(CLE_CSRF);
  sessionStorage.removeItem(CLE_UTILISATEUR_ATTENDU);
  sessionStorage.removeItem(CLE_SIGNAL_SESSION_ATTENDU);
  if (diffuser) signalerSession(null);
}

async function renouvelerProtectionSession(): Promise<"identique" | "changee" | "impossible"> {
  const utilisateurAttendu = sessionStorage.getItem(CLE_UTILISATEUR_ATTENDU);
  const reponse = await fetch(`${URL_API}/backoffice/authentification/moi`, {
    credentials: "include",
  });
  if (!reponse.ok) return "impossible";
  const session = await reponse.json() as Extract<ReponseAuthentification, { statut: "connecte" }>;
  enregistrerSession(session, false);
  if (utilisateurAttendu && utilisateurAttendu !== session.utilisateur.id) {
    window.dispatchEvent(new Event(EVENEMENT_SESSION_BACKOFFICE_MODIFIEE));
    return "changee";
  }
  return "identique";
}

async function appeler<T>(
  chemin: string,
  options: RequestInit = {},
  autoriserNouvelEssai = true,
): Promise<T> {
  const entetes = new Headers(options.headers);
  const estFormulaire = typeof FormData !== "undefined" && options.body instanceof FormData;
  if (options.body && !estFormulaire) entetes.set("Content-Type", "application/json");
  const csrf = obtenirJetonCsrf();
  if (csrf) entetes.set("X-CSRF-Token", csrf);
  const reponse = await fetch(`${URL_API}${chemin}`, {
    ...options,
    headers: entetes,
    credentials: "include",
  });
  if (!reponse.ok) {
    if (reponse.status === 403 && autoriserNouvelEssai && options.method && options.method !== "GET") {
      const synchronisation = await renouvelerProtectionSession();
      if (synchronisation === "identique") return appeler<T>(chemin, options, false);
      if (synchronisation === "changee") {
        throw new ErreurApi(
          "La session active a changé dans un autre onglet. L’application va actualiser l’utilisateur connecté.",
          409,
        );
      }
    }
    let message = "Une erreur est survenue. Veuillez réessayer.";
    let details: DetailValidationApi[] = [];
    try {
      const corps = await reponse.json();
      const messageServeur = corps?.erreur?.message ?? corps?.detail;
      if (typeof messageServeur === "string") message = messageServeur;
      details = lireDetailsValidationApi(corps?.erreur?.details ?? corps?.detail);
    } catch {
      // La réponse ne contient pas de JSON exploitable.
    }
    throw new ErreurApi(message, reponse.status, details);
  }
  if (reponse.status === 204) return undefined as T;
  return reponse.json() as Promise<T>;
}

async function appelerFichier(chemin: string): Promise<Blob> {
  const reponse = await fetch(`${URL_API}${chemin}`, { credentials: "include" });
  if (!reponse.ok) {
    let message = "Le document n’a pas pu être généré.";
    try {
      const corps = await reponse.json();
      message = corps?.erreur?.message ?? corps?.detail ?? message;
    } catch {
      // La réponse ne contient pas de JSON exploitable.
    }
    throw new ErreurApi(message, reponse.status);
  }
  return reponse.blob();
}

export const apiBackoffice = {
  obtenirTableauDeBord() {
    return appeler<TableauDeBordBackoffice>("/backoffice/tableau-de-bord");
  },

  obtenirRapportActivite() {
    return appeler<RapportActiviteBackoffice>("/backoffice/rapports");
  },

  listerPartenaires() {
    return appeler<CompagniePartenaireResume[]>("/backoffice/partenaires");
  },

  obtenirPartenaire(compagnieId: string) {
    return appeler<DetailCompagniePartenaire>(
      `/backoffice/partenaires/${encodeURIComponent(compagnieId)}`,
    );
  },

  modifierLogoPartenaire(compagnieId: string, fichier: File) {
    const formulaire = new FormData();
    formulaire.append("fichier", fichier);
    return appeler<DetailCompagniePartenaire>(
      `/backoffice/partenaires/${encodeURIComponent(compagnieId)}/logo`,
      { method: "PUT", body: formulaire },
    );
  },

  connecter(adresse_email: string, mot_de_passe: string) {
    return appeler<ReponseAuthentification>("/backoffice/authentification/connexions", {
      method: "POST",
      body: JSON.stringify({ adresse_email, mot_de_passe }),
    });
  },

  changerMotDePasse(defi: string, nouveau_mot_de_passe: string) {
    return appeler<ReponseAuthentification>(
      "/backoffice/authentification/mots-de-passe/changements-initiaux",
      {
        method: "POST",
        body: JSON.stringify({
          defi,
          nouveau_mot_de_passe,
          confirmation_mot_de_passe: nouveau_mot_de_passe,
        }),
      },
    );
  },

  verifierMfa(defi: string, code: string, activation: boolean) {
    const action = activation ? "activations" : "verifications";
    return appeler<Extract<ReponseAuthentification, { statut: "connecte" }>>(
      `/backoffice/authentification/mfa/${action}`,
      { method: "POST", body: JSON.stringify({ defi, code }) },
    );
  },

  obtenirSession() {
    return appeler<Extract<ReponseAuthentification, { statut: "connecte" }>>(
      "/backoffice/authentification/moi",
    );
  },

  deconnecter() {
    return appeler<void>("/backoffice/authentification/deconnexion", { method: "POST" });
  },

  listerUtilisateurs() {
    return appeler<UtilisateurBackoffice[]>("/backoffice/utilisateurs");
  },

  listerClients(parametres?: { recherche?: string }) {
    const recherche = new URLSearchParams();
    if (parametres?.recherche) recherche.set("recherche", parametres.recherche);
    const suffixe = recherche.size ? `?${recherche.toString()}` : "";
    return appeler<ClientBackoffice[]>(`/backoffice/clients${suffixe}`);
  },

  creerClient(entree: {
    nom_complet: string;
    adresse_email: string;
    numero_telephone: string;
    adresse: string;
    ville: string;
    mot_de_passe_initial: string;
  }) {
    return appeler<ClientBackoffice>("/backoffice/clients", {
      method: "POST",
      body: JSON.stringify(entree),
    });
  },

  creerUtilisateur(entree: {
    nom_complet: string;
    adresse_email: string;
    numero_telephone: string;
    role: RoleBackoffice;
    mot_de_passe_temporaire: string;
  }) {
    return appeler<UtilisateurBackoffice>("/backoffice/utilisateurs", {
      method: "POST",
      body: JSON.stringify(entree),
    });
  },

  modifierUtilisateur(
    id: string,
    entree: {
      nom_complet: string;
      numero_telephone: string;
      role: RoleBackoffice;
      statut: StatutBackoffice;
    },
  ) {
    return appeler<UtilisateurBackoffice>(`/backoffice/utilisateurs/${id}`, {
      method: "PATCH",
      body: JSON.stringify(entree),
    });
  },

  reinitialiserMotDePasse(id: string, mot_de_passe_temporaire: string) {
    return appeler<UtilisateurBackoffice>(
      `/backoffice/utilisateurs/${id}/mot-de-passe-temporaire`,
      { method: "POST", body: JSON.stringify({ mot_de_passe_temporaire }) },
    );
  },

  listerDemandes(parametres?: { statut?: StatutDemande; recherche?: string; origine?: "portail" | "agence" }) {
    const recherche = new URLSearchParams();
    if (parametres?.origine) recherche.set("origine", parametres.origine);
    if (parametres?.statut) recherche.set("statut_demande", parametres.statut);
    if (parametres?.recherche) recherche.set("recherche", parametres.recherche);
    const suffixe = recherche.size ? `?${recherche.toString()}` : "";
    return appeler<ResumeDemandeClient[]>(`/backoffice/demandes-clients${suffixe}`);
  },

  obtenirDemande(reference: string) {
    return appeler<DetailDemandeClient>(
      `/backoffice/demandes-clients/${encodeURIComponent(reference)}`,
    );
  },

  listerMessagesDemande(reference: string) {
    return appeler<MessageConversationBackoffice[]>(
      `/backoffice/messagerie/${encodeURIComponent(reference)}`,
    );
  },

  envoyerMessageDemande(reference: string, contenu: string) {
    return appeler<MessageConversationBackoffice>(
      `/backoffice/messagerie/${encodeURIComponent(reference)}`,
      { method: "POST", body: JSON.stringify({ contenu }) },
    );
  },

  creerFluxMessages() {
    return new EventSource(`${URL_API}/backoffice/messagerie/flux`, {
      withCredentials: true,
    });
  },

  listerOffresDemande(reference: string) {
    return appeler<OffreAssuranceBackoffice[]>(
      `/backoffice/demandes-clients/${encodeURIComponent(reference)}/offres`,
    );
  },

  creerOffreDemande(reference: string, entree: {
    compagnie_id: string;
    prime_xaf: number;
    duree_mois: number;
    date_effet: string;
    franchise_xaf: number;
    garanties: string[];
    options: string[];
    exclusions: string[];
    documents_requis: string[];
    recommandee: boolean;
    conseil: string;
    tarification?: TarificationOffre;
  }) {
    return appeler<OffreAssuranceBackoffice>(
      `/backoffice/demandes-clients/${encodeURIComponent(reference)}/offres`,
      { method: "POST", body: JSON.stringify(entree) },
    );
  },

  listerCatalogueOffresAssistees(reference: string) {
    return appeler<CatalogueOffreAssistee[]>(
      `/backoffice/demandes-clients/${encodeURIComponent(reference)}/offres-assistees/catalogue`,
    );
  },

  creerOffreAssistee(reference: string, entree: OffreAssisteeCreation) {
    return appeler<OffreAssuranceBackoffice>(
      `/backoffice/demandes-clients/${encodeURIComponent(reference)}/offres-assistees`,
      { method: "POST", body: JSON.stringify(entree) },
    );
  },

  transmettreOffresDemande(reference: string, offreIds: string[]) {
    return appeler<OffreAssuranceBackoffice[]>(
      `/backoffice/demandes-clients/${encodeURIComponent(reference)}/offres/transmission`,
      { method: "POST", body: JSON.stringify({ offre_ids: offreIds }) },
    );
  },

  genererOffresDemande(reference: string) {
    return appeler<OffreAssuranceBackoffice[]>(
      `/backoffice/demandes-clients/${encodeURIComponent(reference)}/offres/generation`,
      { method: "POST" },
    );
  },

  finaliserTarificationOffre(reference: string, offreId: string, entree: TarificationOffre) {
    return appeler<OffreAssuranceBackoffice>(
      `/backoffice/demandes-clients/${encodeURIComponent(reference)}/offres/${encodeURIComponent(offreId)}/tarification`,
      { method: "PUT", body: JSON.stringify(entree) },
    );
  },

  listerPaiementsReels() {
    return appeler<PaiementBackoffice[]>("/backoffice/souscriptions/paiements");
  },

  obtenirEcheancierPaiements(reference: string) {
    return appeler<SuiviFractionnement | null>(
      `/backoffice/souscriptions/paiements/echeancier?demande_reference=${encodeURIComponent(reference)}`,
    );
  },

  enregistrerPaiementManuel(entree: PaiementManuelCreation) {
    return appeler<PaiementBackoffice>(
      "/backoffice/souscriptions/paiements/manuels",
      { method: "POST", body: JSON.stringify(entree) },
    );
  },

  rapprocherPaiement(paiementId: string, referencePrestataire: string) {
    return appeler<PaiementBackoffice>(
      `/backoffice/souscriptions/paiements/${encodeURIComponent(paiementId)}/rapprochement`,
      { method: "POST", body: JSON.stringify({ reference_prestataire: referencePrestataire }) },
    );
  },

  listerContratsReels() {
    return appeler<ContratAssuranceBackoffice[]>("/backoffice/souscriptions/contrats");
  },

  preparerContrat(referenceDemande: string) {
    return appeler<ContratAssuranceBackoffice>(
      "/backoffice/souscriptions/contrats/preparation",
      { method: "POST", body: JSON.stringify({ demande_reference: referenceDemande }) },
    );
  },

  activerContrat(contratId: string, numeroPolice: string) {
    return appeler<ContratAssuranceBackoffice>(
      `/backoffice/souscriptions/contrats/${encodeURIComponent(contratId)}/activation`,
      { method: "POST", body: JSON.stringify({ numero_police: numeroPolice }) },
    );
  },

  mettreAJourPreparationContrat(
    contratId: string,
    entree: {
      numero_police: string | null;
      numero_inscription: string | null;
      numero_avenant: string | null;
      numero_attestation: string | null;
      numero_carte_rose: string | null;
      nature_operation: string | null;
      agence: string | null;
      contact_agence: string | null;
      reseau_code: string | null;
      reseau_libelle: string | null;
      apporteur_code: string | null;
      apporteur_libelle: string | null;
      branche: string | null;
      numero_client: string | null;
      civilite_souscripteur: string | null;
      profession_souscripteur: string | null;
      numero_contribuable: string | null;
      numero_cni: string | null;
      numero_assure: string | null;
      profession_assure: string | null;
      adresse_assure: string | null;
      zone_tarification: string | null;
      categorie_socioprofessionnelle: string | null;
      type_conducteur: string | null;
      date_premiere_mise_circulation: string | null;
      charge_utile_kg: number | null;
      carrosserie?: string | null;
      cylindree_cm3?: number | null;
      poids_vide_kg?: number | null;
      poids_total_kg?: number | null;
      valeur_neuve_xaf: number | null;
      valeur_venale_xaf: number | null;
      valeur_accessoires_xaf: number | null;
      remorque_description: string | null;
      lieu_emission: string | null;
      date_emission: string | null;
      date_effet: string;
      date_expiration: string;
      reconduction: string | null;
      details_garanties: LigneGarantiePolice[];
      prime_nette_xaf: number;
      accessoires_xaf: number;
      fichier_asac_xaf: number;
      taxes_xaf: number;
      carte_cemac_xaf: number;
      dta_xaf: number;
      autres_frais_xaf: number;
      territoire_couverture: string | null;
      nombre_exemplaires: number;
      observations: string | null;
    },
  ) {
    return appeler<ContratAssuranceBackoffice>(
      `/backoffice/souscriptions/contrats/${encodeURIComponent(contratId)}/preparation`,
      { method: "PUT", body: JSON.stringify(entree) },
    );
  },

  telechargerProjetContrat(contratId: string) {
    return appelerFichier(
      `/backoffice/souscriptions/contrats/${encodeURIComponent(contratId)}/projet`,
    );
  },

  /** Avenant de changement d'immatriculation (même véhicule, nouvelle plaque, carte grise jointe). */
  creerAvenantImmatriculation(contratId: string, formulaire: FormData) {
    return appeler<{ id: string; numero: string }>(
      `/backoffice/agence/contrats/${encodeURIComponent(contratId)}/avenants/immatriculation`,
      { method: "POST", body: formulaire },
    );
  },

  telechargerAvenant(contratId: string, avenantId: string) {
    return appelerFichier(
      `/backoffice/agence/contrats/${encodeURIComponent(contratId)}/avenants/${encodeURIComponent(avenantId)}/document`,
    );
  },

  /** Scan ou photo de l'avenant signé par le souscripteur et la compagnie : l'avenant passe à « signé ». */
  deposerAvenantSigne(contratId: string, avenantId: string, fichier: File) {
    const formulaire = new FormData();
    formulaire.append("fichier", fichier);
    return appeler<{ numero: string; statut: string }>(
      `/backoffice/agence/contrats/${encodeURIComponent(contratId)}/avenants/${encodeURIComponent(avenantId)}/signe`,
      { method: "PUT", body: formulaire },
    );
  },

  obtenirLienAvenantSigne(contratId: string, avenantId: string) {
    return appeler<LienConsultationDocument>(
      `/backoffice/agence/contrats/${encodeURIComponent(contratId)}/avenants/${encodeURIComponent(avenantId)}/signe`,
    );
  },

  obtenirLienJustificatifAvenant(contratId: string, avenantId: string) {
    return appeler<LienConsultationDocument>(
      `/backoffice/agence/contrats/${encodeURIComponent(contratId)}/avenants/${encodeURIComponent(avenantId)}/justificatif`,
    );
  },

  televerserPoliceContrat(contratId: string, fichier: File) {
    const formulaire = new FormData();
    formulaire.append("fichier", fichier);
    return appeler<ContratAssuranceBackoffice>(
      `/backoffice/souscriptions/contrats/${encodeURIComponent(contratId)}/police`,
      { method: "PUT", body: formulaire },
    );
  },

  obtenirLienPoliceContrat(contratId: string, telechargement = false) {
    return appeler<LienConsultationDocument>(
      `/backoffice/souscriptions/contrats/${encodeURIComponent(contratId)}/police/consultation${telechargement ? "?telechargement=true" : ""}`,
    );
  },

  /** Souscription en agence : produit, conserve et active la police dès le paiement enregistré. */
  emettrePoliceAgence(referenceDemande: string) {
    return appeler<ContratAssuranceBackoffice>(
      "/backoffice/souscriptions/contrats/agence/emission",
      { method: "POST", body: JSON.stringify({ demande_reference: referenceDemande }) },
    );
  },

  obtenirLienConsultationDocument(documentId: string) {
    return appeler<LienConsultationDocument>(
      `/backoffice/documents/${encodeURIComponent(documentId)}/consultation`,
    );
  },

  deciderDocument(
    documentId: string,
    entree: {
      demande_reference: string;
      decision: DecisionDocument;
      motif?: MotifCorrectionDocument;
      commentaire?: string;
    },
  ) {
    return appeler<Record<string, unknown>>(
      `/backoffice/documents/${encodeURIComponent(documentId)}/decision`,
      { method: "POST", body: JSON.stringify(entree) },
    );
  },

  prendreEnChargeDemande(reference: string) {
    return appeler<DetailDemandeClient>(
      `/backoffice/demandes-clients/${encodeURIComponent(reference)}/prise-en-charge`,
      { method: "POST" },
    );
  },

  libererDemande(reference: string) {
    return appeler<DetailDemandeClient>(
      `/backoffice/demandes-clients/${encodeURIComponent(reference)}/liberation`,
      { method: "POST" },
    );
  },

  listerIntervenantsDemandes() {
    return appeler<IntervenantDemande[]>("/backoffice/demandes-clients/intervenants");
  },

  reaffecterDemande(reference: string, responsable_id: string, motif: string) {
    return appeler<DetailDemandeClient>(
      `/backoffice/demandes-clients/${encodeURIComponent(reference)}/reaffectation`,
      { method: "POST", body: JSON.stringify({ responsable_id, motif }) },
    );
  },

  creerFluxDemandes() {
    return new EventSource(`${URL_API}/backoffice/demandes-clients/flux`, {
      withCredentials: true,
    });
  },

  listerSinistres(parametres?: { statut?: StatutSinistre; recherche?: string }) {
    const recherche = new URLSearchParams();
    if (parametres?.statut) recherche.set("statut_sinistre", parametres.statut);
    if (parametres?.recherche) recherche.set("recherche", parametres.recherche);
    const suffixe = recherche.size ? `?${recherche.toString()}` : "";
    return appeler<ResumeSinistre[]>(`/backoffice/sinistres${suffixe}`);
  },

  obtenirSinistre(reference: string) {
    return appeler<DetailSinistre>(`/backoffice/sinistres/${encodeURIComponent(reference)}`);
  },

  prendreEnChargeSinistre(reference: string) {
    return appeler<DetailSinistre>(
      `/backoffice/sinistres/${encodeURIComponent(reference)}/prise-en-charge`,
      { method: "POST" },
    );
  },

  libererSinistre(reference: string) {
    return appeler<DetailSinistre>(
      `/backoffice/sinistres/${encodeURIComponent(reference)}/liberation`,
      { method: "POST" },
    );
  },

  reaffecterSinistre(reference: string, responsable_id: string, motif: string) {
    return appeler<DetailSinistre>(
      `/backoffice/sinistres/${encodeURIComponent(reference)}/reaffectation`,
      { method: "POST", body: JSON.stringify({ responsable_id, motif }) },
    );
  },

  avancerSinistre(reference: string) {
    return appeler<DetailSinistre>(
      `/backoffice/sinistres/${encodeURIComponent(reference)}/avancement`,
      { method: "POST" },
    );
  },

  creerFluxSinistres() {
    return new EventSource(`${URL_API}/backoffice/sinistres/flux`, {
      withCredentials: true,
    });
  },
};

export function appelerSaisie<T>(chemin:string,methode="GET",donnees?:unknown):Promise<T>{return appeler<T>(`/backoffice/saisie${chemin}`,{method:methode,...(donnees===undefined?{}:{body:JSON.stringify(donnees)})});}
export function appelerAgence<T>(chemin:string,methode="GET",donnees?:unknown):Promise<T>{return appeler<T>(`/backoffice/agence${chemin}`,{method:methode,...(donnees===undefined?{}:{body:JSON.stringify(donnees)})});}

export function televerserDocumentSaisie(reference:string,rubrique:string,fichier:File){const body=new FormData();body.set("fichier",fichier);return appeler(`/backoffice/saisie/demandes/${encodeURIComponent(reference)}/documents/${encodeURIComponent(rubrique)}`,{method:"PUT",body});}


export type DossierReutilisableAgence = {
  reference: string; libelle_produit: string; vehicule: string; assure: string;
  contrat_reference: string | null; numero_police: string | null;
  date_expiration: string | null; cree_le: string;
};
export type ContexteClientAgence = {
  client: Pick<ClientBackoffice,"id"|"nom_complet"|"adresse_email"|"numero_telephone"|"adresse"|"ville"|"statut">;
  dossiers: DossierReutilisableAgence[];
};
export type RepriseDossierAgence = {
  demande: unknown; produit: string; reference: string;
  contrat_renouvelable_id: string | null; date_effet_suggeree: string | null;
  apporteur: {apporteur_id?:string;affaire_directe?:boolean};
};
