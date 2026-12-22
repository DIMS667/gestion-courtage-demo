import type {ReactNode} from "react";
import {Pencil} from "lucide-react";
import {Button} from "@/components/ui/button";
import type {PersonneAgence} from "../services/agence";
import {CATEGORIES_MOTO_AGENCE, categoriesVoitureAgence} from "../services/categories-agence";
import {dateEcheanceAssurance} from "../services/durees-assurance";
import {EnteteEtape, type ProprietesEtape} from "./champs";
import {estMoto, estMotorise, nomComplet, personneConductrice, type EtapeSaisie} from "./etat";
import {formuleIpt} from "../services/formules-ipt";
import {valeursNecessaires} from "../services/garanties-valeur";
import {reductionDommagesConcernee} from "./requete";
import {CHAMPS_RISQUE, dtaPrevue, garantiesDisponibles} from "./etape-couverture";

const dateFr = (valeur: string) => /^\d{4}-\d{2}-\d{2}$/.test(valeur)
  ? new Date(`${valeur}T12:00:00`).toLocaleDateString("fr-FR")
  : "";

function Ligne({libelle, valeur}: {libelle: string; valeur: ReactNode}) {
  return <div><dt>{libelle}</dt><dd>{valeur || <span className="saisie-vide">Non renseigné</span>}</dd></div>;
}

function Section({titre, etape, onModifier, lectureSeule, children}: {titre: string; etape: EtapeSaisie; onModifier: (etape: EtapeSaisie) => void; lectureSeule: boolean; children: ReactNode}) {
  return <section className="saisie-recap-section">
    <header>
      <h3>{titre}</h3>
      <Button type="button" variant="ghost" size="sm" onClick={() => onModifier(etape)}>
        <Pencil aria-hidden="true"/>{lectureSeule ? "Voir" : "Modifier"}<span className="sr-only"> : {titre}</span>
      </Button>
    </header>
    <dl>{children}</dl>
  </section>;
}

const permis = (p: PersonneAgence, moto: boolean) =>
  p.numero_permis ? `${p.numero_permis} · catégorie ${moto ? "A" : p.categorie_permis}` : "";

