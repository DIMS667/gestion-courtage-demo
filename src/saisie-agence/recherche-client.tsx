// Nouvelle souscription : retrouver un client déjà enregistré pour reprendre ses seules informations personnelles.
import {useEffect, useState} from "react";
import {Search, UserCheck, X} from "lucide-react";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {appelerAgence} from "../services/api-backoffice";
import type {ClientAgence} from "../services/agence";

export function RechercheClient({clientExistant, manquants, onChoisir, onRetirer}: {
  clientExistant: {id: string; nom: string} | null;
  /** Informations obligatoires absentes de sa fiche. */
  manquants: string[];
  onChoisir: (client: ClientAgence) => void;
  onRetirer: () => void;
}) {
  const [texte, setTexte] = useState("");
  const [resultats, setResultats] = useState<{texte: string; clients: ClientAgence[]} | null>(null);
  const [erreur, setErreur] = useState("");
  const recherche = texte.trim();

  useEffect(() => {
    if (recherche.length < 2) return;
    let annule = false;
    const minuteur = window.setTimeout(() => {
      appelerAgence<ClientAgence[]>(`/clients?${new URLSearchParams({recherche})}`)
        .then(clients => { if (!annule) { setErreur(""); setResultats({texte: recherche, clients: clients.slice(0, 8)}); } })
        .catch(() => { if (!annule) setErreur("La recherche a échoué. Réessayez."); });
    }, 300);
    return () => { annule = true; window.clearTimeout(minuteur); };
  }, [recherche]);

  if (clientExistant) {
    return <div className="saisie-client-existant" role="status">
      <UserCheck size={18} aria-hidden="true"/>
      <p>Client existant : <strong>{clientExistant.nom}</strong>. Ses informations personnelles sont reprises ci-dessous ; le véhicule et la couverture sont à saisir.
        {manquants.length > 0 && <span className="saisie-client-manquants"> Sa fiche est incomplète : renseignez {manquants.join(", ")} pour continuer.</span>}</p>
      <Button type="button" size="sm" variant="ghost" onClick={onRetirer}><X aria-hidden="true"/>Autre client</Button>
    </div>;
  }

  const liste = recherche.length >= 2 && resultats?.texte === recherche ? resultats.clients : null;
  return <div className="saisie-recherche-client">
    <label className="agency-field" htmlFor="saisie-recherche-client">
      <span>Client déjà enregistré ?</span>
      <div className="saisie-recherche-champ">
        <Search size={16} aria-hidden="true"/>
        <Input id="saisie-recherche-client" type="search" autoComplete="off" value={texte}
          placeholder="Nom, téléphone, NUI, CNI ou e-mail" onChange={e => setTexte(e.target.value)}/>
      </div>
      <small>Sinon, saisissez directement le nouveau souscripteur.</small>
    </label>
    {erreur && <p className="agency-detail-note" role="alert">{erreur}</p>}
    {liste && (liste.length === 0
      ? <p className="agency-detail-note">Aucun client trouvé.</p>
      : <ul className="saisie-recherche-resultats" aria-label="Clients trouvés">
        {liste.map(client => <li key={client.id}>
          <button type="button" onClick={() => { onChoisir(client); setTexte(""); }}>
            <strong>{client.nom_complet}</strong>
            <span>{[client.numero_telephone, client.nui && `NUI ${client.nui}`, client.adresse_email].filter(Boolean).join(" · ")}</span>
          </button>
        </li>)}
      </ul>)}
  </div>;
}
