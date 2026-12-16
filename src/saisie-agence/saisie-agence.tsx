// Saisie d'une souscription en agence : un écran par document remis par le client,
// un résumé toujours visible, un récapitulatif avant l'enregistrement.
import {useCallback, useEffect, useRef, useState, type FormEvent} from "react";
import {ArrowLeft, ArrowRight, Check, History, LoaderCircle, RefreshCw} from "lucide-react";
import {Button} from "@/components/ui/button";
import {Skeleton} from "@/components/ui/skeleton";
import {appelerAgence, type ClientAgence, type ContexteAgence, type ParametresAgence, type RenouvellementAgence} from "../services/agence";
import {dateCouranteCameroun} from "../services/dates";
import {appelerSaisie, ErreurApi, type DetailDemandeClient} from "../services/api-backoffice";
import {messageValidationAgence} from "../services/erreurs-validation-api";
import {dateEcheanceAssurance} from "../services/durees-assurance";
import type {MiseAJour} from "./champs";
import {
  TITRES_ETAPES,
  appliquerRenouvellement,
  choisirProduit,
  estMoto,
  estMotorise,
  etapesSaisie,
  choisirClientExistant,
  validationsApresChoix,
  etatDepuisClient,
  etatDepuisDossier,
  etatVide,
  nomComplet,
  personneConductrice,
  type ChoixAssure,
  type EtapeSaisie,
  type EtatSaisieAgence,
} from "./etat";
import {construireRequete, controlerEtape, premiereEtapeIncorrecte} from "./requete";
import {EtapeAssurance, EtapeTypeVehicule} from "./etape-assurance";
import {EtapeClient} from "./etape-client";
import {EtapeVehicule} from "./etape-vehicule";
import {EtapeConducteur} from "./etape-conducteur";
import {EtapeAssure} from "./etape-assure";
import {EtapeCouverture} from "./etape-couverture";
import {useCouvertureExistante} from "./couverture-existante";
import {useVehiculeDejaAssure} from "./vehicule-deja-assure";
import {EtapeRecapitulatif} from "./etape-recapitulatif";
import "./saisie-agence.css";

type Apporteur = {id: string; code: string; nom: string};
type Brouillon = {etat: EtatSaisieAgence; etape: EtapeSaisie; enregistre_le: string};

/** Libellé et message de chaque champ incomplet de l'écran, pour les afficher en clair. */
function champsInvalides(formulaire: HTMLFormElement): string[] {
  const messages = new Set<string>();
  for (const element of Array.from(formulaire.elements)) {
    if (!(element instanceof HTMLInputElement || element instanceof HTMLSelectElement || element instanceof HTMLTextAreaElement)) continue;
    if (element.validity.valid) continue;
    const libelle = (element.labels?.[0]?.querySelector("span")?.textContent ?? element.labels?.[0]?.textContent ?? "")
      .replace("*", "").trim();
    messages.add(libelle ? `${libelle} : ${element.validity.valueMissing ? "à renseigner" : element.validationMessage}` : element.validationMessage);
  }
  return [...messages];
}

const cleBrouillon = (client?: ClientAgence) => `followup-backoffice:saisie-agence:${client?.id ?? "nouveau"}`;

function lireBrouillon(cle: string): Brouillon | null {
  try {
    const brut = window.sessionStorage.getItem(cle);
    const valeur = brut ? JSON.parse(brut) as Brouillon : null;
    return valeur?.etat && valeur.etape ? valeur : null;
  } catch {
    return null;
  }
}

function oublierBrouillon(cle: string) {
  try { window.sessionStorage.removeItem(cle); } catch { /* stockage indisponible : rien à effacer */ }
}

const dateCourte = (valeur: string) => /^\d{4}-\d{2}-\d{2}$/.test(valeur) ? new Date(`${valeur}T12:00:00`).toLocaleDateString("fr-FR") : "";

