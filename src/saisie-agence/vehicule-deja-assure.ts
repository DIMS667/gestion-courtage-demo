// Affaire nouvelle : refusée tant que la police du véhicule est en cours, suspendue ou renouvelable.
// Une fois le délai de renouvellement passé, la nouvelle souscription est acceptée. Le serveur décide.
import {useEffect, useState} from "react";
import {appelerAgence} from "../services/api-backoffice";
import {estMotorise, type EtatSaisieAgence} from "./etat";

export type VehiculeDejaAssure = {
  deja_assure: boolean;
  meme_client?: boolean;
  message?: string;
  contrat_reference?: string;
};

/** Paramètres de la recherche, ou null s'il n'y a rien à contrôler (renouvellement, pas de véhicule). */
export function parametresVehicule(etat: EtatSaisieAgence, clientId?: string | null, referenceDossier?: string): string | null {
  if (etat.renouvellement || !estMotorise(etat)) return null;
  const immatriculation = etat.vehicule.immatriculation.trim();
  const chassis = etat.vehicule.numero_chassis.trim();
  if (immatriculation.length < 4 && chassis.length < 6) return null;
  const parametres = new URLSearchParams({immatriculation, numero_chassis: chassis});
  if (clientId) parametres.set("client_agence_id", clientId);
  if (referenceDossier) parametres.set("demande_reference", referenceDossier);
  return parametres.toString();
}

export function useVehiculeDejaAssure(etat: EtatSaisieAgence, clientId?: string | null, referenceDossier?: string): VehiculeDejaAssure | null {
  const cle = parametresVehicule(etat, clientId, referenceDossier);
  const [resultat, setResultat] = useState<{cle: string; valeur: VehiculeDejaAssure} | null>(null);
  useEffect(() => {
    if (!cle) return;
    let annule = false;
    const minuteur = window.setTimeout(() => {
      appelerAgence<VehiculeDejaAssure>(`/vehicules/deja-assure?${cle}`)
        .then(valeur => { if (!annule) setResultat({cle, valeur}); })
        .catch(() => { /* sans réponse, le serveur fera le contrôle à l'enregistrement */ });
    }, 400);
    return () => { annule = true; window.clearTimeout(minuteur); };
  }, [cle]);
  return cle && resultat?.cle === cle ? resultat.valeur : null;
}
