// Écrans « Règlement » et « Police » de la souscription en agence (maquette validée le 16/12/2026).
import {useEffect, useRef, useState, type FormEvent, type ReactNode} from "react";
import {ArrowRight, BadgeCheck, Check, Download, ExternalLink, FileText, LoaderCircle, RotateCcw} from "lucide-react";
import {toast} from "sonner";
import {Button} from "@/components/ui/button";
import {apiBackoffice, type ContratAssuranceBackoffice, type DetailDemandeClient, type OffreAssuranceBackoffice, type PaiementBackoffice, type SuiviFractionnement} from "../services/api-backoffice";
import {ChampDate} from "../components/champ-date";
import {dateEcheanceAssurance} from "../services/durees-assurance";
import {
  LIBELLES_MODES,
  MODES_PAIEMENT,
  calculerReglement,
  dateLocaleCourante,
  erreurFormulaire,
  integralAutorise,
  periodeInitiale,
  suiviDeLOffre,
  type FormulaireReglement,
} from "./reglement";
import "./reglement-agence.css";

const fcfa = (montant: number) => `${Math.round(montant).toLocaleString("fr-FR")} FCFA`;
const dateCourte = (valeur: string | null | undefined) => {
  if (!valeur || !/^\d{4}-\d{2}-\d{2}/.test(valeur)) return "";
  return new Date(`${valeur.slice(0, 10)}T12:00:00`).toLocaleDateString("fr-FR", {day: "numeric", month: "short", year: "numeric"});
};
const texte = (valeur: unknown) => typeof valeur === "string" ? valeur.trim() : "";
const objet = (valeur: unknown): Record<string, unknown> => typeof valeur === "object" && valeur !== null && !Array.isArray(valeur) ? valeur as Record<string, unknown> : {};

function decrireVehicule(dossier: DetailDemandeClient): string {
  const vehicule = objet(dossier.donnees.vehicule);
  return [[texte(vehicule.marque), texte(vehicule.modele)].filter(Boolean).join(" "), texte(vehicule.immatriculation)].filter(Boolean).join(" · ");
}

function periodeOffre(offre: OffreAssuranceBackoffice): string {
  const debut = offre.date_effet.slice(0, 10);
  return `${dateCourte(debut)} → ${dateCourte(dateEcheanceAssurance(debut, offre.duree_mois))}`;
}

function Ligne({libelle, children}: {libelle: string; children: ReactNode}) {
  return <div className="reglement-ligne"><dt>{libelle}</dt><dd>{children}</dd></div>;
}

/** Rappel de l'offre retenue, à côté du règlement. */
export function RecapOffreAgence({dossier, offre, onChangerOffre}: {dossier: DetailDemandeClient; offre: OffreAssuranceBackoffice; onChangerOffre?: () => void}) {
  const vehicule = decrireVehicule(dossier);
  return <aside className="reglement-recap" aria-labelledby="reglement-recap-titre">
    <p id="reglement-recap-titre" className="reglement-surtitre">Offre retenue</p>
    <strong className="reglement-recap-compagnie">{offre.assureur}</strong>
    <dl>
      <Ligne libelle="Produit">{dossier.libelle_produit}</Ligne>
      {vehicule && <Ligne libelle="Véhicule">{vehicule}</Ligne>}
      <Ligne libelle="Période">{periodeOffre(offre)}</Ligne>
      {offre.garanties.length > 0 && <Ligne libelle="Garanties">{offre.garanties.join(" · ")}</Ligne>}
      <Ligne libelle="Souscripteur">{dossier.client.nom_complet}</Ligne>
      <Ligne libelle="Prime TTC">{fcfa(offre.prime_xaf)}</Ligne>
    </dl>
    {onChangerOffre && <button type="button" className="reglement-lien" onClick={onChangerOffre}>Changer d’offre</button>}
  </aside>;
}

