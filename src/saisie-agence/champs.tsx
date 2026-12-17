// Briques communes des écrans de saisie en agence.
import type {ReactNode} from "react";
import {Check, FileText} from "lucide-react";
import {Input} from "@/components/ui/input";
import {MetierSelect} from "../components/metier-select";
import {ChampDate} from "../components/champ-date";
import type {ParametresAgence, PersonneAgence} from "../services/agence";
import type {EtatSaisieAgence} from "./etat";

export type MiseAJour = (modif: Partial<EtatSaisieAgence> | ((etat: EtatSaisieAgence) => EtatSaisieAgence)) => void;

export type ProprietesEtape = {
  etat: EtatSaisieAgence;
  maj: MiseAJour;
  parametres: ParametresAgence;
  lectureSeule: boolean;
};

export function EnteteEtape({titre, description, document}: {titre: string; description: string; document?: string}) {
  return <div className="agency-step-heading">
    <h2 tabIndex={-1}>{titre}</h2>
    <p>{description}</p>
    {document && <p className="saisie-document"><FileText size={15} aria-hidden="true"/>Document à demander au client : <strong>{document}</strong></p>}
  </div>;
}

export function Bloc({titre, description, children}: {titre: string; description?: string; children: ReactNode}) {
  return <section className="agency-intake-section saisie-bloc">
    <h3>{titre}</h3>
    {description && <p>{description}</p>}
    {children}
  </section>;
}

export type OptionChoix<T extends string> = {valeur: T; titre: string; description?: string};

/** Une question, une réponse : cartes radio accessibles au clavier. */
export function QuestionChoix<T extends string>({nom, question, aide, valeur, options, onChange, disabled}: {
  nom: string;
  question: string;
  aide?: string;
  valeur: T;
  options: OptionChoix<T>[];
  onChange: (valeur: T) => void;
  disabled?: boolean;
}) {
  return <fieldset className="saisie-question" disabled={disabled}>
    <legend>{question}</legend>
    {aide && <p className="agency-choice-hint">{aide}</p>}
    <div className="agency-role-choice-grid">
      {options.map(option => {
        const id = `${nom}-${option.valeur}`;
        const choisi = valeur === option.valeur;
        return <label className="agency-choice-card" key={option.valeur}>
          <input type="radio" className="sr-only" name={nom} value={option.valeur} checked={choisi} onChange={() => onChange(option.valeur)} aria-labelledby={`${id}-titre`} aria-describedby={option.description ? `${id}-description` : undefined}/>
          <span className="agency-choice-copy">
            <strong id={`${id}-titre`}>{option.titre}</strong>
            {option.description && <small id={`${id}-description`}>{option.description}</small>}
          </span>
          <span className="agency-choice-check" aria-hidden="true">{choisi && <Check size={14}/>}</span>
        </label>;
      })}
    </div>
  </fieldset>;
}

type ClePersonne = keyof PersonneAgence;

const LIBELLES: Record<ClePersonne, string> = {
  civilite: "Civilité",
  nom: "Nom",
  prenom: "Prénoms",
  date_naissance: "Date de naissance",
  lieu_naissance: "Lieu de naissance",
  telephone: "Téléphone",
  adresse_email: "Adresse e-mail",
  adresse: "Adresse",
  ville: "Ville",
  profession: "Profession",
  nui: "NIU",
  numero_cni: "Numéro de CNI",
  cni_delivree_le: "CNI délivrée le",
  cni_valide_jusqu_au: "CNI valable jusqu’au",
  cni_delivree_a: "Lieu de délivrance de la CNI",
  numero_permis: "Numéro du permis",
  categorie_permis: "Catégorie du permis",
  permis_delivre_le: "Permis obtenu le",
  permis_valide_jusqu_au: "Permis valable jusqu’au",
};

const TYPES: Partial<Record<ClePersonne, string>> = {
  date_naissance: "date",
  cni_delivree_le: "date",
  cni_valide_jusqu_au: "date",
  permis_delivre_le: "date",
  permis_valide_jusqu_au: "date",
  telephone: "tel",
  adresse_email: "email",
};

