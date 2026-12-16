import {Bloc, CHAMPS_PERMIS, ChampsPersonne, EnteteEtape, QuestionChoix, type OptionChoix, type ProprietesEtape} from "./champs";
import {estMoto, nomComplet, type ChoixConducteur} from "./etat";

export function EtapeConducteur({etat, maj, lectureSeule}: ProprietesEtape) {
  const moto = estMoto(etat);
  const nomSouscripteur = nomComplet(etat.client);
  const nomAssure = nomComplet(etat.autreAssure);
  const options: OptionChoix<ChoixConducteur>[] = [
    {valeur: "souscripteur", titre: "Le souscripteur", description: nomSouscripteur || undefined},
    ...(etat.assure === "autre" ? [{valeur: "assure" as const, titre: "L’assuré", description: nomAssure ? `${nomAssure} — titulaire de la carte grise` : "Le titulaire de la carte grise"}] : []),
    {valeur: "autre", titre: "Une autre personne", description: "Saisir le chauffeur et son permis"},
  ];

  return <section className="agency-intake-choice">
    <EnteteEtape titre="Le conducteur" description="La personne qui conduit habituellement le véhicule. Son métier et son permis servent au tarif." document="permis de conduire du conducteur"/>

    <QuestionChoix<ChoixConducteur> nom="saisie-conducteur" disabled={lectureSeule}
      question="Qui conduit le véhicule ?" valeur={etat.conducteur} options={options}
      onChange={conducteur => maj({conducteur})}/>

    {etat.conducteur === "souscripteur" && <Bloc titre={`Permis de ${nomSouscripteur || "souscripteur"}`}>
      <ChampsPersonne prefixe="saisie-client" personne={etat.client} onChange={client => maj({client})} lectureSeule={lectureSeule} moto={moto}
        champs={["profession", ...CHAMPS_PERMIS]} obligatoires={["profession", ...CHAMPS_PERMIS]}/>
    </Bloc>}

    {etat.conducteur === "assure" && etat.assure === "autre" && <Bloc titre={`Conducteur : ${nomAssure || "l’assuré"}`} description="Complétez les informations du titulaire de la carte grise qui conduit.">
      <ChampsPersonne prefixe="saisie-assure" personne={etat.autreAssure} onChange={autreAssure => maj({autreAssure})} lectureSeule={lectureSeule} moto={moto}
        champs={["date_naissance", "telephone", "profession", ...CHAMPS_PERMIS]}
        obligatoires={["date_naissance", "telephone", "profession", ...CHAMPS_PERMIS]}/>
    </Bloc>}

    {etat.conducteur === "autre" && <Bloc titre="Le chauffeur" description="Identité et permis de la personne qui conduit.">
      <ChampsPersonne prefixe="saisie-conducteur" personne={etat.autreConducteur} onChange={autreConducteur => maj({autreConducteur})} lectureSeule={lectureSeule} moto={moto}
        champs={["nom", "prenom", "date_naissance", "telephone", "profession", "adresse", "ville", ...CHAMPS_PERMIS]}
        obligatoires={["nom", "prenom", "date_naissance", "telephone", "profession", ...CHAMPS_PERMIS]}/>
    </Bloc>}
  </section>;
}
