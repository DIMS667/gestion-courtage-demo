import {ArrowRight, Check} from "lucide-react";
import {Skeleton} from "@/components/ui/skeleton";
import type {RoleConducteurAgence} from "./services/agence";
import {CATEGORIES_MOTO_AGENCE} from "./services/categories-agence";
import {IllustrationAssuranceAgence} from "./icones-assurance-agence";

export type EtapeInformationsAgence = "assurance" | "vehicule" | "personnes" | "saisie";
export type ProgressionInformationsAgence = {assurance: boolean; vehicule: boolean; personnes: boolean; motorise: boolean};

const DESCRIPTIONS: Record<string, string> = {
  automobile: "Voiture ou moto",
  sante: "Santé et soins médicaux",
  habitation: "Logement et biens",
  voyage: "Déplacements et séjours",
  vie_capitalisation: "Prévoyance et épargne",
  entreprise: "Activité professionnelle",
  caution: "Engagements et marchés",
};

function CarteChoix({groupe, valeur, titre, description, selectionne, disabled, onChoisir}: {
  groupe: string; valeur: string; titre: string; description?: string; selectionne: boolean;
  disabled?: boolean; onChoisir: () => void;
}) {
  const id = `${groupe}-${valeur}`;
  return <label className="agency-choice-card">
    <input type="radio" className="sr-only" name={groupe} value={valeur} checked={selectionne} disabled={disabled} onChange={onChoisir} aria-labelledby={`${id}-titre`} aria-describedby={description ? `${id}-description` : undefined}/>
    <span className="agency-choice-copy"><strong id={`${id}-titre`}>{titre}</strong>{description && <small id={`${id}-description`}>{description}</small>}</span>
    <span className="agency-choice-check" aria-hidden="true">{selectionne && <Check size={14}/>}</span>
  </label>;
}

export function ChoixAssuranceAgence({produits, valeur, disabled, lectureSeule, onChange}: {produits: Record<string, string> | null; valeur: string; disabled: boolean; lectureSeule: boolean; onChange: (valeur: string) => void}) {
  return <section className="agency-intake-choice"><div className="agency-step-heading"><h2 tabIndex={-1}>Quelle assurance souhaitez-vous souscrire ?</h2><p>Sélectionnez une assurance pour poursuivre la souscription.</p></div>
    <div className="agency-insurance-grid" role="group" aria-label="Assurance à souscrire">
      {produits ? Object.entries(produits).filter(([code]) => code !== "moto").map(([code, nom]) => <button type="button" className="agency-insurance-option" key={code} aria-label={nom} aria-pressed={valeur === code} disabled={disabled || (lectureSeule && valeur !== code)} onClick={() => onChange(code)}>
        <IllustrationAssuranceAgence type={code} className="agency-insurance-illustration"/>
        <span className="agency-choice-copy"><strong>{nom}</strong><small>{DESCRIPTIONS[code]}</small></span>
        <ArrowRight className="agency-insurance-arrow" size={17} aria-hidden="true"/>
      </button>) : Array.from({length: 7}, (_, i) => <Skeleton key={i} className="agency-choice-skeleton"/>) }
    </div>
  </section>;
}

export function ChoixVehiculeAgence({valeur, categoriesVoiture, disabled, lectureSeule, onChange}: {valeur: string; categoriesVoiture: Record<string, string>; disabled: boolean; lectureSeule: boolean; onChange: (produit: string) => void}) {
  return <section className="agency-intake-choice"><div className="agency-step-heading"><h2 tabIndex={-1}>Quel véhicule souhaitez-vous assurer ?</h2><p>Choisissez le type de véhicule. Les catégories sont indiquées pour vous guider.</p></div>
    <div className="agency-vehicle-choice-grid">{[
      {produit: "automobile", nom: "Voiture", description: "Voitures et véhicules de transport", categories: categoriesVoiture},
      {produit: "moto", nom: "Moto", description: "Motos, scooters et tricycles", categories: CATEGORIES_MOTO_AGENCE},
    ].map(groupe => <article key={groupe.produit} className="agency-vehicle-option">
      <button type="button" className="agency-vehicle-button" aria-label={groupe.nom} aria-pressed={valeur === groupe.produit} disabled={disabled || (lectureSeule && valeur !== groupe.produit)} onClick={() => onChange(groupe.produit)}>
        <IllustrationAssuranceAgence type={groupe.produit === "automobile" ? "voiture" : "moto"}/>
        <span className="agency-choice-copy"><strong>{groupe.nom}</strong><small>{groupe.description}</small></span><ArrowRight size={18} aria-hidden="true"/>
      </button>
      <div className="agency-vehicle-guidance"><p className="agency-category-caption">Catégories concernées</p><ul className="agency-category-guidance" aria-label={`Catégories ${groupe.nom}`}>{Object.entries(groupe.categories).map(([code, libelle]) => <li key={code} aria-label={libelle}><span className="agency-category-code" title={libelle}>{libelle.split(/\s+[—–]\s+/)[0]}</span></li>)}</ul></div>
    </article>)}</div>
  </section>;
}

