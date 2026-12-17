// Mise à jour de la fiche du souscripteur (nouveau téléphone, nouvel e-mail, nouvelle adresse…).
// La fiche est indépendante des polices : les contrats déjà émis ne changent pas.
import { useState, type FormEvent } from "react";
import { LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { appelerAgence, personneDepuisFiche, type ClientAgence, type PersonneAgence } from "../services/agence";
import { CHAMPS_CNI, ChampsPersonne } from "../saisie-agence/champs";
import "../souscription-agence.css";

const CHAMPS_IDENTITE = ["civilite", "nom", "prenom", "date_naissance", "lieu_naissance", "telephone", "adresse_email", "nui", "profession", "adresse", "ville"] as const;
const DATES = new Set(["date_naissance", "cni_delivree_le", "cni_valide_jusqu_au"]);

/** Seuls les champs du formulaire sont envoyés : le permis éventuel de la fiche reste intact. */
export function corpsModification(personne: PersonneAgence): Record<string, string | null> {
  const corps: Record<string, string | null> = {};
  for (const cle of [...CHAMPS_IDENTITE, ...CHAMPS_CNI]) {
    const valeur = personne[cle].trim();
    corps[cle] = DATES.has(cle) || cle === "adresse_email" ? valeur || null : valeur;
  }
  return corps;
}

export function ModifierSouscripteur({ client, onFermer, onEnregistre }: {
  client: ClientAgence;
  onFermer: () => void;
  onEnregistre: (client: ClientAgence) => void;
}) {
  const [personne, setPersonne] = useState(() => personneDepuisFiche(client));
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");

  const enregistrer = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (envoi || !event.currentTarget.reportValidity()) return;
    setEnvoi(true);
    setErreur("");
    try {
      const fiche = await appelerAgence<ClientAgence>(`/clients/${encodeURIComponent(client.id)}`, "PUT", corpsModification(personne));
      toast.success("Informations du souscripteur mises à jour.");
      onEnregistre(fiche);
    } catch (cause) {
      setErreur(cause instanceof Error ? cause.message : "Enregistrement impossible.");
    } finally {
      setEnvoi(false);
    }
  };

  return <Dialog open onOpenChange={ouvert => { if (!ouvert && !envoi) onFermer(); }}>
    <DialogContent className="souscripteur-modifier">
      <DialogHeader>
        <DialogTitle>Modifier les informations du souscripteur</DialogTitle>
        <DialogDescription>Les polices déjà émises ne changent pas. Les prochains contacts (avis d’échéance, reçus) utiliseront ces informations.</DialogDescription>
      </DialogHeader>
      <form id="form-modifier-souscripteur" className="souscripteur-modifier-corps" onSubmit={event => void enregistrer(event)} noValidate={false}>
        <ChampsPersonne prefixe="modifier-souscripteur" personne={personne} onChange={setPersonne} champs={[...CHAMPS_IDENTITE]}
          obligatoires={["nom", "prenom", "date_naissance", "telephone", "adresse_email", "nui"]} />
        <h3>Carte nationale d’identité</h3>
        <ChampsPersonne prefixe="modifier-souscripteur" personne={personne} onChange={setPersonne} champs={CHAMPS_CNI} obligatoires={["numero_cni"]} />
        {erreur && <p role="alert" className="souscripteur-modifier-erreur">{erreur}</p>}
      </form>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onFermer} disabled={envoi}>Annuler</Button>
        <Button type="submit" form="form-modifier-souscripteur" disabled={envoi}>{envoi && <LoaderCircle className="animate-spin" />}Enregistrer</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}
