// Page d'un souscripteur : ses polices (avec l'historique des avenants), ses dossiers en cours, ses règlements.
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Car, ChevronDown, FileText, LoaderCircle, Pencil, Plus, RefreshCw, UserRound } from "lucide-react";
import { toast } from "sonner";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { appelerAgence, type ClientAgence, type RenouvellementAgence } from "../services/agence";
import { apiBackoffice } from "../services/api-backoffice";
import { AvenantImmatriculation } from "./avenant-immatriculation";
import { AvenantReprise, AvenantSuspension } from "./avenant-suspension";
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
  /** Avenants de modification (A1, A2…) : plaque, suspension, remise en vigueur. */
  modifications: ModificationPolice[];
  motif_avenant_impossible: string | null;
  motif_suspension_impossible: string | null;
  /** Police déjà renouvelée : à la reprise, remboursement seulement. */
  avertissement_suspension?: string | null;
  /** Suspension commencée ou prévue ; null quand la garantie suit son cours normal. */
  suspension: SuspensionPolice | null;
};
export type SuspensionPolice = {
  debut: string; reprise_prevue: string | null; limite: string; jours_avant_resiliation: number | null;
  motif_reprise_impossible: string | null;
};
export type ModificationPolice = {
  id: string; contrat_id: string; numero: string; nature: string; libelle_nature: string; date_effet: string;
  details: Record<string, unknown>; statut: string; justificatif: boolean; signe: boolean; signe_le: string | null;
};
type DossierEnCours = { reference: string; statut: string; libelle_produit: string; renouvellement: boolean; vehicule: Vehicule; cree_le: string; modifie_le: string };
type Reglement = { reference: string; demande_reference: string | null; montant_xaf: number; statut: string; mode_paiement: string; date_paiement: string | null; cree_le: string };
export type SyntheseSouscripteur = { client: ClientAgence; polices: PoliceSouscripteur[]; dossiers_en_cours: DossierEnCours[]; reglements: Reglement[] };

const STATUTS_CONTRAT: Record<string, string> = { en_preparation: "En préparation", actif: "En cours", expire: "Expirée", suspendu: "Suspendue", resilie: "Résiliée" };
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
  if (police.statut === "suspendu") return "orange";
  if (police.statut === "resilie" || police.statut === "expire" || police.jours_restants < 0) return "rouge";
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
              onRenouveler={() => onRenouveler(client, police)} onConsulter={onConsulter} onAvenant={() => setEssai(n => n + 1)} />)}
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

/** Ouvre un document dans un nouvel onglet ; l'onglet est ouvert avant l'attente pour ne pas être bloqué. */
async function ouvrirDocument(obtenir: () => Promise<string>) {
  const fenetre = window.open("", "_blank");
  try {
    const url = await obtenir();
    if (fenetre) fenetre.location.href = url; else window.location.assign(url);
  } catch (cause) {
    fenetre?.close();
    toast.error(cause instanceof Error ? cause.message : "Document indisponible.");
  }
}

function LignePeriode({ periode, onConsulter }: { periode: AvenantPolice; onConsulter: (reference: string) => void }) {
  const reference = periode.demande_reference;
  return <li>
    <span className="souscripteur-avenant-code">{periode.avenant ?? "AN"}</span>
    <div>
      <strong>{periode.nature}</strong>
      <small>du {dateFr(periode.date_effet)} au {dateFr(periode.date_expiration)} · {montant(periode.prime_xaf)}{periode.statut === "en_preparation" ? " · police à établir" : ""}</small>
    </div>
    {reference && <Button variant="ghost" size="sm" onClick={() => onConsulter(reference)}>Voir</Button>}
  </li>;
}

/** Ce que change l'avenant, en une ligne. */
function resumeModification({ nature, details, date_effet }: ModificationPolice): string {
  const texte = (cle: string) => String(details[cle] ?? "");
  if (nature === "suspension") return `Garantie en pause à partir du ${dateFr(date_effet)} · ${texte("motif")}`;
  if (nature === "remise_en_vigueur") {
    const suite = details.avantage === "report" ? `échéance reportée au ${dateFr(texte("echeance"))}`
      : details.avantage === "remboursement" ? `remboursement de ${montant(Number(details.remboursement_xaf))}` : "échéance inchangée";
    return `Reprise le ${dateFr(date_effet)} après ${texte("jours_suspendus")} jours · ${suite}`;
  }
  return `${texte("ancienne_immatriculation")} → ${texte("nouvelle_immatriculation")} · effet le ${dateFr(date_effet)}`;
}