export function PersonnesConcerneesAgence({motorise, assure, chauffeur, disabled, onAssure, onChauffeur}: {
  motorise: boolean; assure: "souscripteur" | "autre" | null; chauffeur: RoleConducteurAgence | null;
  disabled: boolean; onAssure: (valeur: "souscripteur" | "autre") => void; onChauffeur: (valeur: RoleConducteurAgence) => void;
}) {
  const pret = assure !== null && (!motorise || chauffeur !== null);
  const personnes: {titre: string; pieces: string[]}[] = [];
  if (pret) {
    personnes.push({titre: ["Souscripteur", ...(assure === "souscripteur" ? ["assuré"] : []), ...(motorise && chauffeur === "souscripteur" ? ["chauffeur"] : [])].join(" · "), pieces: ["CNI", ...(motorise && assure === "souscripteur" ? ["carte grise"] : []), ...(motorise && chauffeur === "souscripteur" ? ["permis"] : [])]});
    if (assure === "autre") personnes.push({titre: motorise ? chauffeur === "assure" ? "Propriétaire et chauffeur" : "Propriétaire du véhicule" : "Personne assurée", pieces: motorise ? ["Carte grise", ...(chauffeur === "assure" ? ["permis"] : [])] : ["Identité de la personne assurée"]});
    if (motorise && chauffeur === "autre") personnes.push({titre: "Autre chauffeur", pieces: ["Permis"]});
  }
  return <section className="agency-intake-choice"><div className="agency-step-heading"><h2 tabIndex={-1}>Personnes concernées</h2><p>{motorise ? "Précisez à qui appartient le véhicule et qui le conduit pour afficher les fiches à remplir." : "Précisez qui sera assuré pour afficher les fiches à remplir."}</p></div>
    <fieldset className="agency-choice-fieldset" disabled={disabled}><legend>{motorise ? "À qui appartient le véhicule ?" : "Qui sera assuré ?"}</legend><p className="agency-choice-hint">{motorise ? "La personne indiquée sur la carte grise." : "Le souscripteur est la personne qui souscrit l’assurance."}</p><div className="agency-role-choice-grid">
      <CarteChoix groupe="agence-proprietaire" valeur="souscripteur" titre={motorise ? "Au souscripteur" : "Le souscripteur"} description={motorise ? "Il assure son propre véhicule." : "Il souscrit pour lui-même."} selectionne={assure === "souscripteur"} onChoisir={() => onAssure("souscripteur")}/>
      <CarteChoix groupe="agence-proprietaire" valeur="autre" titre={motorise ? "À une autre personne" : "Une autre personne"} description={motorise ? "Il assure le véhicule de quelqu’un d’autre." : "Il souscrit pour quelqu’un d’autre."} selectionne={assure === "autre"} onChoisir={() => onAssure("autre")}/>
    </div></fieldset>
    {motorise && assure !== null && <fieldset className="agency-choice-fieldset" disabled={disabled}><legend>Qui conduit habituellement le véhicule ?</legend><div className="agency-role-choice-grid">
      <CarteChoix groupe="agence-chauffeur" valeur="souscripteur" titre="Le souscripteur" selectionne={chauffeur === "souscripteur"} onChoisir={() => onChauffeur("souscripteur")}/>
      {assure === "autre" && <CarteChoix groupe="agence-chauffeur" valeur="assure" titre="Le propriétaire du véhicule" description="La personne indiquée sur la carte grise." selectionne={chauffeur === "assure"} onChoisir={() => onChauffeur("assure")}/>}
      <CarteChoix groupe="agence-chauffeur" valeur="autre" titre="Un autre chauffeur" selectionne={chauffeur === "autre"} onChoisir={() => onChauffeur("autre")}/>
    </div></fieldset>}
    {pret && <section className="agency-people-preview" aria-live="polite"><h3>{personnes.length} personne{personnes.length > 1 ? "s" : ""} à renseigner</h3><p>Une fiche par personne, avec les documents correspondant à ses rôles.</p><ul>{personnes.map(p => <li key={p.titre}><strong>{p.titre}</strong><span>{p.pieces.join(" · ")}</span></li>)}</ul></section>}
  </section>;
}
