import { useEffect, useRef, useState, type ReactNode } from "react";
import { referencePolice } from "./souscriptions-agence/etat-ligne";
import { ArrowRight, ExternalLink, FilePlus2, FileText, LoaderCircle, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { objetAgence, type ClientAgence } from "./services/agence";
import {
  apiBackoffice,
  type ContratAssuranceBackoffice,
  type DetailDemandeClient,
  type PaiementBackoffice,
  type UtilisateurBackoffice,
} from "./services/api-backoffice";
import "./consultation-agence.css";

const modes: Record<string, string> = {
  especes: "Espèces",
  virement: "Virement",
  mtn_momo: "MTN MoMo",
  orange_money: "Orange Money",
};
const statuts = { en_preparation: "En préparation", actif: "Actif", expire: "Expiré" };
const montant = (valeur: number) => `${valeur.toLocaleString("fr-FR")} FCFA`;
const date = (valeur: string) => new Date(`${valeur.slice(0, 10)}T12:00:00`).toLocaleDateString("fr-FR");

function nomPersonne(personne: Record<string, unknown>) {
  return [personne.nom, personne.prenoms ?? personne.prenom].filter(Boolean).join(" ");
}

type Champ = readonly [libelle: string, valeur: ReactNode];

function Fiche({ titre, champs }: { titre: string; champs: Champ[] }) {
  return (
    <section className="agency-detail-card">
      <h2>{titre}</h2>
      <Champs champs={champs} />
    </section>
  );
}

function Champs({ champs }: { champs: Champ[] }) {
  return (
    <dl className="agency-detail-facts">
      {champs.map(([libelle, valeur]) => (
        <div key={libelle}>
          <dt>{libelle}</dt>
          <dd>{valeur ?? "—"}</dd>
        </div>
      ))}
    </dl>
  );
}

type Consultation = {
  dossier: DetailDemandeClient;
  contrat?: ContratAssuranceBackoffice;
  paiements: PaiementBackoffice[];
};

type ConsultationAgenceProps = {
  reference: string;
  utilisateur: UtilisateurBackoffice;
  client: (dossier: DetailDemandeClient) => ClientAgence;
  onFermer: () => void;
  onAutre: (client: ClientAgence) => void;
  onContinuer: (client: ClientAgence, dossier: DetailDemandeClient) => void;
};

export function ConsultationAgence({
  reference, utilisateur, client, onFermer, onAutre, onContinuer,
}: ConsultationAgenceProps) {
  const [consultation, setConsultation] = useState<Consultation | null>(null);
  const [erreur, setErreur] = useState("");
  const [version, setVersion] = useState(0);
  const [ouverturePolice, setOuverturePolice] = useState(false);
  const [lienPolice, setLienPolice] = useState("");
  const titre = useRef<HTMLHeadingElement>(null);
  const lecture = useRef<HTMLDivElement>(null);
  const elementAvantOuverture = useRef<HTMLElement>(null);

  useEffect(() => {
    let actif = true;
    Promise.all([
      apiBackoffice.obtenirDemande(reference),
      apiBackoffice.listerContratsReels(),
      apiBackoffice.listerPaiementsReels(),
    ]).then(([dossier, contrats, paiements]) => {
      if (dossier.origine !== "agence") throw new Error("Ce dossier ne correspond pas à une souscription en agence.");
      if (actif) setConsultation({
        dossier,
        contrat: contrats.find(contrat => contrat.demande_reference === reference),
        paiements: paiements.filter(paiement => paiement.demande_reference === reference && paiement.statut === "reussi"),
      });
    }).catch(cause => {
      if (actif) setErreur(cause instanceof Error ? cause.message : "Consultation impossible.");
    });
    return () => { actif = false; };
  }, [reference, version]);

  const dossier = consultation?.dossier;
  const contrat = consultation?.contrat;
  const estResponsable = dossier?.responsable?.id === utilisateur.id;
  const peutPreparer = estResponsable && contrat?.statut === "en_preparation";
  const peutContinuer = dossier && estResponsable && !contrat
    && dossier.statut !== "police_disponible" && dossier.statut !== "finalisee";
  const peutConsulterLePDF = estResponsable && contrat?.police_disponible;

  async function afficherPolice() {
    if (!contrat || !peutConsulterLePDF || ouverturePolice) return;
    const fenetre = window.open("", "_blank");
    if (fenetre) fenetre.opener = null;
    setOuverturePolice(true);
    setLienPolice("");
    try {
      const lien = await apiBackoffice.obtenirLienPoliceContrat(contrat.id);
      if (fenetre && !fenetre.closed) fenetre.location.replace(lien.url);
      else setLienPolice(lien.url);
    } catch (cause) {
      fenetre?.close();
      toast.error(cause instanceof Error ? cause.message : "Le PDF de la police est indisponible.");
    } finally {
      setOuverturePolice(false);
    }
  }

  return (
    <Dialog open onOpenChange={ouvert => { if (!ouvert) onFermer(); }}>
      <DialogContent
        className="agency-detail-dialog sm:max-w-none"
        showCloseButton={false}
        onOpenAutoFocus={event => {
          event.preventDefault();
          elementAvantOuverture.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
          titre.current?.focus();
        }}
        onCloseAutoFocus={event => {
          if (elementAvantOuverture.current?.isConnected) {
            event.preventDefault();
            elementAvantOuverture.current.focus();
          }
        }}
      >
        <DialogHeader className="agency-detail-header">
          <div className="agency-detail-heading">
            <span className="agency-detail-icon"><FileText size={22} aria-hidden="true" /></span>
            <div>
              <div className="agency-detail-title">
                <DialogTitle ref={titre} tabIndex={-1}>{dossier?.client.nom_complet ?? "Souscription en agence"}</DialogTitle>
                {dossier && <span className="agency-detail-status" data-statut={contrat?.statut ?? "a_completer"}>
                  {contrat ? statuts[contrat.statut] : "À compléter"}
                </span>}
              </div>
              <DialogDescription>
                {dossier
                  ? [referencePolice(contrat) || dossier.reference, dossier.libelle_produit].join(" · ")
                  : reference}
              </DialogDescription>
            </div>
          </div>
          <DialogClose asChild>
            <Button type="button" variant="ghost" size="icon" aria-label="Fermer la consultation"><X /></Button>
          </DialogClose>
        </DialogHeader>

        <div className="agency-detail-body" ref={lecture}>
          {erreur && (
            <div className="agency-detail-error" role="alert">
              <p>{erreur}</p>
              <Button type="button" variant="outline" onClick={() => { setErreur(""); setVersion(v => v + 1); }}>
                Réessayer
              </Button>
            </div>
          )}
          {!consultation && !erreur && (
            <div className="agency-detail-loading" role="status">
              <span className="sr-only">Chargement du dossier</span>
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-32 w-full" />
            </div>
          )}
          {consultation && (
            <Tabs defaultValue="apercu" onValueChange={() => { if (lecture.current) lecture.current.scrollTop = 0; }}>
              <TabsList variant="line" aria-label="Informations du dossier" className="agency-detail-nav">
                <TabsTrigger value="apercu">Aperçu</TabsTrigger>
                {contrat && <TabsTrigger value="garanties">Garanties</TabsTrigger>}
                <TabsTrigger value="reglements">Règlements</TabsTrigger>
                {contrat && <TabsTrigger value="references">Références</TabsTrigger>}
              </TabsList>
              <TabsContent className="agency-detail-panel" value="apercu">
                <ApercuDossier consultation={consultation} />
              </TabsContent>
              {contrat && <TabsContent className="agency-detail-panel" value="garanties">
                <GarantiesContrat contrat={contrat} />
              </TabsContent>}
              <TabsContent className="agency-detail-panel" value="reglements">
                <ReglementsAgence contrat={contrat} paiements={consultation.paiements} />
              </TabsContent>
              {contrat && <TabsContent className="agency-detail-panel" value="references">
                <ReferencesContrat contrat={contrat} reference={reference} />
              </TabsContent>}
            </Tabs>
          )}
        </div>

        {dossier && (
          <footer className="agency-detail-footer">
            <Button type="button" variant="ghost" onClick={() => onAutre(client(dossier))}>
              <FilePlus2 /> Nouveau contrat
            </Button>
            <div className="agency-detail-footer-actions">
              {lienPolice ? (
                <Button asChild variant={peutPreparer ? "outline" : "default"}>
                  <a href={lienPolice} target="_blank" rel="noopener noreferrer"><ExternalLink /> Ouvrir le PDF</a>
                </Button>
              ) : peutConsulterLePDF && (
                <Button
                  type="button"
                  variant={peutPreparer ? "outline" : "default"}
                  disabled={ouverturePolice}
                  onClick={() => void afficherPolice()}
                >
                  {ouverturePolice ? <LoaderCircle className="animate-spin" /> : <ExternalLink />}
                  {ouverturePolice ? "Ouverture du PDF…" : "Consulter le PDF officiel"}
                </Button>
              )}
              {peutPreparer && <Button type="button" onClick={() => onContinuer(client(dossier), dossier)}>
                Établir la police <ArrowRight />
              </Button>}
              {peutContinuer && <Button type="button" onClick={() => onContinuer(client(dossier), dossier)}>
                Reprendre la souscription <ArrowRight />
              </Button>}
            </div>
          </footer>
        )}
      </DialogContent>
    </Dialog>
  );
}

function ApercuDossier({ consultation }: { consultation: Consultation }) {
  const { dossier, contrat } = consultation;
  const vehicule = objetAgence(dossier.donnees.vehicule);
  const conducteur = objetAgence(dossier.donnees.conducteur);
  const assure = objetAgence(dossier.donnees.assure);
  const donneesVehicule = [vehicule.marque, vehicule.modele, vehicule.immatriculation].filter(Boolean).join(" · ");
  const valeursVehicule = [
    ["Carrosserie", vehicule.carrosserie],
    ["Cylindrée (cm³)", vehicule.cylindree_cm3],
    ["Charge utile (kg)", vehicule.charge_utile_kg],
    ["Poids à vide (kg)", vehicule.poids_vide_kg],
    ["Poids total (kg)", vehicule.poids_total_kg],
  ] as const;
  const caracteristiques = valeursVehicule.flatMap(([label, valeur]): Champ[] => {
    if (valeur == null || valeur === "") return [];
    return [[label, typeof valeur === "number" ? valeur.toLocaleString("fr-FR") : String(valeur)]];
  });
  const champsPersonnes: Champ[] = [
    ["Souscripteur", dossier.client.nom_complet],
    ["Gestionnaire", dossier.responsable?.nom_complet ?? "Non attribué"],
    ["Assuré", nomPersonne(assure) || "—"],
    ["Apporteur", String(dossier.saisie_backoffice?.apporteur_libelle ?? "Affaire directe")],
  ];
  if (Object.keys(conducteur).length) champsPersonnes.push(["Chauffeur", nomPersonne(conducteur) || "—"]);
  if (dossier.client.numero_telephone) champsPersonnes.push(["Téléphone", dossier.client.numero_telephone]);
  if (dossier.client.adresse_email) champsPersonnes.push(["E-mail", dossier.client.adresse_email]);

  return (
    <>
      {contrat ? (
        <div className="agency-detail-summary">
          <Champs champs={[
            ["Assureur", contrat.assureur],
            ["Période de couverture", `${date(contrat.date_effet)} au ${date(contrat.date_expiration)}`],
            ["Prime TTC", <strong key="prime">{montant(contrat.prime_xaf)}</strong>],
            ["Avis d’échéance", texteAvisEcheance(contrat.avis_echeance)],
          ]} />
        </div>
      ) : <p className="agency-detail-note">La police reste à préparer.</p>}
      <Fiche titre="Personnes et suivi" champs={champsPersonnes} />
      {(donneesVehicule || caracteristiques.length > 0) && (
        <Fiche titre="Véhicule assuré" champs={[["Véhicule", donneesVehicule || "—"], ...caracteristiques]} />
      )}
    </>
  );
}

function GarantiesContrat({ contrat }: { contrat: ContratAssuranceBackoffice }) {
  const garanties = contrat.informations_police.details_garanties;
  return (
    <section className="agency-detail-card">
      <h2>Garanties du contrat</h2>
      {garanties?.length ? (
        <Table aria-label="Garanties du contrat" className="agency-detail-guarantees">
          <TableHeader>
            <TableRow><TableHead>Garantie</TableHead><TableHead>Capital</TableHead><TableHead>Franchise</TableHead><TableHead>Prime</TableHead></TableRow>
          </TableHeader>
          <TableBody>{garanties.map((garantie, index) => (
            <TableRow key={index}>
              <TableCell>{garantie.libelle}</TableCell>
              <TableCell>{garantie.capital_montant || "—"}</TableCell>
              <TableCell>{garantie.franchise || "—"}</TableCell>
              <TableCell>{garantie.prime_xaf == null ? "—" : montant(garantie.prime_xaf)}</TableCell>
            </TableRow>
          ))}</TableBody>
        </Table>
      ) : contrat.garanties.length ? (
        <ul className="agency-detail-list">{contrat.garanties.map((garantie, index) => <li key={index}>{garantie}</li>)}</ul>
      ) : <p className="agency-detail-note">Aucune garantie renseignée.</p>}
    </section>
  );
}

function ReglementsAgence({ contrat, paiements }: { contrat?: ContratAssuranceBackoffice; paiements: PaiementBackoffice[] }) {
  const infos = contrat?.informations_police;
  const frais = infos ? ([
    ["prime_nette_xaf", "Prime nette"],
    ["accessoires_xaf", "Accessoires"],
    ["fichier_asac_xaf", "Fichier ASAC"],
    ["taxes_xaf", "Taxes"],
    ["carte_cemac_xaf", "Carte CEMAC"],
    ["dta_xaf", "DTA"],
    ["autres_frais_xaf", "Autres frais"],
  ] as const).flatMap(([cle, label]): Champ[] => {
    const valeur = infos[cle];
    return typeof valeur === "number" ? [[label, montant(valeur)]] : [];
  }) : [];
  return (
    <>
      <section className="agency-detail-card">
        <h2>Règlements enregistrés</h2>
        {paiements.length > 0 ? (
          <ul className="agency-detail-payments">
            {paiements.map(paiement => (
              <li key={paiement.id}>
                <div>
                  <strong>{modes[paiement.mode_paiement] ?? paiement.mode_paiement}</strong>
                  <small>{[paiement.reference, paiement.date_paiement && date(paiement.date_paiement)].filter(Boolean).join(" · ")}</small>
                  {(paiement.reference_transaction || paiement.enregistre_par_nom) && (
                    <small>{[paiement.reference_transaction, paiement.enregistre_par_nom].filter(Boolean).join(" · ")}</small>
                  )}
                  {paiement.detail_fraction?.date_debut && paiement.detail_fraction.date_fin && (
                    <small>Période réglée du {date(paiement.detail_fraction.date_debut)} au {date(paiement.detail_fraction.date_fin)}</small>
                  )}
                </div>
                <strong>{montant(paiement.montant_xaf)}</strong>
              </li>
            ))}
          </ul>
        ) : <p className="agency-detail-note">Aucun règlement enregistré.</p>}
      </section>
      {frais.length > 0 && <Fiche titre="Décomposition de la prime" champs={frais} />}
    </>
  );
}

function ReferencesContrat({ contrat, reference }: { contrat: ContratAssuranceBackoffice; reference: string }) {
  const infos = contrat.informations_police;
  const champs: Champ[] = [
    ["Référence du dossier", reference],
    ["Référence du contrat", contrat.reference],
    ["Offre retenue", contrat.offre_reference],
    ["Numéro officiel de police", contrat.numero_police || "À attribuer"],
  ];
  const complements = [
    ["numero_cni", "CNI du souscripteur"],
    ["numero_contribuable", "NIU"],
    ["numero_attestation", "Numéro d’attestation"],
    ["numero_carte_rose", "Numéro de carte rose"],
    ["nature_operation", "Nature de l’opération"],
    ["profession_souscripteur", "Profession du souscripteur"],
    ["profession_assure", "Profession de l’assuré"],
    ["territoire_couverture", "Territoire de couverture"],
  ] as const;
  for (const [cle, label] of complements) if (infos[cle]) champs.push([label, infos[cle]]);
  return (
    <>
      <Fiche titre="Références du dossier" champs={champs} />
      {infos.observations && <section className="agency-detail-card">
        <h2>Observations</h2>
        <p className="agency-detail-observations">{infos.observations}</p>
      </section>}
    </>
  );
}

/** Suivi de l'avis d'échéance envoyé au souscripteur 45 jours avant la fin du contrat. */
function texteAvisEcheance(avis: ContratAssuranceBackoffice["avis_echeance"]): string {
  if (!avis) return "Envoi automatique par e-mail 45 jours avant l’échéance";
  const jour = (valeur: string) => new Date(valeur).toLocaleDateString("fr-FR");
  if (avis.statut === "accepte" && avis.accepte_le) return `Envoyé le ${jour(avis.accepte_le)} à ${avis.destinataire ?? "—"}`;
  if (avis.statut === "sans_adresse") return "Non envoyé : aucune adresse e-mail du souscripteur";
  if (avis.statut === "echec") return `Échec de l’envoi à ${avis.destinataire ?? "—"} : prévenez le client`;
  return `Envoi en cours à ${avis.destinataire ?? "—"}`;
}
