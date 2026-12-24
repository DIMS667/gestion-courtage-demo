import {describe, expect, it} from "vitest";
import {personneAgenceVide, type PersonneAgence} from "../services/agence";
import type {DetailDemandeClient} from "../services/api-backoffice";
import {
  appliquerRenouvellement,
  appliquerReprise,
  dateEffetRenouvellement,
  changerAssure,
  choisirProduit,
  etapesSaisie,
  etatDepuisDossier,
  etatVide,
  personneConductrice,
  type EtatSaisieAgence,
} from "./etat";
import {construireRequete, controlerEtape, premiereEtapeIncorrecte} from "./requete";
import {parametresRecherche} from "./couverture-existante";
import {parametresVehicule} from "./vehicule-deja-assure";
import {choisirClientExistant, retirerClientExistant, validationsApresChoix} from "./etat";

const personne = (nom: string, extra: Partial<PersonneAgence> = {}): PersonneAgence => ({
  ...personneAgenceVide(),
  nom,
  prenom: "Jean",
  date_naissance: "1985-04-12",
  telephone: "+237690000000",
  profession: "Commerçant",
  numero_cni: `CNI-${nom}`,
  nui: `NIU-${nom}`,
  adresse_email: `${nom.toLowerCase()}@exemple.cm`,
  numero_permis: `PERMIS-${nom}`,
  categorie_permis: "B",
  permis_delivre_le: "2010-01-01",
  permis_valide_jusqu_au: "2030-01-01",
  ...extra,
});

function voiture(modifs: Partial<EtatSaisieAgence> = {}): EtatSaisieAgence {
  const base = choisirProduit(etatVide(), "automobile", "automobile");
  return {
    ...base,
    vehicule: {...base.vehicule, carrosserie: "Berline"},
    client: personne("SOUSCRIPTEUR"),
    autreAssure: personne("PROPRIETAIRE"),
    autreConducteur: personne("CHAUFFEUR"),
    dateEffet: "2099-01-01",
    duree: "12",
    vignette: "non",
    apporteur: "direct",
    ...modifs,
  };
}

const contexte = {identifiantSaisie: "id-saisie", clientAgenceId: null};
type PersonneEnvoyee = Record<string, string | null>;
type CorpsEnvoye = {
  produit: string;
  role_conducteur: string | null;
  client: PersonneEnvoyee;
  assure: PersonneEnvoyee | null;
  conducteur: PersonneEnvoyee | null;
  donnees: {
    couverture: {garanties: string[]; formule_ipt: string | null};
    vehicule: {type_vehicule: string; valeur_estimee: number | null; valeur_neuve: number | null};
    healthRequest: {insuredPeople: {lastName: string}[]};
  };
};
const requete = (etat: EtatSaisieAgence) => construireRequete(etat, contexte) as unknown as CorpsEnvoye;

describe("parcours", () => {
  it("suit les documents du client pour l'automobile", () => {
    expect(etapesSaisie({assurance: "automobile"})).toEqual(["assurance", "typeVehicule", "client", "vehicule", "conducteur", "couverture", "recapitulatif"]);
  });
  it("pose seulement la question de l'assuré pour les autres produits", () => {
    expect(etapesSaisie({assurance: "sante"})).toEqual(["assurance", "client", "assure", "couverture", "recapitulatif"]);
  });
});

