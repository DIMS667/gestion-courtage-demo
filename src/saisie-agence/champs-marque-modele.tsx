import {useState} from "react";
import {Input} from "@/components/ui/input";
import {AUTRE_VEHICULE, marqueConnue, marquesVehicule, modeleConnu, modelesVehicule} from "../services/marques-vehicules";

type Proprietes = {
  moto: boolean;
  marque: string;
  modele: string;
  lectureSeule?: boolean;
  onChange: (valeurs: {marque: string; modele: string}) => void;
};

/** Marque puis modèle : la liste des modèles se charge selon la marque choisie. */
export function ChampsMarqueModele({moto, marque, modele, lectureSeule, onChange}: Proprietes) {
  // « Autre » est choisi explicitement, ou déduit d'une valeur reprise d'un dossier et absente de la liste.
  const [choixAutreMarque, setAutreMarque] = useState(false);
  const [choixAutreModele, setAutreModele] = useState(false);
  const autreMarque = choixAutreMarque || (marque !== "" && !marqueConnue(moto, marque));
  const autreModele = choixAutreModele || (modele !== "" && !modeleConnu(moto, marque, modele));
  const marques = marquesVehicule(moto);
  const modeles = autreMarque ? [] : modelesVehicule(moto, marque);
  // Une marque hors liste n'a pas de modèles connus : le modèle se saisit alors librement.
  const modeleLibre = autreMarque || autreModele;

  const choisirMarque = (valeur: string) => {
    const autre = valeur === AUTRE_VEHICULE;
    setAutreMarque(autre);
    setAutreModele(false);
    onChange({marque: autre ? "" : valeur, modele: ""});
  };

  const choisirModele = (valeur: string) => {
    const autre = valeur === AUTRE_VEHICULE;
    setAutreModele(autre);
    onChange({marque, modele: autre ? "" : valeur});
  };

  return <>
    <label className="agency-field" htmlFor="saisie-vehicule-marque">
      <span>Marque <span aria-hidden="true">*</span></span>
      <select id="saisie-vehicule-marque" className="agency-select" required={!autreMarque} disabled={lectureSeule}
        value={autreMarque ? AUTRE_VEHICULE : marque} onChange={e => choisirMarque(e.target.value)}>
        <option value="">Sélectionner la marque</option>
        {marques.map(m => <option key={m} value={m}>{m}</option>)}
        <option value={AUTRE_VEHICULE}>Autre marque…</option>
      </select>
      {autreMarque && <Input id="saisie-vehicule-marque-autre" aria-label="Marque (autre)" required readOnly={lectureSeule}
        maxLength={100} placeholder="Saisir la marque" value={marque}
        onChange={e => onChange({marque: e.target.value, modele})}/>}
    </label>
    <label className="agency-field" htmlFor="saisie-vehicule-modele">
      <span>Modèle / type <span aria-hidden="true">*</span></span>
      {!autreMarque && <select id="saisie-vehicule-modele" className="agency-select" required={!autreModele}
        disabled={lectureSeule || marque === ""}
        value={autreModele ? AUTRE_VEHICULE : modele} onChange={e => choisirModele(e.target.value)}>
        <option value="">{marque === "" ? "Choisir d’abord la marque" : "Sélectionner le modèle"}</option>
        {modeles.map(m => <option key={m} value={m}>{m}</option>)}
        <option value={AUTRE_VEHICULE}>Autre modèle…</option>
      </select>}
      {modeleLibre && <Input id={autreMarque ? "saisie-vehicule-modele" : "saisie-vehicule-modele-autre"}
        aria-label={autreMarque ? undefined : "Modèle (autre)"} required readOnly={lectureSeule}
        maxLength={100} placeholder="Saisir le modèle" value={modele}
        onChange={e => onChange({marque, modele: e.target.value})}/>}
    </label>
  </>;
}