export function EtapeRecapitulatif({etat, parametres, lectureSeule, apporteurs, onModifier}: ProprietesEtape & {
  apporteurs: {id: string; code: string; nom: string}[];
  onModifier: (etape: EtapeSaisie) => void;
}) {
  const motorise = estMotorise(etat);
  const moto = estMoto(etat);
  const v = etat.vehicule;
  const categories = moto ? CATEGORIES_MOTO_AGENCE : categoriesVoitureAgence(parametres.categories, v.usage);
  const garanties = garantiesDisponibles(etat, parametres);
  const conducteur = personneConductrice(etat);
  const valeurs = valeursNecessaires(moto ? [] : etat.garanties, v.usage);
  const dta = dtaPrevue(etat);
  const apporteur = etat.apporteur === "direct" ? "Affaire directe"
    : etat.apporteur === "apporte" ? `Apportée par ${etat.nomApporteur}`
      : apporteurs.find(a => a.id === etat.apporteur)?.nom ?? "";
  const section = {onModifier, lectureSeule};

  return <section className="agency-intake-choice">
    <EnteteEtape titre="Récapitulatif" description="Relisez ces informations avec le client avant d’enregistrer. Les offres des compagnies seront calculées à partir d’elles."/>
    <div className="saisie-recap">
      <Section titre="Assurance" etape="assurance" {...section}>
        <Ligne libelle="Produit" valeur={parametres.produits[etat.assurance] ?? etat.assurance}/>
        {motorise && <Ligne libelle="Véhicule" valeur={<>{moto ? "Moto" : "Voiture"} <button type="button" className="saisie-lien" onClick={() => onModifier("typeVehicule")}>{lectureSeule ? "Voir" : "Changer"}</button></>}/>}
        {etat.source && <Ligne libelle="Informations reprises de" valeur={etat.source}/>}
      </Section>

      <Section titre="Souscripteur" etape="client" {...section}>
        <Ligne libelle="Nom" valeur={[etat.client.civilite, nomComplet(etat.client)].filter(Boolean).join(" ")}/>
        <Ligne libelle="Né(e) le" valeur={[dateFr(etat.client.date_naissance), etat.client.lieu_naissance].filter(Boolean).join(" à ")}/>
        <Ligne libelle="Téléphone" valeur={etat.client.telephone}/>
        <Ligne libelle="E-mail" valeur={etat.client.adresse_email}/>
        <Ligne libelle="NIU" valeur={etat.client.nui}/>
        <Ligne libelle="CNI" valeur={etat.client.numero_cni}/>
      </Section>

      {motorise
        ? <Section titre="Véhicule et assuré" etape="vehicule" {...section}>
          <Ligne libelle="Assuré" valeur={etat.assure === "autre" ? nomComplet(etat.autreAssure) : "Le souscripteur"}/>
          <Ligne libelle="Véhicule" valeur={[v.marque, v.modele].filter(Boolean).join(" ")}/>
          <Ligne libelle="Immatriculation" valeur={v.immatriculation}/>
          <Ligne libelle="Catégorie" valeur={categories[v.usage] ?? v.usage}/>
          {!moto && <Ligne libelle="Puissance" valeur={v.puissance_fiscale ? `${v.puissance_fiscale} CV` : ""}/>}
          <Ligne libelle="Places" valeur={v.nombre_places}/>
        </Section>
        : <Section titre="Assuré" etape="assure" {...section}>
          <Ligne libelle="Assuré" valeur={etat.assure === "autre" ? nomComplet(etat.autreAssure) : "Le souscripteur"}/>
          {etat.assure === "autre" && <Ligne libelle="Né(e) le" valeur={dateFr(etat.autreAssure.date_naissance)}/>}
        </Section>}

      {motorise && <Section titre="Conducteur" etape="conducteur" {...section}>
        <Ligne libelle="Conducteur" valeur={etat.conducteur === "souscripteur" ? `Le souscripteur (${nomComplet(etat.client)})` : etat.conducteur === "assure" ? `L’assuré (${nomComplet(etat.autreAssure)})` : nomComplet(conducteur)}/>
        <Ligne libelle="Métier" valeur={conducteur.profession}/>
        <Ligne libelle="Permis" valeur={permis(conducteur, moto)}/>
      </Section>}

      <Section titre="Couverture" etape="couverture" {...section}>
        {(CHAMPS_RISQUE[etat.produit] ?? []).filter(c => etat.risque[c.cle]).map(c => <Ligne key={c.cle} libelle={c.label} valeur={etat.risque[c.cle]}/>)}
        {etat.produit === "sante" && <Ligne libelle="Bénéficiaires" valeur={etat.membres.length ? etat.membres.map(m => `${m.lastName} ${m.firstNames}`).join(", ") : "Assuré principal seul"}/>}
        <Ligne libelle="Date d’effet" valeur={dateFr(etat.dateEffet)}/>
        {motorise && <Ligne libelle="Durée" valeur={etat.duree ? `${etat.duree} mois, jusqu’au ${dateFr(dateEcheanceAssurance(etat.dateEffet, Number(etat.duree)))}` : ""}/>}
        {motorise && <Ligne libelle="Garanties" valeur={etat.garanties.map(g => garanties[g] ?? g).join(" · ")}/>}
        {valeurs.neuve && <Ligne libelle="Valeur neuve" valeur={v.valeur_neuve ? `${Number(v.valeur_neuve).toLocaleString("fr-FR")} FCFA` : ""}/>}
        {valeurs.venale && <Ligne libelle="Valeur vénale" valeur={v.valeur_estimee ? `${Number(v.valeur_estimee).toLocaleString("fr-FR")} FCFA` : ""}/>}
        {reductionDommagesConcernee(etat) && Number(etat.reductionDommages) > 0 && <Ligne libelle="Réduction sur les garanties dommages" valeur={`${etat.reductionDommages} %`}/>}
        {etat.renouvellement && etat.ajustementRc.sens && <Ligne libelle="Bonus / malus sur la RC" valeur={`${etat.ajustementRc.sens === "bonus" ? "Bonus" : "Malus"} de ${etat.ajustementRc.taux} %`}/>}
        {motorise && etat.produit !== "moto" && etat.garanties.includes("ipt") && <Ligne libelle="Formule de l’IPT" valeur={formuleIpt(etat.formuleIpt)?.libelle ?? "À choisir"}/>}
        {motorise && <Ligne libelle="Vignette (DTA)" valeur={etat.vignette === "oui" ? "Déjà acquittée" : dta !== undefined ? `${dta.toLocaleString("fr-FR")} FCFA à ajouter` : etat.vignette === "non" ? "À ajouter" : ""}/>}
        <Ligne libelle="Origine" valeur={apporteur}/>
        {etat.notes && <Ligne libelle="Observations" valeur={etat.notes}/>}
      </Section>
    </div>
  </section>;
}