describe("rôles automobile envoyés à l'API", () => {
  it("par défaut le souscripteur est assuré et conducteur", () => {
    const corps = requete(voiture());
    expect(corps.role_conducteur).toBe("souscripteur");
    expect(corps.assure).toBeNull();
    expect(corps.conducteur).toBeNull();
    expect(corps.client.numero_permis).toBe("PERMIS-SOUSCRIPTEUR");
    expect(corps.client.numero_cni).toBe("CNI-SOUSCRIPTEUR");
  });

  it("assuré différent, conduit par le souscripteur", () => {
    const corps = requete(voiture({assure: "autre"}));
    expect(corps.role_conducteur).toBe("souscripteur");
    expect(corps.assure?.nom).toBe("PROPRIETAIRE");
    expect(corps.assure?.numero_permis).toBe("");
    expect(corps.assure?.numero_cni).toBe("");
    expect(corps.client.numero_permis).toBe("PERMIS-SOUSCRIPTEUR");
  });

  it("assuré différent qui conduit lui-même", () => {
    const etat = voiture({assure: "autre", conducteur: "assure"});
    const corps = requete(etat);
    expect(corps.role_conducteur).toBe("assure");
    expect(corps.conducteur).toBeNull();
    expect(corps.assure?.numero_permis).toBe("PERMIS-PROPRIETAIRE");
    expect(corps.client.numero_permis).toBe("");
    expect(personneConductrice(etat).nom).toBe("PROPRIETAIRE");
  });

  it("autre conducteur avec son permis", () => {
    const corps = requete(voiture({conducteur: "autre"}));
    expect(corps.role_conducteur).toBe("autre");
    expect(corps.conducteur?.nom).toBe("CHAUFFEUR");
    expect(corps.conducteur?.numero_permis).toBe("PERMIS-CHAUFFEUR");
    expect(corps.conducteur?.numero_cni).toBe("");
    expect(corps.client.numero_permis).toBe("");
  });

  it("revenir à « le souscripteur est l'assuré » retire un conducteur devenu impossible", () => {
    const etat = changerAssure(voiture({assure: "autre", conducteur: "assure"}), "souscripteur");
    expect(etat.conducteur).toBe("souscripteur");
    expect(requete(etat).role_conducteur).toBe("souscripteur");
  });

  it("moto : permis catégorie A et garanties moto seulement", () => {
    const etat = {...voiture(), ...choisirProduit(voiture(), "automobile", "moto"), client: personne("SOUSCRIPTEUR"), garanties: ["incendie", "vol"]};
    const corps = requete(etat);
    expect(corps.produit).toBe("moto");
    expect(corps.client.categorie_permis).toBe("A");
    expect(corps.donnees.couverture.garanties).toEqual(["responsabilite_civile", "incendie"]);
    expect(corps.donnees.vehicule.type_vehicule).toBe("moto_deux_trois_roues");
  });
});

describe("autres produits", () => {
  it("santé pour une autre personne : pas de rôle conducteur, naissance conservée", () => {
    const etat = {...choisirProduit(etatVide(), "sante", "sante"), client: personne("SOUSCRIPTEUR"), assure: "autre" as const, autreAssure: personne("ENFANT"), dateEffet: "2099-01-01"};
    const corps = requete(etat);
    expect(corps.role_conducteur).toBeNull();
    expect(corps.conducteur).toBeNull();
    expect(corps.assure?.date_naissance).toBe("1985-04-12");
    expect(corps.client.numero_permis).toBe("");
    expect(corps.donnees.healthRequest.insuredPeople[0].lastName).toBe("ENFANT");
  });
});

describe("contrôles", () => {
  it("demande le métier du conducteur", () => {
    const etat = voiture({conducteur: "autre", autreConducteur: personne("CHAUFFEUR", {profession: ""})});
    expect(controlerEtape(etat, "conducteur")).toHaveLength(1);
  });
  it("demande l'origine de l'affaire et une date d'effet future", () => {
    const etat = voiture({apporteur: "", dateEffet: "2000-01-01"});
    expect(controlerEtape(etat, "couverture")).toHaveLength(2);
    expect(premiereEtapeIncorrecte(etat, etapesSaisie(etat))?.etape).toBe("couverture");
  });
  it("accepte une saisie complète", () => {
    const etat = voiture();
    expect(premiereEtapeIncorrecte(etat, etapesSaisie(etat))).toBeNull();
  });
});

describe("dossiers existants", () => {
  const dossier = (donnees: Record<string, unknown>): DetailDemandeClient => ({
    origine: "agence", id: "1", reference: "AUTO-1", produit: "automobile", libelle_produit: "Automobile",
    sous_type: "voiture", mode_preparation: "saisie_directe", statut: "nouvelle" as DetailDemandeClient["statut"],
    responsable: null, prise_en_charge_le: null, client: {id: "c", nom_complet: "", adresse_email: "", numero_telephone: ""},
    cree_le: "", modifie_le: "", saisie_backoffice: {affaire_directe: true}, donnees,
  });

  it("rouvre un dossier dont le propriétaire conduit", () => {
    const etat = etatDepuisDossier(dossier({
      souscripteur: {nom: "SOUSCRIPTEUR", prenom: "Jean"},
      assure: {nom: "PROPRIETAIRE", prenom: "Paul", numero_permis: "P1"},
      beneficiaire: {pour_autrui: true},
      roles_personnes: {conducteur: "assure"},
      couverture: {duree_mois: 6, garanties: ["vol"]},
      possede_dta: true,
    }));
    expect(etat.assure).toBe("autre");
    expect(etat.conducteur).toBe("assure");
    expect(etat.apporteur).toBe("direct");
    expect(etat.vignette).toBe("oui");
    expect(etat.garanties).toEqual(["responsabilite_civile", "defense_et_recours", "vol"]);
    expect(requete(etat).role_conducteur).toBe("assure");
  });

  it("reprise d'un ancien dossier sans écraser la saisie du client", () => {
    const depart = {...etatVide(), client: {...personneAgenceVide(), nom: "NOUVEAU", telephone: "+237600000000"}};
    const etat = appliquerReprise(depart, {
      reference: "AUTO-0", produit: "automobile", libelle_produit: "Automobile",
      donnees: {souscripteur: {nom: "ANCIEN", prenom: "Jean", telephone: "+237611111111"}, conducteur: {est_souscripteur: true, profession: "Chauffeur"}},
    });
    expect(etat.client.nom).toBe("NOUVEAU");
    expect(etat.client.prenom).toBe("Jean");
    expect(etat.client.telephone).toBe("+237600000000");
    expect(etat.client.profession).toBe("Chauffeur");
    expect(etat.source).toBe("AUTO-0");
    expect(etat.conducteur).toBe("souscripteur");
  });
});

