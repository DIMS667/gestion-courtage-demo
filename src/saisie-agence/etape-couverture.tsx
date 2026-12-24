import {AlertTriangle} from "lucide-react";
import {ChampDate} from "../components/champ-date";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {ChoixOuiNon} from "../components/choix-oui-non";
import {montantDta} from "../services/automobile-dta";
import {dateCouranteCameroun} from "../services/dates";
import {dateEcheanceAssurance} from "../services/durees-assurance";
import {FORMULES_IPT, formuleIpt} from "../services/formules-ipt";
import {garantiesMoto} from "../services/garanties-moto";
import {Bloc, EnteteEtape, type ProprietesEtape} from "./champs";
import {estMoto, estMotorise, type MembreSante} from "./etat";
import {BRIS_GLACES_TOUS_RISQUES, REDUCTION_DOMMAGES_MAXIMALE, VALEUR_VEHICULE_MAXIMALE, basculerGarantie, brisGlacesVerrouille, categorieSansTarif, garantiesSansPrix, valeursNecessaires} from "../services/garanties-valeur";
import {ajustementRcConcerne, licenceTransportConcernee, reductionDommagesConcernee, TAUX_MAXIMAL_AJUSTEMENT_RC, valeursVehicule} from "./requete";
import {anneePolice, debutRenouvellement} from "../services/renouvellement";
import type {CouvertureExistante} from "./couverture-existante";

type ChampRisque = {cle: string; label: string; type?: string; requis?: boolean};

export const CHAMPS_RISQUE: Record<string, ChampRisque[]> = {
  voyage: [
    {cle: "destination", label: "Destination", requis: true},
    {cle: "depart", label: "Date de départ", type: "date", requis: true},
    {cle: "retour", label: "Date de retour", type: "date", requis: true},
    {cle: "motif", label: "Motif du voyage"},
  ],
  habitation: [
    {cle: "adresse_risque", label: "Adresse du logement", requis: true},
    {cle: "occupation", label: "Propriétaire / locataire"},
    {cle: "valeur_batiment", label: "Valeur du bâtiment (FCFA)", type: "number"},
    {cle: "valeur_contenu", label: "Valeur du contenu (FCFA)", type: "number"},
  ],
  caution: [
    {cle: "raison_sociale", label: "Raison sociale", requis: true},
    {cle: "rccm", label: "RCCM"},
    {cle: "beneficiaire_caution", label: "Bénéficiaire de la caution", requis: true},
    {cle: "objet_marche", label: "Objet du marché", requis: true},
    {cle: "reference_marche", label: "Référence du marché"},
    {cle: "montant_marche", label: "Montant du marché (FCFA)", type: "number", requis: true},
    {cle: "montant_caution", label: "Montant de la caution (FCFA)", type: "number", requis: true},
  ],
  entreprise: [
    {cle: "raison_sociale", label: "Raison sociale", requis: true},
    {cle: "activite", label: "Activité", requis: true},
    {cle: "rccm", label: "RCCM"},
    {cle: "effectif", label: "Effectif", type: "number"},
    {cle: "adresse_risque", label: "Adresse du risque", requis: true},
  ],
  vie_capitalisation: [
    {cle: "beneficiaire_vie", label: "Bénéficiaire désigné", requis: true},
    {cle: "capital", label: "Capital souhaité (FCFA)", type: "number"},
    {cle: "objectif", label: "Objectif de la couverture"},
  ],
};

export const garantiesDisponibles = (etat: ProprietesEtape["etat"], parametres: ProprietesEtape["parametres"]) =>
  estMoto(etat) ? garantiesMoto : parametres.garanties ?? {};

export const garantiesObligatoires = (etat: ProprietesEtape["etat"]) =>
  estMoto(etat) ? ["responsabilite_civile"] : ["responsabilite_civile", "defense_et_recours"];

export const dureesPossibles = (etat: ProprietesEtape["etat"], parametres: ProprietesEtape["parametres"]) =>
  estMoto(etat) ? [2, 3, 4, 6, 8, 12] : parametres.durees[etat.vehicule.usage] ?? [2, 4, 6, 8, 12];

