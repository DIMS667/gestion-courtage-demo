import {ArrowRight} from "lucide-react";
import {Skeleton} from "@/components/ui/skeleton";
import {IllustrationAssuranceAgence} from "../icones-assurance-agence";
import {objetAgence, type SourceAgence} from "../services/agence";
import {CATEGORIES_MOTO_AGENCE, categoriesVoitureAgence} from "../services/categories-agence";
import {EnteteEtape} from "./champs";
import type {EtatSaisieAgence} from "./etat";

const DESCRIPTIONS: Record<string, string> = {
  automobile: "Voiture ou moto",
  sante: "Santé et soins médicaux",
  habitation: "Logement et biens",
  voyage: "Déplacements et séjours",
  vie_capitalisation: "Prévoyance et épargne",
  entreprise: "Activité professionnelle",
  caution: "Engagements et marchés",
};

export function EtapeAssurance({etat, produits, lectureSeule, anciensDossiers, onReprendre, onChoisir}: {
  etat: EtatSaisieAgence;
  produits: Record<string, string> | null;
  lectureSeule: boolean;
  anciensDossiers: SourceAgence[];
  onReprendre: (reference: string) => void;
  onChoisir: (assurance: string, produit: string) => void;
}) {
  const verrouille = (valeur: string, actuelle: string) => lectureSeule && valeur !== actuelle;
  return <section className="agency-intake-choice">
    <EnteteEtape titre="Quelle assurance le client souhaite-t-il ?" description="Choisissez l’assurance demandée par le client."/>

    {anciensDossiers.length > 0 && <label className="agency-field saisie-reprise" htmlFor="saisie-reprise">
      <span>Reprendre les informations d’un contrat précédent</span>
      <select id="saisie-reprise" className="agency-select" disabled={lectureSeule} value={etat.source} onChange={e => onReprendre(e.target.value)}>
        <option value="">Nouveau véhicule ou nouvelle assurance</option>
        {anciensDossiers.map(d => <option value={d.reference} key={d.reference}>
          {d.reference} · {d.libelle_produit}{objetAgence(d.donnees.vehicule).immatriculation ? ` · ${String(objetAgence(d.donnees.vehicule).immatriculation)}` : ""}
        </option>)}
      </select>
    </label>}

    <div className="agency-insurance-grid" role="group" aria-label="Assurance à souscrire">
      {produits
        ? Object.entries(produits).filter(([code]) => code !== "moto").map(([code, nom]) =>
          <button type="button" className="agency-insurance-option" key={code} aria-pressed={etat.assurance === code}
            disabled={verrouille(code, etat.assurance)}
            onClick={() => onChoisir(code, code === "automobile" ? (etat.assurance === "automobile" ? etat.produit : "") : code)}>
            <IllustrationAssuranceAgence type={code} className="agency-insurance-illustration"/>
            <span className="agency-choice-copy"><strong>{nom}</strong><small>{DESCRIPTIONS[code]}</small></span>
            <ArrowRight className="agency-insurance-arrow" size={17} aria-hidden="true"/>
          </button>)
        : Array.from({length: 7}, (_, i) => <Skeleton key={i} className="agency-choice-skeleton"/>)}
    </div>

  </section>;
}

export function EtapeTypeVehicule({etat, categories, lectureSeule, onChoisir}: {
  etat: EtatSaisieAgence;
  categories: Record<string, string>;
  lectureSeule: boolean;
  onChoisir: (assurance: string, produit: string) => void;
}) {
  const verrouille = (valeur: string, actuelle: string) => lectureSeule && valeur !== actuelle;
  const vehicules = [
    {produit: "automobile", nom: "Voiture", description: "Voitures et véhicules de transport", categories: categoriesVoitureAgence(categories, etat.vehicule.usage)},
    {produit: "moto", nom: "Moto", description: "Motos, scooters et tricycles", categories: CATEGORIES_MOTO_AGENCE},
  ];
  return <section className="agency-intake-choice">
    <EnteteEtape titre="Quel véhicule faut-il assurer ?" description="Le type de véhicule détermine les catégories, les garanties et les tarifs proposés."/>
    <div className="agency-vehicle-choice-grid">
      {vehicules.map(groupe => <article key={groupe.produit} className="agency-vehicle-option">
        <button type="button" className="agency-vehicle-button" aria-pressed={etat.produit === groupe.produit}
          disabled={verrouille(groupe.produit, etat.produit)} onClick={() => onChoisir("automobile", groupe.produit)}>
          <IllustrationAssuranceAgence type={groupe.produit === "automobile" ? "voiture" : "moto"}/>
          <span className="agency-choice-copy"><strong>{groupe.nom}</strong><small>{groupe.description}</small></span>
          <ArrowRight size={18} aria-hidden="true"/>
        </button>
        <div className="agency-vehicle-guidance">
          <p className="agency-category-caption">Catégories concernées</p>
          <ul className="agency-category-guidance" aria-label={`Catégories ${groupe.nom}`}>
            {Object.entries(groupe.categories).map(([code, libelle]) => <li key={code} aria-label={libelle}>
              <span className="agency-category-code" title={libelle}>{libelle.split(/\s+[—–]\s+/)[0]}</span>
            </li>)}
          </ul>
        </div>
      </article>)}
    </div>
  </section>;
}