/** Saisie du règlement reçu du client présent en agence. */
export function ReglementAgence({dossier, offre, suivi: suiviRecu, onConfirme, onPlusTard, onOccupation, onChangerOffre}: {
  dossier: DetailDemandeClient;
  offre: OffreAssuranceBackoffice;
  suivi: SuiviFractionnement | null;
  onConfirme: (paiement: PaiementBackoffice) => void | Promise<void>;
  onPlusTard: () => void;
  onOccupation: (occupe: boolean) => void;
  onChangerOffre: () => void;
}) {
  const suivi = suiviDeLOffre(suiviRecu, offre);
  const [formulaire, setFormulaire] = useState<FormulaireReglement>({mode: "", reference: "", date: dateLocaleCourante()});
  const [etatInitial] = useState(() => ({mois: suivi?.mois_regles ?? 0, total: suivi?.total_encaisse_xaf ?? 0}));
  const [periode, setPeriode] = useState(() => periodeInitiale(suivi));
  const [envoi, setEnvoi] = useState(false);
  const [tentative, setTentative] = useState(false);
  const [erreur, setErreur] = useState("");
  const enCours = useRef(false);
  const echeancierModifie = Boolean(suivi && (suivi.mois_regles !== etatInitial.mois || suivi.total_encaisse_xaf !== etatInitial.total));
  const {fraction, valide, montant} = calculerReglement(offre, suivi, periode);
  const probleme = erreurFormulaire(formulaire);
  const peutEnvoyer = !probleme && valide && !echeancierModifie && montant !== undefined;

  const enregistrer = async (evenement: FormEvent) => {
    evenement.preventDefault();
    setTentative(true);
    if (!peutEnvoyer || !formulaire.mode || enCours.current) return;
    enCours.current = true;
    setEnvoi(true);
    onOccupation(true);
    setErreur("");
    try {
      const paiement = await apiBackoffice.enregistrerPaiementManuel({
        demande_reference: dossier.reference,
        offre_id: offre.id,
        mode_paiement: formulaire.mode,
        reference_transaction: formulaire.reference.trim(),
        date_paiement: formulaire.date,
        ...(fraction ? {fraction_debut_mois: fraction.mois_debut, fraction_duree_mois: fraction.duree_mois} : {}),
      });
      toast.success(`Paiement ${paiement.reference} enregistré : ${fcfa(paiement.montant_xaf)}.`);
      await onConfirme(paiement);
    } catch (cause) {
      setErreur(cause instanceof Error ? cause.message : "Le paiement n’a pas pu être enregistré.");
    } finally {
      enCours.current = false;
      setEnvoi(false);
      onOccupation(false);
    }
  };

  return <form className="reglement-agence" onSubmit={enregistrer} noValidate aria-busy={envoi}>
    <div className="reglement-colonnes">
      <div className="reglement-principal">
        <div className="agency-step-heading">
          <h2 tabIndex={-1}>Encaisser le règlement</h2>
          <p>Enregistrez le paiement reçu du client. La police est établie automatiquement juste après.</p>
        </div>

        <div className="reglement-montant">
          <span>Montant à encaisser{fraction ? ` · ${fraction.duree_mois} mois` : ""}</span>
          <strong>{montant === undefined ? "—" : fcfa(montant)}</strong>
        </div>

        {echeancierModifie && <p role="alert" className="agency-form-error">Un autre règlement vient d’être enregistré pour cette offre. Fermez puis rouvrez la souscription pour voir la période suivante.</p>}

        {suivi && <section className="reglement-bloc" aria-labelledby="reglement-periode-titre">
          <h3 id="reglement-periode-titre">Période réglée</h3>
          <p className="reglement-aide">Année du {dateCourte(suivi.annee_debut)} au {dateCourte(suivi.annee_fin)} · déjà versé {fcfa(suivi.total_encaisse_xaf)} sur {fcfa(suivi.prime_annuelle_xaf)}.</p>
          {suivi.termine
            ? <p role="status" className="agency-info-note">Cette année est entièrement réglée.</p>
            : <label className="agency-field" htmlFor="reglement-periode"><span>Durée à régler <span aria-hidden="true">*</span></span>
              <select id="reglement-periode" className="agency-select" value={periode} disabled={envoi} onChange={e => setPeriode(e.target.value)}>
                {integralAutorise(suivi) && <option value="integral">Toute l’année · {fcfa(offre.prime_xaf)}</option>}
                {suivi.fractions.filter(f => !(integralAutorise(suivi) && f.duree_mois === 12)).map(f =>
                  <option key={`${f.mois_debut}-${f.duree_mois}`} value={String(f.duree_mois)}>{f.duree_mois} mois · {fcfa(f.montant_xaf)}</option>)}
              </select>
              {fraction && <small>Du {dateCourte(fraction.debut)} au {dateCourte(fraction.fin)}{fraction.ajustement_plafond_xaf > 0 ? ` · montant limité au plafond annuel (ajustement ${fcfa(fraction.ajustement_plafond_xaf)})` : ""}.</small>}
            </label>}
        </section>}

        <fieldset className="reglement-modes" disabled={envoi}>
          <legend>Moyen de paiement <span aria-hidden="true">*</span></legend>
          <div className="reglement-modes-grille">
            {MODES_PAIEMENT.map(m => <label key={m.code} className={`reglement-mode${formulaire.mode === m.code ? " est-choisi" : ""}`}>
              <input type="radio" className="sr-only" name="reglement-mode" value={m.code} checked={formulaire.mode === m.code} onChange={() => setFormulaire(f => ({...f, mode: m.code}))}/>
              <span className="reglement-mode-puce" aria-hidden="true"/>{m.libelle}
            </label>)}
          </div>
          {tentative && !formulaire.mode && <p className="reglement-erreur-champ">Choisissez le moyen de paiement.</p>}
        </fieldset>

        <div className="agency-native-grid reglement-champs">
          <label className="agency-field" htmlFor="reglement-reference"><span>{formulaire.mode === "especes" ? "Numéro du reçu" : "Référence de la transaction"} <span aria-hidden="true">*</span></span>
            <input id="reglement-reference" className="agency-select" required maxLength={120} disabled={envoi} value={formulaire.reference}
              aria-invalid={tentative && !formulaire.reference.trim()} onChange={e => setFormulaire(f => ({...f, reference: e.target.value}))}/>
          </label>
          <label className="agency-field" htmlFor="reglement-date"><span>Date du paiement <span aria-hidden="true">*</span></span>
            <ChampDate id="reglement-date" required max={dateLocaleCourante()} disabled={envoi} value={formulaire.date}
              onChange={valeur => setFormulaire(f => ({...f, date: valeur}))}/>
          </label>
        </div>

        {tentative && probleme && formulaire.mode && <p role="status" className="reglement-erreur-champ">{probleme}</p>}
        {erreur && <p role="alert" className="agency-form-error">{erreur}</p>}
      </div>
      <RecapOffreAgence dossier={dossier} offre={offre} onChangerOffre={envoi ? undefined : onChangerOffre}/>
    </div>

    <div className="reglement-barre">
      <Button type="button" variant="outline" disabled={envoi} onClick={onPlusTard}>Le client paiera plus tard</Button>
      <Button type="submit" disabled={envoi || echeancierModifie || !valide}>
        {envoi ? <LoaderCircle className="animate-spin"/> : <Check/>}Enregistrer le paiement
      </Button>
    </div>
  </form>;
}

