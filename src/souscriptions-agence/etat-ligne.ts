// Statut affiché dans le tableau des souscriptions en agence : où en est le dossier,
// puis, une fois la police émise, où en est le contrat par rapport à ses dates.
import type {ContratAssuranceBackoffice, ResumeDemandeClient} from "../services/api-backoffice";

export type CouleurStatut = "vert" | "bleu" | "orange" | "gris";
export type EtatLigne = {libelle: string; couleur: CouleurStatut; detail?: string};

/**
 * Nombre de jours avant l'échéance à partir duquel on signale le contrat à renouveler :
 * le Code CIMA (article 14) impose l'avis d'échéance au moins 45 jours à l'avance.
 */
export const ALERTE_ECHEANCE_JOURS = 45;

const etapesSouscription: Record<ResumeDemandeClient["statut"], string> = {
  nouvelle: "Souscription en cours",
  en_analyse: "Souscription en cours",
  propositions_disponibles: "Offre à choisir",
  offre_selectionnee: "Règlement à saisir",
  documents_requis: "Pièces à compléter",
  paiement_en_attente: "Règlement en attente",
  contrat_en_preparation: "Police à établir",
  police_disponible: "Police émise",
  finalisee: "Souscription clôturée",
};

const jour = (iso: string) => Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)));
const ecartJours = (de: string, a: string) => Math.round((jour(a) - jour(de)) / 86_400_000);

/** Contrat émis : à venir, en cours, bientôt échu ou terminé, selon la date du jour au Cameroun. */
export function etatContrat(contrat: Pick<ContratAssuranceBackoffice, "statut" | "date_effet" | "date_expiration">, aujourdhui: string): EtatLigne {
  if (contrat.statut === "en_preparation") return {libelle: "Police à établir", couleur: "bleu"};
  if (contrat.statut === "suspendu") return {libelle: "Suspendu", couleur: "orange", detail: "Garantie en pause"};
  if (contrat.statut === "resilie") return {libelle: "Résilié", couleur: "gris", detail: "Suspendu plus de 12 mois"};
  if (contrat.statut === "expire" || aujourdhui > contrat.date_expiration) return {libelle: "Terminé", couleur: "gris"};
  if (aujourdhui < contrat.date_effet) {
    const jours = ecartJours(aujourdhui, contrat.date_effet);
    return {libelle: "À venir", couleur: "bleu", detail: jours === 1 ? "Commence demain" : `Commence dans ${jours} jours`};
  }
  const restants = ecartJours(aujourdhui, contrat.date_expiration);
  if (restants <= ALERTE_ECHEANCE_JOURS) {
    return {libelle: "Expire bientôt", couleur: "orange", detail: restants === 0 ? "Dernier jour aujourd’hui" : restants === 1 ? "Dernier jour demain" : `Encore ${restants} jours`};
  }
  return {libelle: "En cours", couleur: "vert"};
}

export function etatLigne({dossier, contrat}: {dossier?: ResumeDemandeClient; contrat?: ContratAssuranceBackoffice}, aujourdhui: string): EtatLigne {
  if (contrat) return etatContrat(contrat, aujourdhui);
  if (dossier) return {libelle: etapesSouscription[dossier.statut], couleur: dossier.statut === "finalisee" ? "gris" : "bleu"};
  return {libelle: "Fiche client", couleur: "gris"};
}

/** Numéro de police suivi de l'avenant de renouvellement (R1, R2…) quand il y en a un. */
export function referencePolice(contrat?: Pick<ContratAssuranceBackoffice, "numero_police" | "reference" | "informations_police">): string {
  if (!contrat) return "";
  const avenant = contrat.informations_police?.numero_avenant;
  const numero = contrat.numero_police || contrat.reference;
  return avenant ? `${numero} · ${avenant}` : numero;
}

export const dateCourte = (iso?: string | null) =>
  iso ? new Date(`${iso.slice(0, 10)}T12:00:00`).toLocaleDateString("fr-FR") : "";