describe("valeurs du véhicule", () => {
  const avec = (garanties: string[], valeurs = {}) => {
    const etat = voiture({garanties: ["responsabilite_civile", "defense_et_recours", ...garanties], formuleIpt: "standard"});
    return {...etat, vehicule: {...etat.vehicule, usage: "cat1_tourisme", ...valeurs}};
  };
  it("ne demande et n'envoie rien sans garantie qui en dépend", () => {
    const etat = avec(["ipt"], {valeur_estimee: "6000000", valeur_neuve: "10000000"});
    expect(controlerEtape(avec(["ipt"]), "couverture")).toEqual([]);
    expect(requete(etat).donnees.vehicule).toMatchObject({valeur_estimee: null, valeur_neuve: null});
  });
  it("exige la valeur vénale avec le vol et n'envoie qu'elle", () => {
    expect(controlerEtape(avec(["vol_total"]), "couverture")).toEqual(["Indiquez la valeur vénale du véhicule : elle sert au prix des garanties choisies."]);
    const etat = avec(["vol_total"], {valeur_estimee: "6000000", valeur_neuve: "10000000"});
    expect(controlerEtape(etat, "couverture")).toEqual([]);
    expect(requete(etat).donnees.vehicule).toMatchObject({valeur_estimee: 6_000_000, valeur_neuve: null});
  });
});

describe("formule de l'IPT", () => {
  const avecIpt = (formuleIpt: string) => voiture({garanties: ["responsabilite_civile", "defense_et_recours", "ipt"], formuleIpt});
  it("exige la formule quand le client demande l'IPT", () => {
    expect(controlerEtape(avecIpt(""), "couverture")).toContain("Choisissez la formule de l’IPT demandée par le client.");
    expect(controlerEtape(avecIpt("standard"), "couverture")).toEqual([]);
  });
  it("envoie la formule choisie, et rien sans IPT", () => {
    expect(requete(avecIpt("standard")).donnees.couverture.formule_ipt).toBe("standard");
    expect(requete(voiture({formuleIpt: "standard"})).donnees.couverture.formule_ipt).toBeNull();
  });
});

describe("véhicule déjà assuré", () => {
  const renouvellement = {contrat_id: "c-1", contrat_reference: "CTR-1", numero_police: "POL-1", assureur: "Compagnie", date_expiration: "2098-12-31"};
  it("cherche le chevauchement, aussi pour une affaire nouvelle, une fois le véhicule et la période connus", () => {
    expect(parametresRecherche(voiture({renouvellement}))).toBeNull();
    expect(parametresRecherche(voiture({vehicule: {...voiture().vehicule, immatriculation: "LT 123 AB"}}))).toContain("date_effet=2099-01-01");
    const etat = voiture({renouvellement, vehicule: {...voiture().vehicule, immatriculation: "LT 123 AB"}});
    const parametres = new URLSearchParams(parametresRecherche(etat, "SAG-1") ?? "");
    expect(parametres.get("immatriculation")).toBe("LT 123 AB");
    expect(parametres.get("date_effet")).toBe("2099-01-01");
    expect(parametres.get("duree_mois")).toBe("12");
    expect(parametres.get("demande_reference")).toBe("SAG-1");
  });
});