/** Le règlement est déjà enregistré (ou le contrat déjà lancé) : rappel et suite. */
export function ReglementVerrouille({dossier, offre, paiement, onContinuer}: {dossier: DetailDemandeClient; offre: OffreAssuranceBackoffice; paiement: PaiementBackoffice | null; onContinuer: () => void}) {
  return <div className="reglement-agence">
    <div className="reglement-colonnes">
      <div className="reglement-principal">
        <div className="agency-step-heading">
          <h2 tabIndex={-1}>{paiement ? "Règlement enregistré" : "Contrat déjà en préparation"}</h2>
          <p>Le règlement et le choix de l’offre sont verrouillés.</p>
        </div>
        {paiement && <ResumePaiement paiement={paiement}/>}
      </div>
      <RecapOffreAgence dossier={dossier} offre={offre}/>
    </div>
    <div className="reglement-barre"><span/><Button type="button" onClick={onContinuer}>Continuer vers la police<ArrowRight/></Button></div>
  </div>;
}

function ResumePaiement({paiement}: {paiement: PaiementBackoffice}) {
  return <dl className="reglement-infos">
    <div><dt>Montant réglé</dt><dd>{fcfa(paiement.montant_xaf)}</dd></div>
    <div><dt>Moyen de paiement</dt><dd>{LIBELLES_MODES[paiement.mode_paiement] ?? paiement.operateur ?? "—"}</dd></div>
    <div><dt>Reçu / transaction</dt><dd>{paiement.reference_transaction || paiement.reference}</dd></div>
    <div><dt>Date</dt><dd>{dateCourte(paiement.date_paiement ?? paiement.confirme_le) || "—"}</dd></div>
  </dl>;
}