const DATES_PASSEES = new Set<ClePersonne>(["date_naissance", "cni_delivree_le", "permis_delivre_le"]);

function longueurMaximale(cle: ClePersonne): number {
  if (cle === "adresse") return 255;
  if (cle === "adresse_email") return 320;
  if (cle === "nui") return 40;
  if (cle === "numero_cni" || cle === "numero_permis") return 80;
  if (cle === "nom" || cle === "prenom") return 100;
  return 120;
}

export const CHAMPS_CNI: ClePersonne[] = ["numero_cni", "cni_delivree_le", "cni_valide_jusqu_au", "cni_delivree_a"];
export const CHAMPS_PERMIS: ClePersonne[] = ["numero_permis", "categorie_permis", "permis_delivre_le", "permis_valide_jusqu_au"];

/** Affiche les champs demandés d'une personne, dans l'ordre donné. */
export function ChampsPersonne({prefixe, personne, onChange, champs, obligatoires = [], moto = false, lectureSeule = false}: {
  prefixe: string;
  personne: PersonneAgence;
  onChange: (personne: PersonneAgence) => void;
  champs: ClePersonne[];
  obligatoires?: ClePersonne[];
  moto?: boolean;
  lectureSeule?: boolean;
}) {
  const modifier = (cle: ClePersonne, valeur: string) => onChange({...personne, [cle]: valeur});
  const aujourdHui = new Date().toLocaleDateString("en-CA");
  return <div className="agency-native-grid">
    {champs.map(cle => {
      const id = `${prefixe}-${cle}`;
      const requis = obligatoires.includes(cle);
      const libelle = <span>{LIBELLES[cle]}{requis && <span aria-hidden="true"> *</span>}</span>;
      if (cle === "civilite") {
        return <label className="agency-field" htmlFor={id} key={cle}>{libelle}
          <select id={id} className="agency-select" required={requis} value={personne.civilite} onChange={e => modifier("civilite", e.target.value)}>
            <option value="">Sélectionner</option><option>Monsieur</option><option>Madame</option>
          </select>
        </label>;
      }
      if (cle === "profession") {
        return <div className="agency-field" key={cle}>
          <label htmlFor={id}>{libelle}</label>
          <MetierSelect id={id} value={personne.profession} onChange={metier => modifier("profession", metier.libelle)} required={requis} disabled={lectureSeule}/>
        </div>;
      }
      if (cle === "categorie_permis") {
        return <label className="agency-field" htmlFor={id} key={cle}>{libelle}
          <select id={id} className="agency-select" required={requis && !moto} disabled={moto} value={moto ? "A" : personne.categorie_permis} onChange={e => modifier("categorie_permis", e.target.value)}>
            {!moto && <option value="">Sélectionner</option>}
            {(moto ? ["A"] : ["B", "C", "D", "E", "F", "G"]).map(c => <option key={c} value={c}>Catégorie {c}</option>)}
          </select>
          {moto && <small>Catégorie A pour une moto.</small>}
        </label>;
      }
      if (TYPES[cle] === "date") {
        return <label className="agency-field" htmlFor={id} key={cle}>{libelle}
          <ChampDate id={id} required={requis} readOnly={lectureSeule} value={personne[cle]}
            max={DATES_PASSEES.has(cle) ? aujourdHui : undefined} onChange={valeur => modifier(cle, valeur)}/>
        </label>;
      }
      return <label className="agency-field" htmlFor={id} key={cle}>{libelle}
        <Input id={id} type={TYPES[cle] ?? "text"} required={requis} readOnly={lectureSeule}
          value={personne[cle]} max={DATES_PASSEES.has(cle) ? aujourdHui : undefined}
          maxLength={longueurMaximale(cle)} onChange={e => modifier(cle, e.target.value)}/>
      </label>;
    })}
  </div>;
}