/** Une ligne de résumé par étape, affichée dans la colonne de gauche. */
function resume(etape: EtapeSaisie, etat: EtatSaisieAgence, parametres: ParametresAgence | null): string {
  const motorise = estMotorise(etat);
  switch (etape) {
    case "assurance":
      return etat.assurance ? parametres?.produits[etat.assurance] ?? etat.assurance : "";
    case "typeVehicule":
      return motorise && etat.produit ? (estMoto(etat) ? "Moto" : "Voiture") : "";
    case "client":
      return nomComplet(etat.client);
    case "vehicule":
      return [etat.vehicule.immatriculation, etat.assure === "autre" ? `assuré : ${nomComplet(etat.autreAssure) || "autre personne"}` : ""].filter(Boolean).join(" · ");
    case "conducteur":
      return etat.conducteur === "souscripteur" ? "Le souscripteur" : nomComplet(personneConductrice(etat)) || (etat.conducteur === "assure" ? "L’assuré" : "Autre personne");
    case "assure":
      return etat.assure === "souscripteur" ? "Le souscripteur" : nomComplet(etat.autreAssure) || "Autre personne";
    case "couverture": {
      const echeance = motorise && etat.duree ? dateCourte(dateEcheanceAssurance(etat.dateEffet, Number(etat.duree))) : "";
      return [dateCourte(etat.dateEffet), echeance && `au ${echeance}`].filter(Boolean).join(" ");
    }
    default:
      return "";
  }
}