/** Aperçu de la police émise : on la voit avant de la télécharger. */
function ApercuPolice({contrat}: {contrat: ContratAssuranceBackoffice}) {
  const [lien, setLien] = useState<{contratId: string; url: string} | null>(null);
  const [erreur, setErreur] = useState("");
  const [version, setVersion] = useState(0);
  const [telechargement, setTelechargement] = useState(false);
  useEffect(() => {
    let actif = true;
    apiBackoffice.obtenirLienPoliceContrat(contrat.id)
      .then(resultat => { if (actif) setLien({contratId: contrat.id, url: resultat.url}); })
      .catch(cause => { if (actif) setErreur(cause instanceof Error ? cause.message : "La police n’a pas pu être affichée."); });
    return () => { actif = false; };
  }, [contrat.id, version]);
  const url = lien?.contratId === contrat.id ? lien.url : null;
  const telecharger = async () => {
    setTelechargement(true);
    try {
      const resultat = await apiBackoffice.obtenirLienPoliceContrat(contrat.id, true);
      window.location.assign(resultat.url);
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Le téléchargement a échoué.");
    } finally {
      setTelechargement(false);
    }
  };
  return <section className="police-apercu" aria-labelledby="police-apercu-titre">
    <header className="police-apercu-entete">
      <div>
        <h3 id="police-apercu-titre">Police n° {contrat.numero_police ?? contrat.reference}{contrat.informations_police?.numero_avenant ? ` · renouvellement ${contrat.informations_police.numero_avenant}` : ""}</h3>
        <p>Vérifiez la police ci-dessous avant de la télécharger et de la remettre au client.</p>
      </div>
      <div className="police-apercu-actions">
        {url && <Button asChild variant="outline"><a href={url} target="_blank" rel="noreferrer"><ExternalLink/>Ouvrir pour imprimer</a></Button>}
        <Button type="button" disabled={!url || telechargement} onClick={() => void telecharger()}>
          {telechargement ? <LoaderCircle className="animate-spin"/> : <Download/>}Télécharger
        </Button>
      </div>
    </header>
    {(contrat.produit === "automobile" || contrat.produit === "moto") && <div className="police-e-attestation">
      <BadgeCheck aria-hidden="true"/>
      <p id="police-e-attestation-note"><strong>E-attestation ASAC</strong>Disponible dès que la connexion à la plateforme de l’ASAC sera ouverte.</p>
      {/* À brancher sur l’API de l’ASAC quand l’accès sera obtenu. */}
      <Button type="button" variant="outline" disabled aria-describedby="police-e-attestation-note"><Download/>Télécharger l’e-attestation</Button>
    </div>}
    {url
      ? <iframe className="police-apercu-document" src={url} title={`Police ${contrat.numero_police ?? contrat.reference}`}/>
      : erreur
        ? <div className="police-apercu-attente" role="alert"><p>{erreur}</p><Button type="button" variant="outline" onClick={() => { setErreur(""); setVersion(v => v + 1); }}><RotateCcw/>Réessayer</Button></div>
        : <div className="police-apercu-attente" role="status"><LoaderCircle className="animate-spin"/><p>Chargement de la police…</p></div>}
  </section>;
}