/** Bandeau de la police : suspension prévue, en cours, ou résiliation après 12 mois. */
function BandeauSuspension({ police, suspension }: { police: PoliceSouscripteur; suspension: SuspensionPolice }) {
  const { debut, reprise_prevue: reprise, limite, jours_avant_resiliation: reste } = suspension;
  const urgent = police.statut === "resilie" || (reste !== null && reste <= 30);
  return <p className="souscripteur-suspension" role="status" data-urgent={urgent || undefined}>
    {police.statut === "resilie" ? `Police résiliée : suspendue depuis le ${dateFr(debut)}, elle n’a pas été remise en vigueur au plus tard le ${dateFr(limite)}.`
      : police.statut !== "suspendu" ? `Suspension prévue le ${dateFr(debut)}. Le véhicule reste couvert jusque-là.`
      : reprise ? `Suspendue depuis le ${dateFr(debut)}, reprise le ${dateFr(reprise)}. Aucun sinistre n’est couvert d’ici là.`
      : `Suspendue depuis le ${dateFr(debut)} : aucun sinistre n’est couvert. Sans remise en vigueur au plus tard le ${dateFr(limite)}, la police sera résiliée${reste !== null && reste <= 30 ? ` (dans ${reste} j)` : ""}.`}
  </p>;
}

function LigneModification({ modification, onActualiser }: { modification: ModificationPolice; onActualiser: () => void }) {
  const choixFichier = useRef<HTMLInputElement>(null);
  const [depot, setDepot] = useState(false);
  const signe = modification.statut === "signe";
  const deposer = async (fichier: File | undefined) => {
    if (!fichier) return;
    setDepot(true);
    try {
      await apiBackoffice.deposerAvenantSigne(modification.contrat_id, modification.id, fichier);
      toast.success(`Avenant ${modification.numero} signé et enregistré.`);
      onActualiser();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Dépôt de l’avenant signé impossible.");
    } finally {
      setDepot(false);
      if (choixFichier.current) choixFichier.current.value = "";
    }
  };
  return <li>
    <span className="souscripteur-avenant-code" data-type="modification">{modification.numero}</span>
    <div>
      <strong>{modification.libelle_nature} <span className="souscripteur-badge" data-couleur={signe ? "vert" : "orange"}>
        {signe ? `Signé le ${dateFr(modification.signe_le)}` : "À faire signer"}</span></strong>
      <small>{resumeModification(modification)}</small>
    </div>
    {signe
      ? <Button variant="ghost" size="sm" onClick={() => void ouvrirDocument(async () =>
        (await apiBackoffice.obtenirLienAvenantSigne(modification.contrat_id, modification.id)).url)}>Avenant signé</Button>
      : <Button variant="ghost" size="sm" onClick={() => void ouvrirDocument(async () =>
        URL.createObjectURL(await apiBackoffice.telechargerAvenant(modification.contrat_id, modification.id)))}>PDF à signer</Button>}
    <input ref={choixFichier} type="file" hidden accept="application/pdf,image/jpeg,image/png"
      aria-label={`Avenant ${modification.numero} signé`} onChange={event => void deposer(event.target.files?.[0])} />
    <Button variant={signe ? "ghost" : "outline"} size="sm" disabled={depot} onClick={() => choixFichier.current?.click()}
      title={signe ? "Remplacer le scan de l’avenant signé" : "Déposer le scan de l’avenant signé par le souscripteur et la compagnie"}>
      {depot && <LoaderCircle className="animate-spin" />}{signe ? "Remplacer" : "Déposer l’avenant signé"}</Button>
    {modification.justificatif && <Button variant="ghost" size="sm" onClick={() => void ouvrirDocument(async () =>
      (await apiBackoffice.obtenirLienJustificatifAvenant(modification.contrat_id, modification.id)).url)}>Carte grise</Button>}
  </li>;
}

