import {Bike, Building2, Car, Check, HeartPulse, House, Landmark, Plane, ShieldCheck, WalletCards, type LucideIcon} from "lucide-react";
import {Skeleton} from "@/components/ui/skeleton";
import type {RoleConducteurAgence} from "./services/agence";

export type EtapeInformationsAgence = "assurance" | "vehicule" | "personnes" | "saisie";
export type ProgressionInformationsAgence = {assurance: boolean; vehicule: boolean; personnes: boolean; motorise: boolean};

const ASSURANCES: Record<string, {icone: LucideIcon; description: string}> = {
  automobile: {icone: Car, description: "Voiture ou moto"},
  sante: {icone: HeartPulse, description: "Santé et soins médicaux"},
  habitation: {icone: House, description: "Logement et biens"},
  voyage: {icone: Plane, description: "Déplacements et séjours"},
  vie_capitalisation: {icone: WalletCards, description: "Prévoyance et épargne"},
  entreprise: {icone: Building2, description: "Activité professionnelle"},
  caution: {icone: Landmark, description: "Engagements et marchés"},
};

function CarteChoix({groupe, valeur, titre, description, selectionne, icone: Icone, disabled, onChoisir}: {
  groupe: string; valeur: string; titre: string; description?: string; selectionne: boolean;
  icone?: LucideIcon; disabled?: boolean; onChoisir: () => void;
}) {
  const id = `${groupe}-${valeur}`;
  return <label className={`agency-choice-card${Icone ? " agency-choice-icon-card" : ""}`}>
    <input type="radio" className="sr-only" name={groupe} value={valeur} checked={selectionne} disabled={disabled} onChange={onChoisir} aria-labelledby={`${id}-titre`} aria-describedby={description ? `${id}-description` : undefined}/>
    {Icone && <span className="agency-choice-icon"><Icone aria-hidden="true"/></span>}
    <span className="agency-choice-copy"><strong id={`${id}-titre`}>{titre}</strong>{description && <small id={`${id}-description`}>{description}</small>}</span>
    <span className="agency-choice-check" aria-hidden="true">{selectionne && <Check size={14}/>}</span>
  </label>;
}

export function ChoixAssuranceAgence({produits, valeur, disabled, onChange}: {produits: Record<string, string> | null; valeur: string; disabled: boolean; onChange: (valeur: string) => void}) {
  return <section className="agency-intake-choice"><div className="agency-step-heading"><h2>Quelle assurance souhaitez-vous souscrire ?</h2><p>Choisissez l’assurance pour le client présent en agence.</p></div>
    <fieldset className="agency-choice-fieldset" disabled={disabled}><legend className="sr-only">Assurance à souscrire</legend><div className="agency-insurance-grid">
      {produits ? Object.entries(produits).filter(([code]) => code !== "moto").map(([code, nom]) => <CarteChoix key={code} groupe="agence-assurance" valeur={code} titre={nom} description={ASSURANCES[code]?.description} icone={ASSURANCES[code]?.icone ?? ShieldCheck} selectionne={valeur === code} onChoisir={() => onChange(code)}/>) : Array.from({length: 7}, (_, i) => <Skeleton key={i} className="agency-choice-skeleton"/>) }
    </div></fieldset>
  </section>;
}

export function ChoixVehiculeAgence({valeur, disabled, onChange}: {valeur: string; disabled: boolean; onChange: (valeur: string) => void}) {
  return <section className="agency-intake-choice"><div className="agency-step-heading"><h2>Quel véhicule souhaitez-vous assurer ?</h2><p>Le formulaire et les garanties seront adaptés au véhicule choisi.</p></div>
    <fieldset className="agency-choice-fieldset" disabled={disabled}><legend className="sr-only">Type de véhicule</legend><div className="agency-vehicle-choice-grid">
      <CarteChoix groupe="agence-type-vehicule" valeur="automobile" titre="Voiture" description="Voiture, utilitaire ou véhicule de transport" icone={Car} selectionne={valeur === "automobile"} onChoisir={() => onChange("automobile")}/>
      <CarteChoix groupe="agence-type-vehicule" valeur="moto" titre="Moto" description="Moto, scooter ou tricycle" icone={Bike} selectionne={valeur === "moto"} onChoisir={() => onChange("moto")}/>
    </div></fieldset>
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
  return <section className="agency-intake-choice"><div className="agency-step-heading"><h2>Personnes concernées</h2><p>{motorise ? "Précisez à qui appartient le véhicule et qui le conduit pour afficher les fiches à remplir." : "Précisez qui sera assuré pour afficher les fiches à remplir."}</p></div>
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
