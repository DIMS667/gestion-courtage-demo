// Un même véhicule ne peut pas être assuré deux fois sur la même période.
// On prévient le gestionnaire dès l'écran Couverture ; le serveur refuse de toute façon le chevauchement.
import {useEffect, useState} from "react";
import {appelerAgence} from "../services/api-backoffice";
import {estMotorise, type EtatSaisieAgence} from "./etat";

export type CouvertureExistante = {
  deja_assure: boolean;
  message?: string;
  contrat_reference?: string;
  date_expiration?: string;
  premiere_date_possible?: string;
};

/** Paramètres de la recherche, ou null tant que le véhicule ou la période ne sont pas connus. */
export function parametresRecherche(etat: EtatSaisieAgence, referenceDossier?: string): string | null {
  // Affaire nouvelle : le contrôle « véhicule déjà chez nous » (vehicule-deja-assure.ts) est plus strict.
  if (!etat.renouvellement || !estMotorise(etat) || !etat.dateEffet || !etat.duree) return null;
  const immatriculation = etat.vehicule.immatriculation.trim();
  const chassis = etat.vehicule.numero_chassis.trim();
  if (!immatriculation && !chassis) return null;
  const parametres = new URLSearchParams({date_effet: etat.dateEffet, duree_mois: etat.duree, immatriculation, numero_chassis: chassis});
  if (referenceDossier) parametres.set("demande_reference", referenceDossier);
  return parametres.toString();
}

export function useCouvertureExistante(etat: EtatSaisieAgence, referenceDossier?: string): CouvertureExistante | null {
  const cle = parametresRecherche(etat, referenceDossier);
  const [resultat, setResultat] = useState<{cle: string; valeur: CouvertureExistante} | null>(null);
  useEffect(() => {
    if (!cle) return;
    let annule = false;
    const minuteur = window.setTimeout(() => {
      appelerAgence<CouvertureExistante>(`/vehicules/couverture-en-cours?${cle}`)
        .then(valeur => { if (!annule) setResultat({cle, valeur}); })
        .catch(() => { /* sans réponse, le serveur fera le contrôle à l'enregistrement */ });
    }, 400);
    return () => { annule = true; window.clearTimeout(minuteur); };
  }, [cle]);
  return cle && resultat?.cle === cle ? resultat.valeur : null;
}
