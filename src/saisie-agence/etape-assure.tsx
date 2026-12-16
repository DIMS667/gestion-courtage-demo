import {Bloc, ChampsPersonne, EnteteEtape, QuestionChoix, type ProprietesEtape} from "./champs";
import {changerAssure, nomComplet, type ChoixAssure} from "./etat";

/** Assurances sans véhicule : une seule question, « Qui est l'assuré ? ». */
export function EtapeAssure({etat, maj, lectureSeule}: ProprietesEtape) {
  const nomSouscripteur = nomComplet(etat.client);
  return <section className="agency-intake-choice">
    <EnteteEtape titre="L’assuré" description="La personne couverte par le contrat."/>
    <QuestionChoix<ChoixAssure> nom="saisie-assure-general" disabled={lectureSeule}
      question="Qui est l’assuré ?" valeur={etat.assure}
      onChange={assure => maj(e => changerAssure(e, assure))}
      options={[
        {valeur: "souscripteur", titre: "Le souscripteur", description: nomSouscripteur ? `${nomSouscripteur} souscrit pour lui-même` : "Il souscrit pour lui-même"},
        {valeur: "autre", titre: "Une autre personne", description: "Saisir la personne assurée"},
      ]}/>
    {etat.assure === "autre" && <Bloc titre="Personne assurée">
      <ChampsPersonne prefixe="saisie-assure" personne={etat.autreAssure} onChange={autreAssure => maj({autreAssure})} lectureSeule={lectureSeule}
        champs={["nom", "prenom", "date_naissance", "telephone", "profession", "adresse", "ville"]}
        obligatoires={["nom", "prenom", "date_naissance", "telephone"]}/>
    </Bloc>}
  </section>;
}
