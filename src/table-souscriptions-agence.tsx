import { useEffect, useRef, useState } from "react";
import { ArrowRight, Ellipsis, Eye, FilePlus2, LoaderCircle, Search } from "lucide-react";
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
  onPreparerPolice: (contrat: ContratAssuranceBackoffice) => void;
  onNouveauContrat: (ligne: LigneAgence) => void;
};

const etapesSouscription: Record<ResumeDemandeClient["statut"], string> = {
  nouvelle: "Souscription en cours",
  en_analyse: "Souscription en cours",
  propositions_disponibles: "Offre à choisir",
  offre_selectionnee: "Règlement à saisir",
  documents_requis: "Pièces à compléter",
  paiement_en_attente: "Règlement en attente",
  contrat_en_preparation: "À préparer",
  police_disponible: "Émise",
  finalisee: "Souscription clôturée",
};

function etatDossier({ dossier, contrat }: LigneAgence) {
  if (contrat?.statut === "actif") return { libelle: "Émise", couleur: "vert" };
  if (contrat?.statut === "expire") return { libelle: "Police expirée", couleur: "gris" };
  if (contrat?.statut === "en_preparation") return { libelle: "À préparer", couleur: "bleu" };
  if (dossier) {
    return {
      libelle: etapesSouscription[dossier.statut],
      couleur: dossier.statut === "police_disponible" ? "vert" : dossier.statut === "finalisee" ? "gris" : "bleu",
    };
  }
  return { libelle: "Fiche client", couleur: "gris" };
}

function ActionsLigne({
  ligne, utilisateurId, repriseEnCours, onConsulter, onReprendre, onPreparerPolice, onNouveauContrat,
}: Pick<Props, "utilisateurId" | "repriseEnCours" | "onConsulter" | "onReprendre" | "onPreparerPolice" | "onNouveauContrat"> & {
  ligne: LigneAgence;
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
  const estResponsable = dossier.responsable?.id === utilisateurId;
  const reprendre = estResponsable && !contrat && !["police_disponible", "finalisee"].includes(dossier.statut);
  const preparer = estResponsable && contrat?.statut === "en_preparation" ? contrat : null;
  const action = preparer ? "Préparer" : reprendre ? "Reprendre" : "Consulter";
  const libelle = preparer ? "Préparer la police" : reprendre ? "Reprendre la souscription" : "Consulter le dossier";
  const attente = reprendre && repriseEnCours === dossier.reference;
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
        disabled={reprendre && repriseEnCours !== null}
        aria-busy={attente}
        aria-label={`${libelle} ${dossier.reference}`}
        onClick={
          preparer ? () => onPreparerPolice(preparer) : reprendre ? () => onReprendre(ligne, dossier.reference) : consulter
        }
      >
        {action}
        {attente ? <LoaderCircle className="motion-safe:animate-spin" aria-hidden="true" /> : <ArrowRight aria-hidden="true" />}
      </Button>
      <DropdownMenu modal={false}>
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
          {(reprendre || preparer) && (
            <DropdownMenuItem onSelect={() => choisir(consulter)}><Eye aria-hidden="true" />Consulter le dossier</DropdownMenuItem>
          )}
          <DropdownMenuItem onSelect={() => choisir(nouveau)}><FilePlus2 aria-hidden="true" />Nouveau contrat</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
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
      <TableCell className="agency-list-action-cell"><Skeleton className="ml-auto h-8 w-24 bg-slate-200 motion-reduce:animate-none" /></TableCell>
    </TableRow>
  ));
}

export function TableSouscriptionsAgence(props: Props) {
  const { lignes, chargement, erreur, recherche, onRecherche, onReessayer } = props;

  return (
    <section className="agency-list" aria-label="Dossiers de souscription">
      <div className="agency-list-toolbar">
        <label className="agency-list-search">
          <Search aria-hidden="true" />
          <Input
            type="search"
            aria-label="Rechercher une souscription ou un client"
            value={recherche}
            onChange={event => onRecherche(event.target.value)}
            placeholder="Client, téléphone, NIU, CNI ou référence…"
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
                <TableHead role="columnheader" scope="col">Client</TableHead>
                <TableHead role="columnheader" scope="col" className="agency-list-produit">Produit</TableHead>
                <TableHead role="columnheader" scope="col" className="agency-list-responsable">Gestionnaire</TableHead>
                <TableHead role="columnheader" scope="col" className="agency-list-date">Créée le</TableHead>
                <TableHead role="columnheader" scope="col" className="agency-list-action-cell">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody role="rowgroup">
              {chargement ? <LignesChargementAgence /> : lignes.map(ligne => {
                const { client, dossier, contrat } = ligne;
                const etat = etatDossier(ligne);
                const reference = contrat?.numero_police || contrat?.reference || dossier?.reference;
                const produit = dossier?.libelle_produit || contrat?.libelle_produit;
                const creeLe = dossier?.cree_le || client.cree_le;
                const dateCreation = creeLe ? new Date(`${creeLe.slice(0, 10)}T12:00:00`).toLocaleDateString("fr-FR") : "";
                return (
                  <TableRow key={dossier?.id ?? client.id} role="row">
                    <TableCell role="cell" className="agency-list-reference">
                      {reference && <span className="agency-list-reference-text">{reference}</span>}
                      <span className="agency-list-status" data-couleur={etat.couleur}>{etat.libelle}</span>
                    </TableCell>
                    <TableCell role="cell" className="agency-list-client">
                      <strong>{client.nom_complet}</strong>
                      <small>{[client.numero_telephone, client.nui ? `NIU : ${client.nui}` : client.adresse_email].filter(Boolean).join(" · ")}</small>
                      {produit && <span className="agency-list-produit-mobile">{produit}</span>}
                      {dossier?.responsable && <span className="agency-list-responsable-mobile">Gestionnaire · {dossier.responsable.nom_complet}</span>}
                      {dateCreation && <span className="agency-list-date-mobile">Créée le {dateCreation}</span>}
                    </TableCell>
                    <TableCell role="cell" className="agency-list-produit">{produit || "—"}</TableCell>
                    <TableCell role="cell" className="agency-list-responsable">{dossier?.responsable?.nom_complet ?? "—"}</TableCell>
                    <TableCell role="cell" className="agency-list-date">
                      {creeLe
                        ? <time dateTime={creeLe.slice(0, 10)}>{dateCreation}</time>
                        : "—"}
                    </TableCell>
                    <TableCell role="cell" className="agency-list-action-cell">
                      <ActionsLigne
                        ligne={ligne}
                        utilisateurId={props.utilisateurId}
                        repriseEnCours={props.repriseEnCours}
                        onConsulter={props.onConsulter}
                        onReprendre={props.onReprendre}
                        onPreparerPolice={props.onPreparerPolice}
                        onNouveauContrat={props.onNouveauContrat}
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