export function SaisieAgence({actif, clientInitial, referenceSource, renouvellement, dossierInitial, revisionCourante, lectureSeule = false, onEnregistre, onOccupation, onModifie}: {
  /** La saisie est visible (les autres phases de la souscription la masquent sans la démonter). */
  actif: boolean;
  clientInitial?: ClientAgence;
  referenceSource?: string;
  /** Contrat émis à renouveler : la saisie reprend son dossier (référence dans referenceSource). */
  renouvellement?: RenouvellementAgence;
  dossierInitial?: DetailDemandeClient;
  revisionCourante?: string;
  lectureSeule?: boolean;
  onEnregistre: (detail: DetailDemandeClient, modifie: boolean) => void;
  onOccupation: (occupe: boolean) => void;
  onModifie: (modifie: boolean) => void;
}) {
  const [etat, setEtat] = useState<EtatSaisieAgence>(() =>
    dossierInitial ? etatDepuisDossier(dossierInitial) : clientInitial ? etatDepuisClient(clientInitial) : etatVide());
  const [etape, setEtape] = useState<EtapeSaisie>(dossierInitial ? "recapitulatif" : "assurance");
  const [validees, setValidees] = useState<Set<EtapeSaisie>>(() => new Set(dossierInitial ? etapesSaisie(etatDepuisDossier(dossierInitial)) : []));
  const [parametres, setParametres] = useState<ParametresAgence | null>(null);
  const [apporteurs, setApporteurs] = useState<Apporteur[]>([]);
  const [contextePret, setContextePret] = useState(!clientInitial || !!dossierInitial);
  const [erreurChargement, setErreurChargement] = useState("");
  const [version, setVersion] = useState(0);
  const [erreurs, setErreurs] = useState<string[]>([]);
  const [envoi, setEnvoi] = useState(false);
  const [enregistrement, setEnregistrement] = useState<DetailDemandeClient | null>(dossierInitial ?? null);
  const [modifie, setModifie] = useState(false);
  const [identifiantSaisie] = useState(() => crypto.randomUUID());
  const cle = cleBrouillon(clientInitial);
  const [brouillon, setBrouillon] = useState<Brouillon | null>(() => dossierInitial ? null : lireBrouillon(cle));
  const formulaire = useRef<HTMLFormElement>(null);
  const zoneErreurs = useRef<HTMLDivElement>(null);
  const envoiEnCours = useRef(false);

  const etapes = etapesSaisie(etat);
  const index = Math.max(0, etapes.indexOf(etape));
  const etapeCourante = etapes[index];
  const suivante = etapes[index + 1];
  const precedente = index > 0 ? etapes[index - 1] : undefined;

  const marquerModifie = useCallback(() => {
    setModifie(true);
    onModifie(true);
  }, [onModifie]);

  const maj: MiseAJour = useCallback(modif => {
    setEtat(courant => typeof modif === "function" ? modif(courant) : {...courant, ...modif});
    marquerModifie();
  }, [marquerModifie]);

  // Paramètres de l'agence (produits, catégories, garanties) et apporteurs enregistrés.
  useEffect(() => {
    let vivant = true;
    Promise.all([appelerAgence<ParametresAgence>("/parametres"), appelerSaisie<Apporteur[]>("/apporteurs")])
      .then(([p, a]) => { if (vivant) { setParametres(p); setApporteurs(a); } })
      .catch(cause => { if (vivant) setErreurChargement(cause instanceof Error ? cause.message : String(cause)); });
    return () => { vivant = false; };
  }, [version]);

  // Client déjà connu : sa fiche et ses anciens contrats, dont un peut être repris.
  useEffect(() => {
    if (!clientInitial || dossierInitial) return;
    let vivant = true;
    appelerAgence<ContexteAgence>(`/clients/${clientInitial.id}`).then(c => {
      if (!vivant) return;
      // Seul un renouvellement reprend l'ancien dossier ; une affaire nouvelle ne reprend que la fiche du client.
      const ancien = renouvellement ? c.dossiers.find(d => d.reference === referenceSource) : undefined;
      if (renouvellement && !ancien) {
        setErreurChargement("Le dossier du contrat à renouveler est introuvable pour ce client.");
        return;
      }
      // Rien n'est encore saisi : la saisie et le brouillon n'apparaissent qu'une fois ce contexte prêt.
      setEtat(courant => {
        const avecFiche = choisirClientExistant(courant, c.client);
        return renouvellement && ancien ? appliquerRenouvellement(avecFiche, ancien, renouvellement, dateCouranteCameroun()) : avecFiche;
      });
      // Renouvellement : l'assurance et le type de véhicule sont connus, on commence au souscripteur.
      if (renouvellement) {
        setValidees(new Set(["assurance", "typeVehicule"]));
        setEtape("client");
      }
      setContextePret(true);
    }).catch(cause => { if (vivant) setErreurChargement(cause instanceof Error ? cause.message : String(cause)); });
    return () => { vivant = false; };
  }, [clientInitial, referenceSource, renouvellement, dossierInitial, version]);

  // Brouillon gardé dans l'onglet tant que la souscription n'est pas enregistrée.
  useEffect(() => {
    if (enregistrement || !modifie || brouillon) return;
    try {
      window.sessionStorage.setItem(cle, JSON.stringify({etat, etape, enregistre_le: new Date().toISOString()} satisfies Brouillon));
    } catch { /* stockage plein ou indisponible : la saisie continue sans brouillon */ }
  }, [etat, etape, modifie, enregistrement, brouillon, cle]);

  // À chaque écran : retour en haut et focus sur le titre, pour le clavier et les lecteurs d'écran.
  useEffect(() => {
    if (!actif) return;
    const conteneur = formulaire.current;
    conteneur?.closest(".agency-wizard-body")?.scrollTo({top: 0});
    const image = requestAnimationFrame(() => conteneur?.querySelector<HTMLElement>(".agency-step-heading h2")?.focus({preventScroll: true}));
    return () => cancelAnimationFrame(image);
  }, [etapeCourante, actif]);

  useEffect(() => { onOccupation(envoi); }, [envoi, onOccupation]);

  const couvertureExistante = useCouvertureExistante(etat, enregistrement?.reference);
  const vehiculeDejaAssure = useVehiculeDejaAssure(etat, enregistrement?.client.id ?? etat.clientExistant?.id, enregistrement?.reference);

  const montrerErreurs = (liste: string[]) => {
    setErreurs(liste);
    if (liste.length) requestAnimationFrame(() => zoneErreurs.current?.focus());
  };

  /** Contrôle l'écran affiché : champs obligatoires du navigateur puis règles métier. */
  const etapeValide = (): boolean => {
    if (lectureSeule) return true;
    if (formulaire.current && !formulaire.current.checkValidity()) {
      // Les champs incomplets sont listés dans le cadre rouge : la bulle du navigateur seule passe inaperçue.
      setErreurs(champsInvalides(formulaire.current));
      formulaire.current.reportValidity();
      return false;
    }
    const liste = controlerEtape(etat, etapeCourante);
    if (etapeCourante === "couverture" && couvertureExistante?.deja_assure && couvertureExistante.message) liste.push(couvertureExistante.message);
    if (etapeCourante === "vehicule" && vehiculeDejaAssure?.deja_assure && vehiculeDejaAssure.message) liste.push(vehiculeDejaAssure.message);
    montrerErreurs(liste);
    return liste.length === 0;
  };

  const accessible = (cible: EtapeSaisie) => {
    const position = etapes.indexOf(cible);
    return position <= index || etapes.slice(0, position).every(e => e === etapeCourante || validees.has(e));
  };

  const aller = (cible: EtapeSaisie) => {
    const position = etapes.indexOf(cible);
    if (position < 0 || cible === etapeCourante || !accessible(cible)) return;
    if (position > index) {
      if (!etapeValide()) return;
      setValidees(v => new Set(v).add(etapeCourante));
    } else if (!lectureSeule && formulaire.current && !formulaire.current.checkValidity()) {
      // On peut revenir en arrière à tout moment ; l'écran incomplet devra être revu.
      setValidees(v => { const copie = new Set(v); copie.delete(etapeCourante); return copie; });
    }
    setErreurs([]);
    setEtape(cible);
  };

  const choisir = (assurance: string, produit: string) => {
    if (envoi) return;
    const change = assurance !== etat.assurance || produit !== etat.produit;
    if ((lectureSeule || etat.renouvellement) && change) return;
    if (change) {
      maj(courant => choisirProduit(courant, assurance, produit));
      // Les écrans déjà passés avant celui-ci restent validés ; ceux d'après sont à revoir.
      setValidees(v => validationsApresChoix(v, etapesSaisie({assurance}), etapeCourante));
    }
    // Assurance auto : on passe au choix voiture / moto ; sinon, directement au souscripteur.
    const depuisAssurance = etapeCourante === "assurance";
    if (!depuisAssurance && !produit) return;
    setValidees(v => new Set(v).add(etapeCourante));
    setErreurs([]);
    setEtape(depuisAssurance && assurance === "automobile" ? "typeVehicule" : "client");
  };

  const changementAssure = (avant: ChoixAssure, apres: ChoixAssure) => {
    // Le conducteur « assuré » disparaît si l'assuré redevient le souscripteur : l'écran Conducteur est à revoir.
    if (avant === "autre" && apres === "souscripteur" && etat.conducteur === "assure") {
      setValidees(v => { const copie = new Set(v); copie.delete("conducteur"); return copie; });
    }
  };

  const enregistrer = async () => {
    if (envoiEnCours.current || !parametres) return;
    if (enregistrement && (!modifie || lectureSeule)) {
      onEnregistre(enregistrement, false);
      return;
    }
    const probleme = premiereEtapeIncorrecte(etat, etapes);
    if (probleme) {
      setEtape(probleme.etape);
      montrerErreurs(probleme.erreurs);
      return;
    }
    envoiEnCours.current = true;
    setEnvoi(true);
    setErreurs([]);
    try {
      const corps = construireRequete(etat, {
        identifiantSaisie,
        clientAgenceId: enregistrement?.client.id ?? etat.clientExistant?.id ?? null,
        modifieLeAttendu: enregistrement ? revisionCourante ?? enregistrement.modifie_le : undefined,
      });
      const chemin = enregistrement ? `/souscriptions/${encodeURIComponent(enregistrement.reference)}` : "/souscriptions";
      const detail = await appelerAgence<DetailDemandeClient>(chemin, enregistrement ? "PATCH" : "POST", corps);
      oublierBrouillon(cle);
      setEnregistrement(detail);
      setModifie(false);
      onModifie(false);
      onEnregistre(detail, true);
    } catch (cause) {
      montrerErreurs([cause instanceof ErreurApi && cause.statut === 422 && cause.details.length
        ? messageValidationAgence(cause.details)
        : cause instanceof Error ? cause.message : "L’enregistrement a échoué."]);
    } finally {
      envoiEnCours.current = false;
      setEnvoi(false);
    }
  };

  const soumettre = (evenement: FormEvent<HTMLFormElement>) => {
    evenement.preventDefault();
    if (etapeCourante === "recapitulatif") void enregistrer();
    else if (suivante) aller(suivante);
  };

  const reprendreBrouillon = () => {
    if (!brouillon) return;
    const etapesBrouillon = etapesSaisie(brouillon.etat);
    const position = Math.max(0, etapesBrouillon.indexOf(brouillon.etape));
    setEtat(brouillon.etat);
    setValidees(new Set(etapesBrouillon.slice(0, position)));
    setEtape(etapesBrouillon[position]);
    setBrouillon(null);
    marquerModifie();
  };

  const ignorerBrouillon = () => {
    oublierBrouillon(cle);
    setBrouillon(null);
  };

  const pret = !!parametres && contextePret;
  const choixFait = etapeCourante === "assurance" ? !!etat.assurance : etapeCourante === "typeVehicule" ? !!etat.produit : true;
  const proprietes = parametres ? {etat, maj, parametres, lectureSeule} : null;
  const libelleEnregistrer = lectureSeule || (enregistrement && !modifie) ? "Continuer vers les offres"
    : enregistrement ? "Enregistrer les modifications et voir les offres" : "Enregistrer et voir les offres";

  return <form ref={formulaire} className="saisie-agence" onSubmit={soumettre} noValidate aria-busy={envoi}>
    <nav className="saisie-sommaire" aria-label="Étapes de la saisie">
      <p className="saisie-sommaire-titre">Étape {index + 1} sur {etapes.length}</p>
      <ol>
        {etapes.map((e, position) => {
          const faite = validees.has(e) && e !== etapeCourante;
          const texte = resume(e, etat, parametres);
          return <li key={e}>
            <button type="button" onClick={() => aller(e)} disabled={!accessible(e) || envoi}
              aria-current={e === etapeCourante ? "step" : undefined} className={faite ? "est-faite" : undefined}>
              <span className="saisie-sommaire-puce" aria-hidden="true">{faite ? <Check size={13}/> : position + 1}</span>
              <span className="saisie-sommaire-texte"><strong>{TITRES_ETAPES[e]}</strong>{texte && <small>{texte}</small>}</span>
            </button>
          </li>;
        })}
      </ol>
    </nav>

    <div className="saisie-contenu">
      {etat.renouvellement && <div className="saisie-renouvellement" role="note">
        <RefreshCw size={18} aria-hidden="true"/>
        <p>
          <strong>Renouvellement du contrat {etat.renouvellement.numero_police || etat.renouvellement.contrat_reference}</strong>
          Même véhicule, chez {etat.renouvellement.assureur}. L’ancien contrat couvre jusqu’au {new Date(`${etat.renouvellement.date_expiration}T12:00:00`).toLocaleDateString("fr-FR")} : vérifiez les informations reprises, notamment le permis du conducteur.
        </p>
      </div>}

      {lectureSeule && <p className="agency-info-note saisie-note-haut">Un paiement ou un contrat est enregistré : ces informations sont consultables et verrouillées.</p>}

      {brouillon && pret && !lectureSeule && <div className="saisie-brouillon" role="status">
        <History size={18} aria-hidden="true"/>
        <p>Une saisie non enregistrée du {new Date(brouillon.enregistre_le).toLocaleString("fr-FR", {dateStyle: "short", timeStyle: "short"})} a été retrouvée{nomComplet(brouillon.etat.client) ? ` (${nomComplet(brouillon.etat.client)})` : ""}.</p>
        <div>
          <Button type="button" size="sm" onClick={reprendreBrouillon}>Reprendre cette saisie</Button>
          <Button type="button" size="sm" variant="outline" onClick={ignorerBrouillon}>Recommencer</Button>
        </div>
      </div>}

      {erreurChargement && <div role="alert" className="agency-form-error">
        <strong>Chargement impossible</strong><p>{erreurChargement}</p>
        <Button type="button" variant="outline" onClick={() => { setErreurChargement(""); setVersion(v => v + 1); }}>Réessayer</Button>
      </div>}

      {erreurs.length > 0 && <div ref={zoneErreurs} role="alert" tabIndex={-1} className="agency-form-error">
        <strong>À vérifier avant de continuer</strong>
        <ul className="saisie-erreurs">{erreurs.map(message => <li key={message} className="whitespace-pre-line">{message}</li>)}</ul>
      </div>}

      <fieldset className="agency-form-sections" disabled={envoi}>
        {etapeCourante === "assurance" && <EtapeAssurance etat={etat} produits={pret ? parametres.produits : null}
          lectureSeule={lectureSeule || !!etat.renouvellement} onChoisir={choisir}/>}
        {proprietes && etapeCourante === "typeVehicule" && <EtapeTypeVehicule etat={etat} categories={proprietes.parametres.categories} lectureSeule={lectureSeule} onChoisir={choisir}/>}
        {etapeCourante !== "assurance" && !proprietes && <div className="grid gap-4" aria-label="Chargement"><Skeleton className="h-10 w-64"/><Skeleton className="h-48 w-full"/><Skeleton className="h-48 w-full"/></div>}
        {proprietes && <fieldset className="agency-form-sections" disabled={lectureSeule}>
          {etapeCourante === "client" && <EtapeClient {...proprietes} recherchable={!enregistrement && !etat.renouvellement}/>}
          {etapeCourante === "vehicule" && <EtapeVehicule {...proprietes} onAssureChange={changementAssure} dejaAssure={vehiculeDejaAssure}/>}
          {etapeCourante === "conducteur" && <EtapeConducteur {...proprietes}/>}
          {etapeCourante === "assure" && <EtapeAssure {...proprietes}/>}
          {etapeCourante === "couverture" && <EtapeCouverture {...proprietes} apporteurs={apporteurs} couvertureExistante={couvertureExistante}/>}
        </fieldset>}
        {proprietes && etapeCourante === "recapitulatif" && <EtapeRecapitulatif {...proprietes} apporteurs={apporteurs} onModifier={aller}/>}
      </fieldset>

      <div className="saisie-navigation">
        {precedente
          ? <Button type="button" variant="outline" disabled={envoi} onClick={() => aller(precedente)}><ArrowLeft/>{TITRES_ETAPES[precedente]}</Button>
          : <span/>}
        {etapeCourante === "recapitulatif"
          ? <Button type="submit" disabled={envoi || !parametres}>{envoi ? <LoaderCircle className="animate-spin"/> : <ArrowRight/>}{libelleEnregistrer}</Button>
          : suivante && choixFait
            ? <Button type="submit" disabled={envoi || !pret}>Suivant : {TITRES_ETAPES[suivante].toLocaleLowerCase("fr")}<ArrowRight/></Button>
            : null}
      </div>
    </div>
  </form>;
}
