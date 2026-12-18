import {motifRenouvellementImpossible} from "./services/renouvellement";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Ellipsis, Eye, LoaderCircle, RefreshCw, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { ContratAssuranceBackoffice, ResumeDemandeClient } from "./services/api-backoffice";
import type { ClientAgence } from "./services/agence";
import { dateCouranteCameroun } from "./services/dates";
import { dateCourte, etatLigne, referencePolice } from "./souscriptions-agence/etat-ligne";
import "./table-souscriptions-agence.css";

export type LigneAgence = {
  client: ClientAgence;
  dossier?: ResumeDemandeClient;
  contrat?: ContratAssuranceBackoffice;
};

type Props = {
  lignes: LigneAgence[];
  chargement: boolean;
  erreur?: string;
  recherche: string;
  onRecherche: (recherche: string) => void;
  onReessayer: () => void;
  utilisateurId: string;
  repriseEnCours: string | null;
  onConsulter: (reference: string) => void;
  onReprendre: (ligne: LigneAgence, reference: string) => void;
  onNouveauContrat: (ligne: LigneAgence) => void;
  onRenouveler: (ligne: LigneAgence) => void;
  onOuvrirSouscripteur: (ligne: LigneAgence) => void;
};

function ActionsLigne({
  ligne, utilisateurId, repriseEnCours, onConsulter, onReprendre, onNouveauContrat, onRenouveler, aRenouveler, dejaRenouvele,
}: Pick<Props, "utilisateurId" | "repriseEnCours" | "onConsulter" | "onReprendre" | "onNouveauContrat" | "onRenouveler"> & {
  ligne: LigneAgence;
  /** Le contrat arrive à échéance ou est terminé : « Renouveler » devient l'action principale. */
  aRenouveler: boolean;
  dejaRenouvele: boolean;
}) {
  const choixMenu = useRef(false);
  const { client, dossier, contrat } = ligne;
  const nouveau = () => onNouveauContrat(ligne);

  if (!dossier) {
    return (
      <div className="agency-list-actions">
        <Button type="button" size="sm" variant="ghost" className="agency-list-action"
          onClick={nouveau} aria-label={`Souscrire pour ${client.nom_complet}`}>
          Souscrire <ArrowRight aria-hidden="true" />
        </Button>
      </div>
    );
  }

  const consulter = () => onConsulter(dossier.reference);
  // Année de la police : voir services/renouvellement.ts. Une période déjà suivie d'une autre ne se renouvelle plus.
  const emisAuto = contrat?.produit === "automobile" && (contrat.statut === "actif" || contrat.statut === "expire");
  const motifRenouvellement = !emisAuto ? null
    : dejaRenouvele ? "Déjà renouvelé : la période suivante est enregistrée."
    : motifRenouvellementImpossible(contrat, dateCouranteCameroun());
  const renouvelable = emisAuto && motifRenouvellement === null;
  const renouveler = () => onRenouveler(ligne);
  const estResponsable = dossier.responsable?.id === utilisateurId;
  const reprendre = estResponsable && !contrat && !["police_disponible", "finalisee"].includes(dossier.statut);
  const preparer = estResponsable && contrat?.statut === "en_preparation";
  const principaleRenouveler = renouvelable && aRenouveler && !preparer && !reprendre;
  const action = preparer ? "Établir la police" : reprendre ? "Reprendre" : principaleRenouveler ? "Renouveler" : "Consulter";
  const libelle = preparer ? "Établir la police" : reprendre ? "Reprendre la souscription" : principaleRenouveler ? "Renouveler le contrat" : "Consulter le dossier";
  const attente = (reprendre || preparer) && repriseEnCours === dossier.reference;
  // « Nouveau contrat » n'existe plus : une affaire nouvelle part de « Nouvelle souscription ».
  const avecMenu = reprendre || preparer || principaleRenouveler || emisAuto;
  const choisir = (callback: () => void) => {
    choixMenu.current = true;
    callback();
  };

  return (
    <div className="agency-list-actions">
      <Button
        type="button"
        size="sm"
        variant="ghost"
        className="agency-list-action"
        disabled={(reprendre || preparer) && repriseEnCours !== null}
        aria-busy={attente}
        aria-label={`${libelle} ${dossier.reference}`}
        onClick={
          preparer || reprendre ? () => onReprendre(ligne, dossier.reference) : principaleRenouveler ? renouveler : consulter
        }
      >
        {action}
        {attente ? <LoaderCircle className="motion-safe:animate-spin" aria-hidden="true" /> : <ArrowRight aria-hidden="true" />}
      </Button>
      {avecMenu && <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button type="button" variant="ghost" size="icon-sm" className="agency-list-action-menu"
            aria-label={`Autres actions pour ${dossier.reference}`}>
            <Ellipsis aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="agency-list-popup" align="end" sideOffset={6} onCloseAutoFocus={event => {
          if (choixMenu.current) {
            choixMenu.current = false;
            event.preventDefault();
          }
        }}>
          {(reprendre || preparer || principaleRenouveler) && (
            <DropdownMenuItem onSelect={() => choisir(consulter)}><Eye aria-hidden="true" />Consulter le dossier</DropdownMenuItem>
          )}
          {renouvelable && !principaleRenouveler && (
            <DropdownMenuItem onSelect={() => choisir(renouveler)}><RefreshCw aria-hidden="true" />Renouveler le contrat</DropdownMenuItem>
          )}
          {emisAuto && motifRenouvellement && (
            <DropdownMenuItem disabled className="agency-list-popup-inactif">
              <RefreshCw aria-hidden="true" />
              <span>Renouveler le contrat<small>{motifRenouvellement}</small></span>
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>}
    </div>
  );
}

function LignesChargementAgence() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const delai = setTimeout(() => setVisible(true), 180);
    return () => clearTimeout(delai);
  }, []);
  const barre = "h-4 max-w-full bg-slate-200 motion-reduce:animate-none";

  return Array.from({ length: 5 }, (_, index) => (
    <TableRow key={index} aria-hidden="true" className={visible ? undefined : "invisible"}>
      <TableCell className="agency-list-reference"><Skeleton className={`${barre} w-28`} /></TableCell>
      <TableCell className="agency-list-client"><Skeleton className={`${barre} w-36`} /></TableCell>
      <TableCell className="agency-list-produit"><Skeleton className={`${barre} w-32`} /></TableCell>
      <TableCell className="agency-list-responsable"><Skeleton className={`${barre} w-28`} /></TableCell>
      <TableCell className="agency-list-date"><Skeleton className={`${barre} w-20`} /></TableCell>
      <TableCell className="agency-list-echeance"><Skeleton className={`${barre} w-20`} /></TableCell>
      <TableCell className="agency-list-statut"><Skeleton className={`${barre} w-24`} /></TableCell>
      <TableCell className="agency-list-action-cell"><Skeleton className="ml-auto h-8 w-24 bg-slate-200 motion-reduce:animate-none" /></TableCell>
    </TableRow>
  ));
}

