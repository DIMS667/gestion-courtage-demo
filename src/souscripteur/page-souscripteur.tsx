// Page d'un souscripteur : ses polices (avec l'historique des avenants), ses dossiers en cours, ses règlements.
import { useEffect, useState } from "react";
import { ArrowLeft, Car, FileText, Pencil, Plus, RefreshCw, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { appelerAgence, type ClientAgence, type RenouvellementAgence } from "../services/agence";
import { ModifierSouscripteur } from "./modifier-souscripteur";
import "./page-souscripteur.css";

type Vehicule = { marque: string; modele: string; immatriculation: string; numero_chassis: string; carrosserie: string } | null;
export type AvenantPolice = {
  contrat_id: string; reference: string; demande_reference: string | null; rang: number; avenant: string | null;
  nature: string; statut: string; date_effet: string; date_expiration: string; prime_xaf: number; duree_mois: number;
};
export type PoliceSouscripteur = {
  numero_police: string; assureur: string; produit: string; libelle_produit: string; vehicule: Vehicule; statut: string;
  date_effet: string; date_expiration: string; prime_xaf: number; jours_restants: number; renouvelable: boolean;
  renouvellement_en_cours: string | null;
  motif_non_renouvelable: string | null;
  contrat_courant: RenouvellementAgence & { demande_reference: string | null };
  avenants: AvenantPolice[];
};
type DossierEnCours = { reference: string; statut: string; libelle_produit: string; renouvellement: boolean; vehicule: Vehicule; cree_le: string; modifie_le: string };
type Reglement = { reference: string; demande_reference: string | null; montant_xaf: number; statut: string; mode_paiement: string; date_paiement: string | null; cree_le: string };
export type SyntheseSouscripteur = { client: ClientAgence; polices: PoliceSouscripteur[]; dossiers_en_cours: DossierEnCours[]; reglements: Reglement[] };

const STATUTS_CONTRAT: Record<string, string> = { en_preparation: "En préparation", actif: "En cours", expire: "Expirée" };
const STATUTS_DOSSIER: Record<string, string> = {
  nouvelle: "Brouillon", en_analyse: "En analyse", propositions_disponibles: "Offres proposées", offre_selectionnee: "Offre choisie",
  documents_requis: "Documents requis", paiement_en_attente: "Paiement en attente", contrat_en_preparation: "Police à établir",
};
const STATUTS_REGLEMENT: Record<string, string> = { reussi: "Payé", en_attente: "En attente", initialisation: "En attente", echoue: "Échoué", a_verifier: "À vérifier" };
const MODES: Record<string, string> = { especes: "Espèces", virement: "Virement", mtn_momo: "MTN MoMo", orange_money: "Orange Money", cheque: "Chèque" };

const montant = (valeur: number) => `${valeur.toLocaleString("fr-FR")} FCFA`;
const dateFr = (valeur: string | null | undefined) => (valeur ? new Date(`${valeur.slice(0, 10)}T12:00:00`).toLocaleDateString("fr-FR") : "—");
const vehiculeTexte = (v: Vehicule) => (v ? [[v.marque, v.modele].filter(Boolean).join(" "), v.immatriculation].filter(Boolean).join(" · ") : "");

function couleurPolice(police: PoliceSouscripteur): string {
  if (police.statut === "expire" || police.jours_restants < 0) return "rouge";
  if (police.statut === "actif" && police.jours_restants <= 45) return "orange";
  if (police.statut === "actif") return "vert";
  return "bleu";
}

function libellePolice(police: PoliceSouscripteur): string {
  if (police.statut === "actif" && police.jours_restants < 0) return "Échue";
  if (police.statut === "actif" && police.jours_restants <= 45) return `Échéance dans ${police.jours_restants} j`;
  return STATUTS_CONTRAT[police.statut] ?? police.statut;
}

export function PageSouscripteur({ clientId, version, onRetour, onFicheModifiee, onNouvelleSouscription, onRenouveler, onConsulter, onReprendre }: {
  clientId: string;
  version: number;
  onRetour: () => void;
  onFicheModifiee: () => void;
  onNouvelleSouscription: (client: ClientAgence) => void;
  onRenouveler: (client: ClientAgence, police: PoliceSouscripteur) => void;
  onConsulter: (reference: string) => void;
  onReprendre: (client: ClientAgence, reference: string) => void;
}) {
  const cle = `${clientId}:${version}`;
  const [essai, setEssai] = useState(0);
  const [etat, setEtat] = useState<{ cle: string; synthese?: SyntheseSouscripteur; erreur?: string } | null>(null);
  const [modification, setModification] = useState(false);
  useEffect(() => {
    let actif = true;
    appelerAgence<SyntheseSouscripteur>(`/clients/${encodeURIComponent(clientId)}/synthese`)
      .then(synthese => { if (actif) setEtat({ cle, synthese }); })
      .catch(cause => { if (actif) setEtat({ cle, erreur: cause instanceof Error ? cause.message : "Chargement du souscripteur impossible." }); });
    return () => { actif = false; };
  }, [cle, clientId, essai]);

  const charge = etat?.cle === cle ? etat : null;
  const synthese = charge?.synthese;
  const client = synthese?.client;

  return <section className="souscripteur-page" aria-busy={!charge}>
    <Button variant="ghost" size="sm" className="souscripteur-retour" onClick={onRetour}><ArrowLeft />Retour à la liste</Button>
    {charge?.erreur ? <div role="alert" className="souscripteur-erreur"><p>{charge.erreur}</p><Button variant="outline" size="sm" onClick={() => setEssai(n => n + 1)}>Réessayer</Button></div>
      : !client || !synthese ? <ChargementSouscripteur />
      : <>
        <header className="souscripteur-entete">
          <div className="souscripteur-identite">
            <span className="souscripteur-avatar" aria-hidden="true"><UserRound /></span>
            <div>
              <p className="eyebrow">Souscripteur</p>
              <h1>{client.nom_complet}</h1>
              <p className="souscripteur-resume">{synthese.polices.length} police{synthese.polices.length > 1 ? "s" : ""} · client depuis le {dateFr(client.cree_le)}</p>
            </div>
          </div>
          <div className="souscripteur-actions-entete">
            <Button variant="outline" onClick={() => setModification(true)}><Pencil />Modifier ses informations</Button>
            <Button onClick={() => onNouvelleSouscription(client)}><Plus />Nouvelle souscription</Button>
          </div>
          <dl className="souscripteur-infos">
            {([["Téléphone", client.numero_telephone], ["E-mail", client.adresse_email], ["NIU", client.nui], ["N° CNI", client.numero_cni], ["Adresse", [client.adresse, client.ville].filter(Boolean).join(", ")]] as const).map(([libelle, valeur]) =>
              <div key={libelle}><dt>{libelle}</dt><dd>{valeur || "—"}</dd></div>)}
          </dl>
        </header>

        <section className="souscripteur-section" aria-labelledby="titre-polices">
          <h2 id="titre-polices">Polices</h2>
          {synthese.polices.length === 0 ? <p className="souscripteur-vide">Aucune police émise pour ce souscripteur.</p>
            : synthese.polices.map(police => <CartePolice key={police.numero_police} police={police}
              onRenouveler={() => onRenouveler(client, police)} onConsulter={onConsulter} />)}
        </section>

        {synthese.dossiers_en_cours.length > 0 && <section className="souscripteur-section" aria-labelledby="titre-dossiers">
          <h2 id="titre-dossiers">Dossiers en cours</h2>
          <ul className="souscripteur-liste">
            {synthese.dossiers_en_cours.map(dossier => <li key={dossier.reference}>
              <div>
                <strong>{dossier.reference} · {dossier.renouvellement ? "Renouvellement" : "Affaire nouvelle"}</strong>
                <small>{[dossier.libelle_produit, vehiculeTexte(dossier.vehicule), `ouvert le ${dateFr(dossier.cree_le)}`].filter(Boolean).join(" · ")}</small>
              </div>
              <span className="souscripteur-badge" data-couleur="bleu">{STATUTS_DOSSIER[dossier.statut] ?? dossier.statut}</span>
              <Button variant="outline" size="sm" onClick={() => onReprendre(client, dossier.reference)}>Ouvrir</Button>
            </li>)}
          </ul>
        </section>}

        <section className="souscripteur-section" aria-labelledby="titre-reglements">
          <h2 id="titre-reglements">Règlements</h2>
          {synthese.reglements.length === 0 ? <p className="souscripteur-vide">Aucun règlement enregistré.</p>
            : <ul className="souscripteur-liste">
              {synthese.reglements.map(reglement => <li key={reglement.reference}>
                <div>
                  <strong>{montant(reglement.montant_xaf)}</strong>
                  <small>{[MODES[reglement.mode_paiement] ?? reglement.mode_paiement, dateFr(reglement.date_paiement ?? reglement.cree_le), reglement.demande_reference && `dossier ${reglement.demande_reference}`].filter(Boolean).join(" · ")}</small>
                </div>
                <span className="souscripteur-badge" data-couleur={reglement.statut === "reussi" ? "vert" : reglement.statut === "echoue" ? "rouge" : "orange"}>{STATUTS_REGLEMENT[reglement.statut] ?? reglement.statut}</span>
              </li>)}
            </ul>}
        </section>
        {modification && <ModifierSouscripteur client={client} onFermer={() => setModification(false)}
          onEnregistre={fiche => { setModification(false); setEtat({ cle, synthese: { ...synthese, client: fiche } }); onFicheModifiee(); }} />}
      </>}
  </section>;
}

function CartePolice({ police, onRenouveler, onConsulter }: { police: PoliceSouscripteur; onRenouveler: () => void; onConsulter: (reference: string) => void }) {
  const dossier = police.contrat_courant.demande_reference;
  // Bouton visible pour toute police auto émise ; grisé avec la raison quand on ne peut pas renouveler.
  const renouvellement = police.produit === "automobile" && (police.statut === "actif" || police.statut === "expire");
  const raison = police.renouvelable ? null
    : police.renouvellement_en_cours ? `Renouvellement déjà en cours : dossier ${police.renouvellement_en_cours}.`
    : police.motif_non_renouvelable ?? "Un renouvellement de cette police est déjà en préparation.";
  return <article className="souscripteur-police">
    <header>
      <span className="souscripteur-police-icone" aria-hidden="true">{police.produit === "automobile" ? <Car /> : <FileText />}</span>
      <div className="souscripteur-police-titre">
        <h3>Police {police.numero_police}</h3>
        <p>{[police.libelle_produit, vehiculeTexte(police.vehicule)].filter(Boolean).join(" · ")}</p>
      </div>
      <span className="souscripteur-badge" data-couleur={couleurPolice(police)}>{libellePolice(police)}</span>
    </header>
    <dl className="souscripteur-police-faits">
      <div><dt>Compagnie</dt><dd>{police.assureur}</dd></div>
      <div><dt>Période en cours</dt><dd>du {dateFr(police.date_effet)} au {dateFr(police.date_expiration)}</dd></div>
      <div><dt>Prime</dt><dd>{montant(police.prime_xaf)}</dd></div>
    </dl>
    <div className="souscripteur-avenants">
      <h4>Historique des avenants</h4>
      <ol>
        {police.avenants.map(avenant => <li key={avenant.contrat_id}>
          <span className="souscripteur-avenant-code">{avenant.avenant ?? "AN"}</span>
          <div>
            <strong>{avenant.nature}</strong>
            <small>du {dateFr(avenant.date_effet)} au {dateFr(avenant.date_expiration)} · {montant(avenant.prime_xaf)}{avenant.statut === "en_preparation" ? " · police à établir" : ""}</small>
          </div>
          {avenant.demande_reference && <Button variant="ghost" size="sm" onClick={() => onConsulter(avenant.demande_reference!)}>Voir</Button>}
        </li>)}
      </ol>
    </div>
    <footer>
      <div className="souscripteur-police-actions">
        {dossier && <Button variant="outline" size="sm" onClick={() => onConsulter(dossier)}>Consulter la police</Button>}
        {renouvellement && <div className="souscripteur-renouveler">
          <Button size="sm" onClick={onRenouveler} disabled={!police.renouvelable}
            aria-describedby={raison ? `raison-${police.numero_police}` : undefined}><RefreshCw />Renouveler</Button>
          {raison && <small id={`raison-${police.numero_police}`}>{raison}</small>}
        </div>}
      </div>
    </footer>
  </article>;
}

function ChargementSouscripteur() {
  return <div className="souscripteur-chargement" role="status">
    <span className="sr-only">Chargement du souscripteur</span>
    <Skeleton className="h-24 w-full" /><Skeleton className="h-56 w-full" /><Skeleton className="h-24 w-full" />
  </div>;
}