/** Dernière étape : la police est émise automatiquement après le paiement. */
export function PoliceAgence({dossier, offre, paiement, contrat, emission, erreurEmission, onReessayer, onTerminer}: {
  dossier: DetailDemandeClient;
  offre: OffreAssuranceBackoffice | null;
  paiement: PaiementBackoffice | null;
  contrat: ContratAssuranceBackoffice | null;
  emission: boolean;
  erreurEmission: string;
  onReessayer: () => void;
  onTerminer: () => void;
}) {
  const active = !!contrat && ["actif", "suspendu", "resilie"].includes(contrat.statut) && contrat.police_disponible;
  const enAttenteDuSolde = !emission && !erreurEmission && contrat?.statut === "en_preparation" && Boolean(contrat.informations_police?.paiement_fractionne);
  return <div className="reglement-agence">
    <div className="police-bandeau" role="status">
      <span className="police-bandeau-icone" aria-hidden="true"><Check size={22}/></span>
      <div>
        <h2 tabIndex={-1}>{active ? "Police émise" : paiement ? "Paiement enregistré" : "Contrat en préparation"}</h2>
        <p>{paiement
          ? `${fcfa(paiement.montant_xaf)} · ${LIBELLES_MODES[paiement.mode_paiement] ?? "règlement"}${paiement.reference_transaction ? ` · ${paiement.reference_transaction}` : ""}${dateCourte(paiement.date_paiement) ? ` · le ${dateCourte(paiement.date_paiement)}` : ""}`
          : "Le contrat de ce client est déjà lancé."}</p>
      </div>
    </div>

    {active && contrat
      ? <ApercuPolice contrat={contrat}/>
      : <section className="police-document" aria-busy={emission}>
        <span className="police-document-icone" aria-hidden="true">{emission ? <LoaderCircle className="animate-spin" size={26}/> : <FileText size={26}/>}</span>
        <div>
          <h3>{emission ? "Établissement de la police…" : enAttenteDuSolde ? "Police en attente du solde" : erreurEmission ? "La police n’a pas pu être établie" : "Police à établir"}</h3>
          <p>{emission
            ? `La police est établie à partir des informations saisies et de l’offre ${offre ? offre.assureur : "retenue"}. Cela prend quelques secondes.`
            : enAttenteDuSolde
              ? "Le client règle en plusieurs fois : la police annuelle sera établie automatiquement quand l’année sera entièrement réglée."
              : erreurEmission || "La police sera établie à partir des informations déjà saisies."}</p>
        </div>
        {!emission && !enAttenteDuSolde && <div className="police-document-actions">
          <Button type="button" onClick={onReessayer}><RotateCcw/>{erreurEmission ? "Réessayer" : "Établir la police"}</Button>
        </div>}
      </section>}

    <dl className="reglement-infos">
      <div><dt>Souscripteur</dt><dd>{dossier.client.nom_complet}</dd></div>
      {offre && <div><dt>Compagnie</dt><dd>{offre.assureur}</dd></div>}
      {offre && <div><dt>Période</dt><dd>{periodeOffre(offre)}</dd></div>}
      {paiement && <div><dt>Montant réglé</dt><dd>{fcfa(paiement.montant_xaf)}</dd></div>}
    </dl>

    <div className="reglement-barre">
      <span/>
      <Button type="button" variant={active ? "default" : "outline"} disabled={emission} onClick={onTerminer}>Terminer et fermer</Button>
    </div>
  </div>;
}
