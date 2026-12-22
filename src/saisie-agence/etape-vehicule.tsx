import {AlertTriangle} from "lucide-react";
import {Input} from "@/components/ui/input";
import {ChoixOuiNon} from "../components/choix-oui-non";
import type {VehiculeAgence} from "../services/agence";
import {CATEGORIES_MOTO_AGENCE, categoriesVoitureAgence} from "../services/categories-agence";
import {calculerPoidsTotal} from "../services/vehicule-poids";
import {formaterImmatriculation} from "../services/immatriculation";
import {ChampsMarqueModele} from "./champs-marque-modele";
import {ChampDate} from "../components/champ-date";
import {Bloc, ChampsPersonne, EnteteEtape, QuestionChoix, type ProprietesEtape} from "./champs";
import {changerAssure, estMoto, nomComplet, type ChoixAssure} from "./etat";
import {VALEUR_VEHICULE_MAXIMALE} from "../services/garanties-valeur";
import {licenceTransportConcernee} from "./requete";
import type {VehiculeDejaAssure} from "./vehicule-deja-assure";

export function EtapeVehicule({etat, maj, parametres, lectureSeule, onAssureChange, dejaAssure}: ProprietesEtape & {onAssureChange: (avant: ChoixAssure, apres: ChoixAssure) => void; dejaAssure?: VehiculeDejaAssure | null}) {
  const moto = estMoto(etat);
  const v = etat.vehicule;
  const modifier = (cle: keyof VehiculeAgence, valeur: string | boolean) => maj(e => ({...e, vehicule: {...e.vehicule, [cle]: valeur}}));
  const categories = moto ? CATEGORIES_MOTO_AGENCE : categoriesVoitureAgence(parametres.categories, v.usage);
  const places = parametres.places[v.usage];
  const poidsTotal = calculerPoidsTotal(v.charge_utile_kg, v.poids_vide_kg);
  const nomSouscripteur = nomComplet(etat.client);

  const champ = (cle: keyof VehiculeAgence, libelle: string, type = "text", requis = true) => {
    const id = `saisie-vehicule-${cle}`;
    const max = cle === "puissance_fiscale" ? 99
      : cle === "nombre_places" ? 100
        : cle === "cylindree_cm3" ? (moto ? 10000 : 100000)
          : cle === "charge_utile_kg" || cle === "poids_vide_kg" ? 100000
            : cle === "valeur_estimee" || cle === "valeur_neuve" ? VALEUR_VEHICULE_MAXIMALE
            : cle === "date_premiere_mise_circulation" ? new Date().toLocaleDateString("en-CA") : undefined;
    const pattern = cle === "numero_chassis" ? "[A-Z0-9]{17}"
      : cle === "immatriculation" ? (moto ? "[A-Z]{4} [0-9]{3} [A-Z]{2}" : "[A-Z]{2} [0-9]{3} [A-Z]{2}") : undefined;
    const majuscules = cle === "numero_chassis" || cle === "immatriculation";
    // Un renouvellement porte sur le même véhicule : ses identifiants ne changent pas.
    const fige = !!etat.renouvellement && majuscules;
    if (type === "date") {
      return <label className="agency-field" htmlFor={id} key={cle}>
        <span>{libelle}{requis && <span aria-hidden="true"> *</span>}</span>
        <ChampDate id={id} required={requis} readOnly={lectureSeule} max={typeof max === "string" ? max : undefined} value={String(v[cle])} onChange={valeur => modifier(cle, valeur)}/>
      </label>;
    }
    return <label className="agency-field" htmlFor={id} key={cle}>
      <span>{libelle}{requis && <span aria-hidden="true"> *</span>}</span>
      <Input id={id} type={type} required={requis} readOnly={lectureSeule || fige}
        min={type === "number" ? (cle === "charge_utile_kg" ? 0 : 1) : undefined} max={max}
        step={type === "number" ? 1 : undefined} maxLength={cle === "numero_chassis" ? 17 : 100}
        pattern={pattern} title={cle === "immatriculation" ? (moto ? "Format : CEMT 551 EA" : "Format : LT 123 AB") : cle === "numero_chassis" ? "17 lettres ou chiffres" : undefined}
        placeholder={cle === "immatriculation" ? (moto ? "CEMT 551 EA" : "LT 123 AB") : undefined}
        value={String(v[cle])} onChange={e => modifier(cle, cle === "immatriculation" ? formaterImmatriculation(e.target.value)
          : majuscules ? e.target.value.toUpperCase() : e.target.value)}/>
    </label>;
  };

  return <section className="agency-intake-choice">
    <EnteteEtape titre="Le véhicule et son assuré"
      description="Les informations de la carte grise déterminent les tarifs proposés par les compagnies."
      document="carte grise"/>

    <QuestionChoix<ChoixAssure> nom="saisie-assure" disabled={lectureSeule}
      question="Qui est l’assuré ?"
      aide="C’est le titulaire de la carte grise. Il figurera comme assuré sur la police."
      valeur={etat.assure}
      onChange={assure => { onAssureChange(etat.assure, assure); maj(e => changerAssure(e, assure)); }}
      options={[
        {valeur: "souscripteur", titre: "Le souscripteur", description: nomSouscripteur ? `${nomSouscripteur} — la carte grise est à son nom` : "La carte grise est à son nom"},
        {valeur: "autre", titre: "Une autre personne", description: "Saisir le titulaire de la carte grise"},
      ]}/>

    {etat.assure === "autre" && <Bloc titre="Titulaire de la carte grise (assuré)">
      <ChampsPersonne prefixe="saisie-assure" personne={etat.autreAssure} onChange={autreAssure => maj({autreAssure})}
        lectureSeule={lectureSeule} champs={["nom", "prenom", "adresse", "ville"]} obligatoires={["nom", "prenom"]}/>
    </Bloc>}

    <Bloc titre={moto ? "Carte grise de la moto" : "Carte grise du véhicule"}>
      <div className="agency-native-grid">
        <ChampsMarqueModele key={moto ? "moto" : "voiture"} moto={moto} marque={v.marque} modele={v.modele} lectureSeule={lectureSeule}
          onChange={({marque, modele}) => maj(e => ({...e, vehicule: {...e.vehicule, marque, modele}}))}/>
        {champ("immatriculation", "Immatriculation")}
        {champ("date_premiere_mise_circulation", "Première mise en circulation", "date")}
        {champ("numero_chassis", "Numéro de châssis (17 caractères)")}
        {dejaAssure?.deja_assure && <div className="saisie-deja-assure saisie-pleine-largeur" role="alert">
          <AlertTriangle size={18} aria-hidden="true"/>
          <div>
            <strong>{dejaAssure.meme_client ? "Ce véhicule a déjà une police chez nous" : "Ce véhicule est déjà assuré chez nous"}</strong>
            <p>{dejaAssure.message}</p>
          </div>
        </div>}
        <label className="agency-field" htmlFor="saisie-vehicule-energie"><span>Énergie <span aria-hidden="true">*</span></span>
          <select id="saisie-vehicule-energie" className="agency-select" required value={v.energie} onChange={e => modifier("energie", e.target.value)}>
            <option value="">Sélectionner</option>
            <option value="essence">Essence</option>
            <option value={moto ? "electrique" : "diesel"}>{moto ? "Électrique" : "Diesel"}</option>
          </select>
        </label>
        {!moto && champ("puissance_fiscale", "Puissance fiscale (CV)", "number")}
        <label className="agency-field" htmlFor="saisie-vehicule-carrosserie"><span>Carrosserie <span aria-hidden="true">*</span></span>
          <select id="saisie-vehicule-carrosserie" className="agency-select" required value={v.carrosserie} onChange={e => modifier("carrosserie", e.target.value)}>
            <option value="">Sélectionner</option>
            {(parametres.carrosseries?.[moto ? "moto" : "voiture"] ?? []).map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        {champ("cylindree_cm3", "Cylindrée (cm³)", "number", moto)}
        {champ("charge_utile_kg", "Charge utile (kg)", "number", false)}
        {champ("poids_vide_kg", "Poids à vide (kg)", "number", false)}
        <label className="agency-field" htmlFor="saisie-vehicule-poids-total"><span>Poids total (kg)</span>
          <Input id="saisie-vehicule-poids-total" type="number" readOnly value={poidsTotal ?? ""} placeholder="Calcul automatique"/>
          <small>Poids à vide + charge utile</small>
        </label>
        {champ("valeur_estimee", "Valeur vénale (FCFA)", "number", false)}
        {!moto && champ("valeur_neuve", "Valeur neuve (FCFA)", "number", false)}
      </div>
    </Bloc>

    <Bloc titre="Usage du véhicule" description="La catégorie et le nombre de places fixent la grille tarifaire applicable.">
      <div className="agency-native-grid">
        <label className="agency-field" htmlFor="saisie-vehicule-usage"><span>Catégorie / usage <span aria-hidden="true">*</span></span>
          <select id="saisie-vehicule-usage" className="agency-select" required value={v.usage}
            onChange={e => maj(etatCourant => ({...etatCourant, duree: "", vehicule: {...etatCourant.vehicule, usage: e.target.value, nombre_places: "", possede_licence_transport: ""}}))}>
            <option value="">Sélectionner</option>
            {Object.entries(categories).map(([code, libelle]) => <option key={code} value={code}>{libelle}</option>)}
          </select>
        </label>
        {!moto && places
          ? <label className="agency-field" htmlFor="saisie-vehicule-nombre_places"><span>Places, chauffeur compris <span aria-hidden="true">*</span></span>
            <select id="saisie-vehicule-nombre_places" className="agency-select" required value={v.nombre_places} onChange={e => modifier("nombre_places", e.target.value)}>
              <option value="">Sélectionner</option>
              {places.map(p => <option value={p} key={p}>{p} places</option>)}
            </select>
          </label>
          : champ("nombre_places", "Places, chauffeur compris", "number")}
        {!moto && <label className="agency-field" htmlFor="saisie-vehicule-zone"><span>Zone de circulation <span aria-hidden="true">*</span></span>
          <select id="saisie-vehicule-zone" className="agency-select" required value={v.zone_circulation_principale} onChange={e => modifier("zone_circulation_principale", e.target.value)}>
            <option value="">Sélectionner</option>
            {["A", "B", "C"].map(z => <option key={z}>{z}</option>)}
          </select>
        </label>}
      </div>
      {licenceTransportConcernee(etat) && <div className="saisie-espace">
        <ChoixOuiNon id="saisie-vehicule-lt" libelle="Le véhicule possède-t-il une licence de transport (LT) ?" disabled={lectureSeule}
          valeur={v.possede_licence_transport === "" ? null : v.possede_licence_transport === "oui"}
          onChange={valeur => modifier("possede_licence_transport", valeur ? "oui" : "non")}/>
      </div>}
      <div className="agency-inline-options">
        <label><input type="checkbox" checked={v.possede_remorque} onChange={e => modifier("possede_remorque", e.target.checked)}/> Présence d’une remorque</label>
        <label><input type="checkbox" checked={v.transporte_matieres_inflammables} onChange={e => modifier("transporte_matieres_inflammables", e.target.checked)}/> Transport de matières inflammables</label>
      </div>
    </Bloc>
  </section>;
}