describe("renouvellement", () => {
  const renouvellement = {contrat_id: "c-1", contrat_reference: "CTR-1", numero_police: "POL-1", assureur: "Royal Onyx", date_expiration: "2026-12-31"};
  it("fait commencer le nouveau contrat le lendemain de l'échéance", () => {
    expect(dateEffetRenouvellement("2026-12-31", "2026-12-16")).toBe("2027-01-01");
    expect(dateEffetRenouvellement("2026-02-28", "2026-01-10")).toBe("2026-03-01");
  });
  it("commence aujourd'hui si l'ancien contrat est déjà terminé", () => {
    expect(dateEffetRenouvellement("2026-06-30", "2026-12-16")).toBe("2026-12-16");
  });
  it("reprend le dossier et envoie le contrat renouvelé", () => {
    const ancien = {reference: "SAG-1", produit: "automobile", libelle_produit: "Assurance automobile", donnees: {
      sous_type_automobile: "voiture", vehicule: {immatriculation: "LT 123 AB", marque: "Toyota"}, couverture: {duree_mois: 12, garanties: ["responsabilite_civile"]},
    }};
    const etat = appliquerRenouvellement(voiture(), ancien, renouvellement, "2026-12-16");
    expect(etat.dateEffet).toBe("2027-01-01");
    expect(etat.vehicule.immatriculation).toBe("LT 123 AB");
    expect(etat.source).toBe("SAG-1");
    expect((construireRequete(etat, contexte) as {contrat_a_renouveler_id: string | null}).contrat_a_renouveler_id).toBe("c-1");
    expect((construireRequete(voiture(), contexte) as {contrat_a_renouveler_id: string | null}).contrat_a_renouveler_id).toBeNull();
  });
});

describe("bonus / malus sur la RC", () => {
  const renouvellement = {contrat_id: "c-1", contrat_reference: "CTR-1", numero_police: "POL-1", assureur: "Royal Onyx", date_expiration: "2026-12-31"};
  const corps = (etat: EtatSaisieAgence) => requete(etat).donnees.couverture as unknown as {ajustement_rc: unknown};
  it("n'est envoyé qu'au renouvellement", () => {
    const ajustementRc = {sens: "bonus" as const, taux: "10"};
    expect(corps(voiture({ajustementRc})).ajustement_rc).toBeNull();
    expect(corps(voiture({ajustementRc, renouvellement})).ajustement_rc).toEqual({sens: "bonus", taux_pourcent: 10});
  });
  it("contrôle le taux", () => {
    const etat = voiture({renouvellement, ajustementRc: {sens: "malus", taux: "150"}});
    expect(controlerEtape(etat, "couverture").some(e => e.includes("au plus 100 %"))).toBe(true);
    expect(controlerEtape(voiture({renouvellement, ajustementRc: {sens: "bonus", taux: "10"}}), "couverture")).toEqual([]);
  });
});

describe("affaire nouvelle", () => {
  const fiche = {id: "cl-1", nom_complet: "MBALLA Paul", numero_telephone: "+237690000000", adresse_email: "paul@example.com", adresse: "Bastos", ville: "Yaoundé", nui: "M0123", numero_cni: "123", informations: {}, acces_portail: false as const, cree_le: "2026-01-01"};
  it("reprend seulement les informations personnelles du client choisi", () => {
    const avant = voiture({vehicule: {...voiture().vehicule, immatriculation: "LT 123 AB"}});
    const apres = choisirClientExistant(avant, fiche);
    expect(apres.clientExistant).toEqual({id: "cl-1", nom: "MBALLA Paul"});
    expect(apres.client.nui).toBe("M0123");
    expect(apres.vehicule).toEqual(avant.vehicule);
    expect(retirerClientExistant(apres).clientExistant).toBeNull();
  });
  it("contrôle le véhicule déjà chez nous, sauf au renouvellement", () => {
    const etat = voiture({vehicule: {...voiture().vehicule, immatriculation: "LT 123 AB"}});
    const parametres = new URLSearchParams(parametresVehicule(etat, "cl-1") ?? "");
    expect(parametres.get("immatriculation")).toBe("LT 123 AB");
    expect(parametres.get("client_agence_id")).toBe("cl-1");
    expect(parametresVehicule({...etat, renouvellement: {contrat_id: "c", contrat_reference: "C", numero_police: null, assureur: "A", date_expiration: "2098-01-01"}})).toBeNull();
  });
});

describe("navigation", () => {
  it("garde l'écran Assurance validé quand on choisit voiture ou moto", () => {
    const etapes = etapesSaisie({assurance: "automobile"});
    const apres = validationsApresChoix(new Set(["assurance", "client"]), etapes, "typeVehicule");
    expect([...apres]).toEqual(["assurance"]);
  });
});

describe("carrosserie", () => {
  it("est obligatoire à l'écran Véhicule", () => {
    const etat = voiture({vehicule: {...voiture().vehicule, carrosserie: ""}});
    expect(controlerEtape(etat, "vehicule")).toContain("Sélectionnez la carrosserie du véhicule (carte grise).");
    expect(controlerEtape(voiture(), "vehicule")).toEqual([]);
  });
});