export function TableSouscriptionsAgence(props: Props) {
  const { lignes, chargement, erreur, recherche, onRecherche, onReessayer } = props;
  const aujourdhui = dateCouranteCameroun();

  return (
    <section className="agency-list" aria-label="Dossiers de souscription">
      <div className="agency-list-toolbar">
        <label className="agency-list-search">
          <Search aria-hidden="true" />
          <Input
            type="search"
            aria-label="Rechercher une souscription ou un souscripteur"
            value={recherche}
            onChange={event => onRecherche(event.target.value)}
            placeholder="Souscripteur, téléphone, NIU, CNI ou référence…"
          />
        </label>
      </div>
      {erreur && !chargement ? (
        <div role="alert" className="agency-list-error">
          <p>{erreur}</p>
          <Button type="button" variant="outline" size="sm" onClick={onReessayer}>Réessayer</Button>
        </div>
      ) : (
        <div className="table-card agency-list-card" aria-busy={chargement}>
          {chargement && <span role="status" className="sr-only">Chargement des souscriptions</span>}
          <Table role="table" aria-label="Souscriptions en agence">
            <TableHeader role="rowgroup">
              <TableRow role="row">
                <TableHead role="columnheader" scope="col">Dossier</TableHead>
                <TableHead role="columnheader" scope="col">Souscripteur</TableHead>
                <TableHead role="columnheader" scope="col" className="agency-list-produit">Produit</TableHead>
                <TableHead role="columnheader" scope="col" className="agency-list-responsable">Gestionnaire</TableHead>
                <TableHead role="columnheader" scope="col" className="agency-list-date">Créée le</TableHead>
                <TableHead role="columnheader" scope="col" className="agency-list-echeance">Échéance</TableHead>
                <TableHead role="columnheader" scope="col" className="agency-list-statut">Statut</TableHead>
                <TableHead role="columnheader" scope="col" className="agency-list-action-cell">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody role="rowgroup">
              {chargement ? <LignesChargementAgence /> : lignes.map(ligne => {
                const { client, dossier, contrat } = ligne;
                const etat = etatLigne(ligne, aujourdhui);
                const echeance = contrat?.date_expiration;
                const badge = <span className="agency-list-status" data-couleur={etat.couleur}>{etat.libelle}</span>;
                const reference = referencePolice(contrat) || dossier?.reference;
                const produit = dossier?.libelle_produit || contrat?.libelle_produit;
                const creeLe = dossier?.cree_le || client.cree_le;
                const dateCreation = dateCourte(creeLe);
                return (
                  <TableRow key={dossier?.id ?? client.id} role="row" className="agency-list-row-cliquable"
                    onClick={event => {
                      // Un clic sur un bouton, un menu ou un lien de la ligne garde son propre effet.
                      if ((event.target as HTMLElement).closest("button, a, [role=menu], [role=menuitem]")) return;
                      props.onOuvrirSouscripteur(ligne);
                    }}>
                    <TableCell role="cell" className="agency-list-reference">
                      {reference && <span className="agency-list-reference-text">{reference}</span>}
                      <span className="agency-list-statut-mobile">{badge}</span>
                    </TableCell>
                    <TableCell role="cell" className="agency-list-client">
                      <button type="button" className="agency-list-client-lien" onClick={() => props.onOuvrirSouscripteur(ligne)} title="Ouvrir la page du souscripteur"><strong>{client.nom_complet}</strong></button>
                      <small>{[client.numero_telephone, client.nui ? `NIU : ${client.nui}` : client.adresse_email].filter(Boolean).join(" · ")}</small>
                      {produit && <span className="agency-list-produit-mobile">{produit}</span>}
                      {dossier?.responsable && <span className="agency-list-responsable-mobile">Gestionnaire · {dossier.responsable.nom_complet}</span>}
                      {dateCreation && <span className="agency-list-date-mobile">Créée le {dateCreation}</span>}
                      {echeance && <span className="agency-list-echeance-mobile">Échéance le {dateCourte(echeance)}</span>}
                    </TableCell>
                    <TableCell role="cell" className="agency-list-produit">{produit || "—"}</TableCell>
                    <TableCell role="cell" className="agency-list-responsable">{dossier?.responsable?.nom_complet ?? "—"}</TableCell>
                    <TableCell role="cell" className="agency-list-date">
                      {creeLe
                        ? <time dateTime={creeLe.slice(0, 10)}>{dateCreation}</time>
                        : "—"}
                    </TableCell>
                    <TableCell role="cell" className="agency-list-echeance">
                      {echeance ? <time dateTime={echeance}>{dateCourte(echeance)}</time> : "—"}
                    </TableCell>
                    <TableCell role="cell" className="agency-list-statut">
                      {badge}
                      {etat.detail && <small className="agency-list-statut-detail">{etat.detail}</small>}
                    </TableCell>
                    <TableCell role="cell" className="agency-list-action-cell">
                      <ActionsLigne
                        ligne={ligne}
                        utilisateurId={props.utilisateurId}
                        repriseEnCours={props.repriseEnCours}
                        onConsulter={props.onConsulter}
                        onReprendre={props.onReprendre}
                        onNouveauContrat={props.onNouveauContrat}
                        onRenouveler={props.onRenouveler}
                        aRenouveler={etat.libelle === "Expire bientôt" || etat.libelle === "Terminé"}
                        dejaRenouvele={!!contrat?.numero_police && lignes.some(l => l.contrat?.numero_police === contrat.numero_police && l.contrat.date_effet > contrat.date_effet)}
                      />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          {!chargement && lignes.length === 0 && (
            <div className="request-empty-state">
              <strong>{recherche.trim() ? "Aucun résultat" : "Aucune souscription enregistrée"}</strong>
              <span>{recherche.trim() ? "Vérifiez le nom, le numéro ou la référence saisis." : "Les dossiers ouverts en agence apparaîtront ici."}</span>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
