export {appelerAgence} from "./api-backoffice";

export type PersonneAgence={prenom:string;nom:string;date_naissance:string;lieu_naissance:string;civilite:string;telephone:string;adresse_email:string;adresse:string;ville:string;profession:string;nui:string;numero_cni:string;cni_delivree_le:string;cni_valide_jusqu_au:string;cni_delivree_a:string;numero_permis:string;categorie_permis:string;permis_delivre_le:string;permis_valide_jusqu_au:string};
export const personneAgenceVide=():PersonneAgence=>({prenom:"",nom:"",date_naissance:"",lieu_naissance:"",civilite:"",telephone:"",adresse_email:"",adresse:"",ville:"",profession:"",nui:"",numero_cni:"",cni_delivree_le:"",cni_valide_jusqu_au:"",cni_delivree_a:"",numero_permis:"",categorie_permis:"",permis_delivre_le:"",permis_valide_jusqu_au:""});
export type ClientAgence={id:string;nom_complet:string;numero_telephone:string;adresse_email:string;adresse:string;ville:string;nui:string;numero_cni:string;informations:Partial<PersonneAgence>;acces_portail:false;cree_le:string};
export type ParametresAgence={produits:Record<string,string>;categories:Record<string,string>;carrosseries?:{voiture:string[];moto:string[]};places:Record<string,number[]>;garanties:Record<string,string>;garanties_moto?:Record<string,string>;durees:Record<string,number[]>};
export type SourceAgence={reference:string;produit:string;libelle_produit:string;donnees:Record<string,unknown>};
/** Contrat émis que l’on renouvelle : même véhicule, même compagnie, période suivante. */
export type RenouvellementAgence={contrat_id:string;contrat_reference:string;numero_police:string|null;assureur:string;date_expiration:string;/** Durée d'origine, reprise telle quelle. */duree_mois?:number};
export type ContexteAgence={client:ClientAgence;dossiers:SourceAgence[]};
export function personneDepuisFiche(client:ClientAgence):PersonneAgence{
 const mots=client.nom_complet.trim().split(/\s+/);
 const valeurs={...personneAgenceVide(),prenom:mots.slice(1).join(" "),nom:mots[0]??"",telephone:client.numero_telephone,adresse_email:client.adresse_email,adresse:client.adresse,ville:client.ville,nui:client.nui,numero_cni:client.numero_cni};
 for(const cle of Object.keys(valeurs) as (keyof PersonneAgence)[]){const valeur=client.informations[cle];if(typeof valeur==="string")valeurs[cle]=valeur}
 return valeurs;
}
export function personneVersApi(personne:PersonneAgence,roles:{souscripteur:boolean;chauffeur:boolean;naissance?:boolean},moto=false){
 const p={...personne};
 if(!roles.souscripteur){p.numero_cni="";p.cni_delivree_le="";p.cni_valide_jusqu_au="";p.cni_delivree_a="";p.nui="";p.adresse_email=""}
 if(!roles.chauffeur){p.numero_permis="";p.categorie_permis="";p.permis_delivre_le="";p.permis_valide_jusqu_au=""}else if(moto)p.categorie_permis="A";
 if(!roles.souscripteur&&!roles.chauffeur&&!roles.naissance){p.date_naissance="";p.telephone="";p.profession="";p.lieu_naissance=""}
 return {...p,date_naissance:p.date_naissance||null,adresse_email:p.adresse_email.trim()||null,cni_delivree_le:p.cni_delivree_le||null,cni_valide_jusqu_au:p.cni_valide_jusqu_au||null,permis_delivre_le:p.permis_delivre_le||null,permis_valide_jusqu_au:p.permis_valide_jusqu_au||null};
}

export type RoleConducteurAgence="souscripteur"|"assure"|"autre";
export function roleConducteurDepuisDonnees(donnees:Record<string,unknown>):RoleConducteurAgence{
 const explicite=objetAgence(donnees.roles_personnes).conducteur;
 if(explicite==="souscripteur"||explicite==="assure"||explicite==="autre")return explicite;
 const chauffeur=objetAgence(donnees.conducteur);
 if(chauffeur.est_souscripteur!==false)return "souscripteur";
 const memePersonne=(p:Record<string,unknown>)=>Boolean(chauffeur.numero_permis&&p.numero_permis)&&chauffeur.numero_permis===p.numero_permis&&chauffeur.nom===p.nom&&(chauffeur.prenoms??chauffeur.prenom)===(p.prenoms??p.prenom)&&chauffeur.date_naissance===p.date_naissance;
 if(memePersonne(objetAgence(donnees.souscripteur)))return "souscripteur";
 if(memePersonne(objetAgence(donnees.assure)))return "assure";
 return "autre";
}
export type VehiculeAgence={marque:string;modele:string;date_premiere_mise_circulation:string;immatriculation:string;energie:string;puissance_fiscale:string;nombre_places:string;numero_chassis:string;zone_circulation_principale:string;usage:string;possede_licence_transport:string;valeur_estimee:string;valeur_neuve:string;transporte_matieres_inflammables:boolean;possede_remorque:boolean;cylindree_cm3:string;carrosserie:string;charge_utile_kg:string;poids_vide_kg:string};
export const vehiculeAgenceVide=():VehiculeAgence=>({marque:"",modele:"",date_premiere_mise_circulation:"",immatriculation:"",energie:"",puissance_fiscale:"",nombre_places:"",numero_chassis:"",zone_circulation_principale:"",usage:"",possede_licence_transport:"",valeur_estimee:"",valeur_neuve:"",transporte_matieres_inflammables:false,possede_remorque:false,cylindree_cm3:"",carrosserie:"",charge_utile_kg:"",poids_vide_kg:""});
export const objetAgence=(valeur:unknown):Record<string,unknown>=>valeur&&typeof valeur==="object"&&!Array.isArray(valeur)?valeur as Record<string,unknown>:{};
