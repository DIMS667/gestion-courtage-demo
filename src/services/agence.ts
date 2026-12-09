export {appelerAgence} from "./api-backoffice";

export type PersonneAgence={prenom:string;nom:string;date_naissance:string;lieu_naissance:string;civilite:string;telephone:string;adresse_email:string;adresse:string;ville:string;profession:string;nui:string;numero_cni:string;cni_delivree_le:string;cni_valide_jusqu_au:string;cni_delivree_a:string;numero_permis:string;categorie_permis:string;permis_delivre_le:string;permis_valide_jusqu_au:string};
export const personneAgenceVide=():PersonneAgence=>({prenom:"",nom:"",date_naissance:"",lieu_naissance:"",civilite:"",telephone:"",adresse_email:"",adresse:"",ville:"",profession:"",nui:"",numero_cni:"",cni_delivree_le:"",cni_valide_jusqu_au:"",cni_delivree_a:"",numero_permis:"",categorie_permis:"",permis_delivre_le:"",permis_valide_jusqu_au:""});
export type ClientAgence={id:string;nom_complet:string;numero_telephone:string;adresse_email:string;adresse:string;ville:string;nui:string;numero_cni:string;informations:Partial<PersonneAgence>;acces_portail:false;cree_le:string};
export type ParametresAgence={produits:Record<string,string>;categories:Record<string,string>;places:Record<string,number[]>;garanties:Record<string,string>;durees:Record<string,number[]>};
export type SourceAgence={reference:string;produit:string;libelle_produit:string;donnees:Record<string,unknown>};
export type ContexteAgence={client:ClientAgence;dossiers:SourceAgence[]};
export function personneDepuisFiche(client:ClientAgence):PersonneAgence{
 const mots=client.nom_complet.trim().split(/\s+/);
 const valeurs={...personneAgenceVide(),prenom:mots.slice(0,-1).join(" "),nom:mots.at(-1)??"",telephone:client.numero_telephone,adresse_email:client.adresse_email,adresse:client.adresse,ville:client.ville,nui:client.nui,numero_cni:client.numero_cni};
 for(const cle of Object.keys(valeurs) as (keyof PersonneAgence)[]){const valeur=client.informations[cle];if(typeof valeur==="string")valeurs[cle]=valeur}
 return valeurs;
}
export function personneVersApi(personne:PersonneAgence){return {...personne,adresse_email:personne.adresse_email.trim()||null,cni_delivree_le:personne.cni_delivree_le||null,cni_valide_jusqu_au:personne.cni_valide_jusqu_au||null,permis_delivre_le:personne.permis_delivre_le||null,permis_valide_jusqu_au:personne.permis_valide_jusqu_au||null}}
export type VehiculeAgence={marque:string;modele:string;date_premiere_mise_circulation:string;immatriculation:string;energie:string;puissance_fiscale:string;nombre_places:string;numero_chassis:string;zone_circulation_principale:string;usage:string;possede_licence_transport:string;valeur_estimee:string;transporte_matieres_inflammables:boolean;possede_remorque:boolean;cylindree_cm3:string};
export const vehiculeAgenceVide=():VehiculeAgence=>({marque:"",modele:"",date_premiere_mise_circulation:"",immatriculation:"",energie:"",puissance_fiscale:"",nombre_places:"",numero_chassis:"",zone_circulation_principale:"",usage:"",possede_licence_transport:"",valeur_estimee:"",transporte_matieres_inflammables:false,possede_remorque:false,cylindree_cm3:""});
export const objetAgence=(valeur:unknown):Record<string,unknown>=>valeur&&typeof valeur==="object"&&!Array.isArray(valeur)?valeur as Record<string,unknown>:{};
