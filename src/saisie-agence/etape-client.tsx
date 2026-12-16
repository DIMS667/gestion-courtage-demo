import {Bloc, CHAMPS_CNI, ChampsPersonne, EnteteEtape, type ProprietesEtape} from "./champs";
import {choisirClientExistant, retirerClientExistant} from "./etat";
import {RechercheClient} from "./recherche-client";

const OBLIGATOIRES = {nom: "nom", prenom: "prénom", date_naissance: "date de naissance", telephone: "téléphone",
  adresse_email: "e-mail", nui: "NIU", numero_cni: "n° de CNI"} as const;

/** Informations obligatoires absentes de la fiche du client existant, à compléter avant de continuer. */
const manquants = (client: Record<keyof typeof OBLIGATOIRES, string>) =>
  (Object.keys(OBLIGATOIRES) as (keyof typeof OBLIGATOIRES)[]).filter(cle => !client[cle]?.trim()).map(cle => OBLIGATOIRES[cle]);

export function EtapeClient({etat, maj, lectureSeule, recherchable}: ProprietesEtape & {recherchable: boolean}) {
  const modifier = (client: typeof etat.client) => maj({client});
  return <section className="agency-intake-choice">
    <EnteteEtape titre="Le souscripteur"
      description="La personne présente en agence, qui souscrit et signe le contrat."
      document="carte nationale d’identité (CNI)"/>
    {recherchable && !lectureSeule && <RechercheClient clientExistant={etat.clientExistant} manquants={manquants(etat.client)}
      onChoisir={fiche => maj(e => choisirClientExistant(e, fiche))} onRetirer={() => maj(retirerClientExistant)}/>}
    <Bloc titre="Identité et coordonnées" description="Le contrat, les alertes et les reçus seront adressés à ces coordonnées.">
      <ChampsPersonne prefixe="saisie-client" personne={etat.client} onChange={modifier} lectureSeule={lectureSeule}
        champs={["civilite", "nom", "prenom", "date_naissance", "lieu_naissance", "telephone", "adresse_email", "nui", "profession", "adresse", "ville"]}
        obligatoires={["nom", "prenom", "date_naissance", "telephone", "adresse_email", "nui"]}/>
    </Bloc>
    <Bloc titre="Carte nationale d’identité">
      <ChampsPersonne prefixe="saisie-client" personne={etat.client} onChange={modifier} lectureSeule={lectureSeule}
        champs={CHAMPS_CNI} obligatoires={["numero_cni"]}/>
    </Bloc>
  </section>;
}