function CartePolice({ police, onRenouveler, onConsulter, onAvenant }: { police: PoliceSouscripteur; onRenouveler: () => void; onConsulter: (reference: string) => void; onAvenant: () => void }) {
  const dossier = police.contrat_courant.demande_reference;
  const [avenantOuvert, setAvenantOuvert] = useState<"immatriculation" | "suspension" | "reprise" | null>(null);
  // Historique : périodes (AN, R1…) et modifications (A1…), de la plus récente à la plus ancienne.
  const historique = [
    ...police.avenants.map(periode => ({ cle: `p-${periode.contrat_id}`, date: periode.date_effet, ordre: 0, periode, modification: undefined })),
    ...police.modifications.map(modification => ({ cle: `m-${modification.id}`, date: modification.date_effet, ordre: 1, periode: undefined, modification })),
  ].sort((a, b) => b.date.localeCompare(a.date) || b.ordre - a.ordre);
  // À remettre en vigueur : suspension enregistrée sans date de reprise, et reprise encore possible.
  const reprise = !!police.suspension && !police.suspension.reprise_prevue && !police.suspension.motif_reprise_impossible;
  const raisonAvenant = reprise ? null : police.motif_avenant_impossible;
  const avenantEnregistre = () => { setAvenantOuvert(null); onAvenant(); };
  // Bouton visible pour toute police auto émise ; grisé avec la raison quand on ne peut pas renouveler.
  const renouvellement = police.produit === "automobile" && police.statut !== "en_preparation";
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
    {police.suspension && <BandeauSuspension police={police} suspension={police.suspension} />}
    <dl className="souscripteur-police-faits">
      <div><dt>Compagnie</dt><dd>{police.assureur}</dd></div>
      <div><dt>Période en cours</dt><dd>du {dateFr(police.date_effet)} au {dateFr(police.date_expiration)}</dd></div>
      <div><dt>Prime</dt><dd>{montant(police.prime_xaf)}</dd></div>
    </dl>
    <div className="souscripteur-avenants">
      <h4>Historique des avenants</h4>
      <ol>
        {historique.map(ligne => ligne.modification
          ? <LigneModification key={ligne.cle} modification={ligne.modification} onActualiser={onAvenant} />
          : ligne.periode && <LignePeriode key={ligne.cle} periode={ligne.periode} onConsulter={onConsulter} />)}
      </ol>
    </div>
    <footer>
      <div className="souscripteur-police-actions">
        {dossier && <Button variant="outline" size="sm" onClick={() => onConsulter(dossier)}>Consulter la police</Button>}
        {police.produit === "automobile" && <div className="souscripteur-renouveler">
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" disabled={!!raisonAvenant}
                aria-describedby={raisonAvenant ? `raison-avenant-${police.numero_police}` : undefined}>Avenant<ChevronDown /></Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {reprise && <DropdownMenuItem onSelect={() => setAvenantOuvert("reprise")}>Remise en vigueur</DropdownMenuItem>}
              {!police.motif_avenant_impossible && <DropdownMenuItem onSelect={() => setAvenantOuvert("immatriculation")}>Changement d’immatriculation</DropdownMenuItem>}
              {!reprise && <DropdownMenuItem disabled={!!police.motif_suspension_impossible} onSelect={() => setAvenantOuvert("suspension")}>
                <span>Suspension de garantie{police.motif_suspension_impossible && <small className="souscripteur-menu-raison">{police.motif_suspension_impossible}</small>}</span>
              </DropdownMenuItem>}
            </DropdownMenuContent>
          </DropdownMenu>
          {raisonAvenant && <small id={`raison-avenant-${police.numero_police}`}>{raisonAvenant}</small>}
        </div>}
        {renouvellement && <div className="souscripteur-renouveler">
          <Button size="sm" onClick={onRenouveler} disabled={!police.renouvelable}
            aria-describedby={raison ? `raison-${police.numero_police}` : undefined}><RefreshCw />Renouveler</Button>
          {raison && <small id={`raison-${police.numero_police}`}>{raison}</small>}
        </div>}
      </div>
    </footer>
    {avenantOuvert === "suspension" && <AvenantSuspension contratId={police.contrat_courant.contrat_id} numeroPolice={police.numero_police}
      echeance={police.date_expiration} avertissement={police.avertissement_suspension ?? null} onFermer={() => setAvenantOuvert(null)} onEnregistre={avenantEnregistre} />}
    {avenantOuvert === "reprise" && police.suspension && <AvenantReprise contratId={police.contrat_courant.contrat_id} numeroPolice={police.numero_police}
      debut={police.suspension.debut} limite={police.suspension.limite} onFermer={() => setAvenantOuvert(null)} onEnregistre={avenantEnregistre} />}
    {avenantOuvert === "immatriculation" && <AvenantImmatriculation contratId={police.contrat_courant.contrat_id} numeroPolice={police.numero_police}
      ancienne={police.vehicule?.immatriculation ?? ""} debutPeriode={police.date_effet}
      onFermer={() => setAvenantOuvert(null)} onEnregistre={avenantEnregistre} />}
  </article>;
}

function ChargementSouscripteur() {
  return <div className="souscripteur-chargement" role="status">
    <span className="sr-only">Chargement du souscripteur</span>
    <Skeleton className="h-24 w-full" /><Skeleton className="h-56 w-full" /><Skeleton className="h-24 w-full" />
  </div>;
}