/** Montant DTA tel qu'il sera ajouté, ou undefined tant que les informations manquent. */
export function dtaPrevue(etat: ProprietesEtape["etat"]): number | undefined {
  if (etat.produit !== "automobile") return undefined;
  if (etat.vignette === "oui") return 0;
  if (etat.vignette !== "non" || !etat.vehicule.puissance_fiscale) return undefined;
  const lt = licenceTransportConcernee(etat);
  if (lt && !etat.vehicule.possede_licence_transport) return undefined;
  return montantDta(etat.vehicule.usage, Number(etat.vehicule.puissance_fiscale), lt ? etat.vehicule.possede_licence_transport === "oui" : null);
}

export function EtapeCouverture({etat, maj, parametres, lectureSeule, apporteurs, couvertureExistante}: ProprietesEtape & {apporteurs: {id: string; code: string; nom: string}[]; couvertureExistante?: CouvertureExistante | null}) {
  const motorise = estMotorise(etat);
  const ancien = etat.renouvellement;
  const renouvellement = !!ancien;
  const champsRisque = CHAMPS_RISQUE[etat.produit] ?? [];
  const obligatoires = garantiesObligatoires(etat);
  const dta = dtaPrevue(etat);
  const valeurs = valeursVehicule(etat);
  const sansTarif = !estMoto(etat) && categorieSansTarif(etat.vehicule.usage);
  const sansPrix = garantiesSansPrix(estMoto(etat) ? [] : etat.garanties, etat.vehicule.usage);
  const requises = valeursNecessaires(estMoto(etat) ? [] : etat.garanties, etat.vehicule.usage);
  const modifierMembre = (index: number, modif: Partial<MembreSante>) =>
    maj(e => ({...e, membres: e.membres.map((m, i) => i === index ? {...m, ...modif} : m)}));

  return <section className="agency-intake-choice">
    <EnteteEtape titre="La couverture" description={motorise ? "Durée, garanties et origine de l’affaire." : "Le risque à assurer, la date d’effet et l’origine de l’affaire."}/>

    {champsRisque.length > 0 && <Bloc titre="Le risque à assurer">
      <div className="agency-native-grid">
        {champsRisque.map(c => <label key={c.cle} htmlFor={`saisie-risque-${c.cle}`} className="agency-field">
          <span>{c.label}{c.requis && <span aria-hidden="true"> *</span>}</span>
          <Input id={`saisie-risque-${c.cle}`} type={c.type ?? "text"} min={c.type === "number" ? 0 : undefined} required={c.requis} readOnly={lectureSeule}
            value={etat.risque[c.cle] ?? ""} onChange={e => maj(etatCourant => ({...etatCourant, risque: {...etatCourant.risque, [c.cle]: e.target.value}}))}/>
        </label>)}
      </div>
    </Bloc>}

    {etat.produit === "sante" && <Bloc titre="Bénéficiaires santé" description="L’assuré est repris comme assuré principal. Ajoutez le conjoint et les enfants à couvrir.">
      {etat.membres.map((m, index) => <div className="agency-family-row" key={m.id}>
        <label className="agency-field">Lien
          <select className="agency-select" value={m.relationship} onChange={e => modifierMembre(index, {relationship: e.target.value as MembreSante["relationship"]})}>
            <option value="spouse">Conjoint</option><option value="child">Enfant</option>
          </select>
        </label>
        <label className="agency-field">Nom<Input required value={m.lastName} onChange={e => modifierMembre(index, {lastName: e.target.value})}/></label>
        <label className="agency-field">Prénoms<Input required value={m.firstNames} onChange={e => modifierMembre(index, {firstNames: e.target.value})}/></label>
        <label className="agency-field">Date de naissance<ChampDate required max={dateCouranteCameroun()} value={m.birthDate} onChange={valeur => modifierMembre(index, {birthDate: valeur})}/></label>
        <Button type="button" variant="outline" onClick={() => maj(e => ({...e, membres: e.membres.filter(x => x.id !== m.id)}))}>Retirer</Button>
      </div>)}
      <Button type="button" variant="outline" className="saisie-espace" onClick={() => maj(e => ({...e, membres: [...e.membres, {id: crypto.randomUUID(), relationship: e.membres.some(x => x.relationship === "spouse") ? "child" : "spouse", firstNames: "", lastName: "", birthDate: ""}]}))}>
        Ajouter un bénéficiaire
      </Button>
    </Bloc>}

    <Bloc titre="Période de couverture">
      <div className="agency-native-grid">
        <label className="agency-field" htmlFor="saisie-date-effet"><span>Date d’effet souhaitée <span aria-hidden="true">*</span></span>
          <ChampDate id="saisie-date-effet" min={ancien ? debutRenouvellement(ancien.date_expiration, dateCouranteCameroun()) : dateCouranteCameroun()}
            max={ancien ? `${anneePolice({numero_police: ancien.numero_police, reference: ancien.contrat_reference, date_effet: ancien.date_expiration})}-12-31` : undefined}
            required readOnly={lectureSeule} value={etat.dateEffet} onChange={valeur => maj({dateEffet: valeur})}
            aria-describedby={renouvellement ? "saisie-renouvellement-aide" : undefined}/>
          {ancien && <small id="saisie-renouvellement-aide">Renouvellement : après l’échéance du {ancien.date_expiration.split("-").reverse().join("/")}, même durée que le contrat d’origine.</small>}
        </label>
        {motorise && <label className="agency-field" htmlFor="saisie-duree"><span>Durée de couverture <span aria-hidden="true">*</span></span>
          {renouvellement
            ? <Input id="saisie-duree" readOnly value={etat.duree ? `${etat.duree} mois` : ""}/>
            : <select id="saisie-duree" className="agency-select" required value={etat.duree} onChange={e => maj({duree: e.target.value})}>
              <option value="">Sélectionner</option>
              {dureesPossibles(etat, parametres).map(n => <option key={n} value={n}>{n} mois</option>)}
            </select>}
        </label>}
        {motorise && <label className="agency-field" htmlFor="saisie-echeance"><span>Date d’échéance</span>
          <ChampDate id="saisie-echeance" readOnly value={dateEcheanceAssurance(etat.dateEffet, Number(etat.duree))} onChange={() => undefined} aria-describedby="saisie-echeance-aide"/>
          <small id="saisie-echeance-aide">Calculée automatiquement, dernier jour couvert inclus.</small>
        </label>}
      </div>
      {couvertureExistante?.deja_assure && <div className="saisie-deja-assure" role="alert">
        <AlertTriangle size={18} aria-hidden="true"/>
        <div>
          <strong>Ce véhicule est déjà assuré sur cette période</strong>
          <p>{couvertureExistante.message}</p>
          {couvertureExistante.premiere_date_possible && !lectureSeule && <Button type="button" size="sm" variant="outline"
            onClick={() => maj({dateEffet: couvertureExistante.premiere_date_possible ?? ""})}>
            Faire commencer le contrat le {new Date(`${couvertureExistante.premiere_date_possible}T00:00:00`).toLocaleDateString("fr-FR")}
          </Button>}
        </div>
      </div>}
    </Bloc>

    {motorise && <Bloc titre="Garanties et vignette">
      <ChoixOuiNon id="saisie-vignette" libelle="Le souscripteur a-t-il déjà sa vignette (DTA) ?" disabled={lectureSeule}
        valeur={etat.vignette === "" ? null : etat.vignette === "oui"} onChange={valeur => maj({vignette: valeur ? "oui" : "non"})}/>
      {dta !== undefined && <p className="agency-info-note">
        DTA à ajouter : <strong>{dta.toLocaleString("fr-FR")} FCFA</strong>.{" "}
        {etat.vignette === "oui" ? "Le souscripteur a déjà sa vignette."
          : licenceTransportConcernee(etat) && etat.vehicule.possede_licence_transport === "non" ? "Le tarif général s’applique en l’absence de licence de transport."
            : "Calculée selon les caractéristiques du véhicule."}
      </p>}
      <fieldset className="agency-guarantees"><legend>Garanties souhaitées</legend>
        {Object.entries(garantiesDisponibles(etat, parametres)).map(([code, libelle]) => {
          const obligatoire = obligatoires.includes(code);
          const incluse = code === BRIS_GLACES_TOUS_RISQUES && !estMoto(etat);
          return <label key={code}>
            <input type="checkbox" checked={etat.garanties.includes(code)} disabled={obligatoire || (incluse && brisGlacesVerrouille(etat.garanties))}
              onChange={e => maj(etatCourant => ({...etatCourant, garanties: basculerGarantie(etatCourant.garanties, code, e.target.checked), ...(code === "ipt" && !e.target.checked ? {formuleIpt: ""} : {})}))}/>
            <span>{libelle}{obligatoire && <small>Obligatoire</small>}{incluse && <small>Inclus avec « Dommages tous accidents »</small>}</span>
          </label>;
        })}
      </fieldset>
      {sansTarif
        ? <p className="agency-info-note" role="status">Pas encore de tarif pour cette catégorie de véhicule : aucune offre automatique ne sortira.</p>
        : sansPrix.length > 0 && <p className="agency-info-note" role="status">
          Pas de prix pour ce véhicule : <strong>{sansPrix.map(code => garantiesDisponibles(etat, parametres)[code] ?? code).join(", ")}</strong>.{" "}
          Aucune offre ne sortira avec {sansPrix.length > 1 ? "ces garanties" : "cette garantie"}.
        </p>}
      {(valeurs.neuve || valeurs.venale || reductionDommagesConcernee(etat)) && <div className="agency-native-grid saisie-espace">
        {valeurs.neuve && <label className="agency-field" htmlFor="saisie-valeur-neuve"><span>Valeur neuve du véhicule (FCFA) {requises.neuve && <span aria-hidden="true">*</span>}</span>
          <Input id="saisie-valeur-neuve" type="number" inputMode="numeric" required={requises.neuve} readOnly={lectureSeule} min={1} max={VALEUR_VEHICULE_MAXIMALE} step={1}
            value={etat.vehicule.valeur_neuve} onChange={e => maj(etatCourant => ({...etatCourant, vehicule: {...etatCourant.vehicule, valeur_neuve: e.target.value}}))}/>
          <small>Prix du véhicule neuf. Sert aux bris de glaces, à la collision et aux dommages.</small>
        </label>}
        {valeurs.venale && <label className="agency-field" htmlFor="saisie-valeur-venale"><span>Valeur vénale du véhicule (FCFA) {requises.venale && <span aria-hidden="true">*</span>}</span>
          <Input id="saisie-valeur-venale" type="number" inputMode="numeric" required={requises.venale} readOnly={lectureSeule} min={1} max={VALEUR_VEHICULE_MAXIMALE} step={1}
            value={etat.vehicule.valeur_estimee} onChange={e => maj(etatCourant => ({...etatCourant, vehicule: {...etatCourant.vehicule, valeur_estimee: e.target.value}}))}/>
          <small>Prix du véhicule aujourd’hui. Sert au vol, à l’incendie et à l’avance sur recours.</small>
        </label>}
        {reductionDommagesConcernee(etat) && <label className="agency-field" htmlFor="saisie-reduction-dommages"><span>Réduction sur les garanties dommages (%)</span>
          <Input id="saisie-reduction-dommages" type="number" inputMode="decimal" readOnly={lectureSeule} min={0} max={REDUCTION_DOMMAGES_MAXIMALE} step={0.01} placeholder="Aucune"
            value={etat.reductionDommages} onChange={e => maj({reductionDommages: e.target.value})}/>
          <small>Maximum {REDUCTION_DOMMAGES_MAXIMALE} %. Ne touche ni la RC, ni l’IPT, ni l’avance sur recours.</small>
        </label>}
      </div>}
      {ajustementRcConcerne(etat) && <div className="agency-native-grid saisie-espace">
        <label className="agency-field" htmlFor="saisie-ajustement-rc"><span>Bonus / malus sur la RC</span>
          <select id="saisie-ajustement-rc" className="agency-select" disabled={lectureSeule} value={etat.ajustementRc.sens}
            onChange={e => maj({ajustementRc: {sens: e.target.value as "" | "bonus" | "malus", taux: e.target.value ? etat.ajustementRc.taux : ""}})}>
            <option value="">Aucun</option>
            <option value="bonus">Bonus — réduction</option>
            <option value="malus">Malus — majoration</option>
          </select>
          <small>S’applique uniquement à la prime RC, avant taxes et frais.</small>
        </label>
        {etat.ajustementRc.sens && <label className="agency-field" htmlFor="saisie-ajustement-rc-taux">
          <span>Taux du {etat.ajustementRc.sens} (%) <span aria-hidden="true">*</span></span>
          <Input id="saisie-ajustement-rc-taux" type="number" inputMode="decimal" required readOnly={lectureSeule}
            min={0.01} max={TAUX_MAXIMAL_AJUSTEMENT_RC[etat.ajustementRc.sens]} step={0.01}
            value={etat.ajustementRc.taux} onChange={e => maj({ajustementRc: {...etat.ajustementRc, taux: e.target.value}})}/>
          <small>{etat.ajustementRc.sens === "bonus" ? "Ex. 10 : la RC baisse de 10 %." : "Ex. 25 : la RC augmente de 25 %."} Maximum {TAUX_MAXIMAL_AJUSTEMENT_RC[etat.ajustementRc.sens]} %.</small>
        </label>}
      </div>}
      {!estMoto(etat) && etat.garanties.includes("ipt") && <div className="agency-native-grid saisie-espace">
        <label className="agency-field" htmlFor="saisie-formule-ipt"><span>Formule de l’IPT <span aria-hidden="true">*</span></span>
          <select id="saisie-formule-ipt" className="agency-select" required disabled={lectureSeule} value={etat.formuleIpt} onChange={e => maj({formuleIpt: e.target.value})}>
            <option value="">Sélectionner la formule</option>
            {FORMULES_IPT.map(f => <option key={f.code} value={f.code}>{f.libelle}</option>)}
          </select>
          {formuleIpt(etat.formuleIpt) && <small>{formuleIpt(etat.formuleIpt)?.capitaux}</small>}
        </label>
      </div>}
    </Bloc>}

    <Bloc titre="Origine de l’affaire">
      <div className="agency-native-grid">
        <label className="agency-field" htmlFor="saisie-apporteur"><span>Origine <span aria-hidden="true">*</span></span>
          <select id="saisie-apporteur" className="agency-select" required value={etat.apporteur} onChange={e => maj({apporteur: e.target.value})}>
            <option value="">Sélectionner</option>
            <option value="direct">Affaire directe</option>
            <option value="apporte">Affaire apportée</option>
            {apporteurs.length > 0 && <optgroup label="Apporteurs enregistrés">
              {apporteurs.map(a => <option value={a.id} key={a.id}>{a.code} — {a.nom}</option>)}
            </optgroup>}
          </select>
        </label>
        {etat.apporteur === "apporte" && <label className="agency-field" htmlFor="saisie-apporteur-nom"><span>Nom de l’apporteur <span aria-hidden="true">*</span></span>
          <Input id="saisie-apporteur-nom" required minLength={2} maxLength={120} readOnly={lectureSeule} value={etat.nomApporteur} onChange={e => maj({nomApporteur: e.target.value})}/>
        </label>}
      </div>
      <label className="agency-field saisie-espace" htmlFor="saisie-notes"><span>Observations du gestionnaire</span>
        <textarea id="saisie-notes" className="agency-select" rows={3} maxLength={5000} readOnly={lectureSeule} value={etat.notes} onChange={e => maj({notes: e.target.value})}/>
      </label>
    </Bloc>
  </section>;
}
