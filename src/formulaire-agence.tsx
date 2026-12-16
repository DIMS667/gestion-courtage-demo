import { dateEcheanceAssurance } from "./services/durees-assurance";
import {dateCouranteCameroun,dateEffetAutorisee} from "./services/dates";
import {useEffect,useRef,useState,type FormEvent} from "react";
import {ArrowRight,LoaderCircle} from "lucide-react";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {FichePersonneAgence} from "./fiche-personne-agence";
import {ChoixOuiNon} from "./components/choix-oui-non";
import {garantiesMoto,normaliserGarantiesMoto} from "./services/garanties-moto";
import {appelerAgence,objetAgence,personneAgenceVide,personneDepuisFiche,personneVersApi,roleConducteurDepuisDonnees,vehiculeAgenceVide,type ClientAgence,type ContexteAgence,type ParametresAgence,type PersonneAgence,type VehiculeAgence,type SourceAgence} from "./services/agence";
import {appelerSaisie,ErreurApi,type DetailDemandeClient} from "./services/api-backoffice";
import {messageValidationAgence} from "./services/erreurs-validation-api";
import {concerneLicenceTransport,montantDta} from "./services/automobile-dta";
import {calculerPoidsTotal} from "./services/vehicule-poids";
import {CATEGORIES_MOTO_AGENCE,categoriesVoitureAgence} from "./services/categories-agence";
import {ChoixAssuranceAgence,ChoixVehiculeAgence,PersonnesConcerneesAgence,type EtapeInformationsAgence,type ProgressionInformationsAgence} from "./choix-parcours-agence";

type MembreSante={id:string;relationship:"spouse"|"child";firstNames:string;lastName:string;birthDate:string};
type AutreChamp={cle:string;label:string;type?:string;requis?:boolean};
const donneesMoto=(data:Record<string,unknown>,produit?:string)=>produit==="moto"||produit==="moto_deux_trois_roues"||data.sous_type_automobile==="moto_deux_trois_roues"||objetAgence(data.vehicule).type_vehicule==="moto_deux_trois_roues";
const CHAMPS:Record<string,AutreChamp[]>={
 voyage:[{cle:"destination",label:"Destination",requis:true},{cle:"depart",label:"Date de départ",type:"date",requis:true},{cle:"retour",label:"Date de retour",type:"date",requis:true},{cle:"motif",label:"Motif du voyage"}],
 habitation:[{cle:"adresse_risque",label:"Adresse du logement",requis:true},{cle:"occupation",label:"Propriétaire / locataire"},{cle:"valeur_batiment",label:"Valeur du bâtiment (FCFA)",type:"number"},{cle:"valeur_contenu",label:"Valeur du contenu (FCFA)",type:"number"}],
 caution:[{cle:"raison_sociale",label:"Raison sociale",requis:true},{cle:"rccm",label:"RCCM"},{cle:"beneficiaire_caution",label:"Bénéficiaire de la caution",requis:true},{cle:"objet_marche",label:"Objet du marché",requis:true},{cle:"reference_marche",label:"Référence du marché"},{cle:"montant_marche",label:"Montant du marché (FCFA)",type:"number",requis:true},{cle:"montant_caution",label:"Montant de la caution (FCFA)",type:"number",requis:true}],
 entreprise:[{cle:"raison_sociale",label:"Raison sociale",requis:true},{cle:"activite",label:"Activité",requis:true},{cle:"rccm",label:"RCCM"},{cle:"effectif",label:"Effectif",type:"number"},{cle:"adresse_risque",label:"Adresse du risque",requis:true}],
 vie_capitalisation:[{cle:"beneficiaire_vie",label:"Bénéficiaire désigné",requis:true},{cle:"capital",label:"Capital souhaité (FCFA)",type:"number"},{cle:"objectif",label:"Objectif de la couverture"}],
};
const lecturePersonne=(data:Record<string,unknown>):PersonneAgence=>{
 const resultat=personneAgenceVide();for(const cle of Object.keys(resultat) as (keyof PersonneAgence)[])if(typeof data[cle]==="string")resultat[cle]=String(data[cle]);
 if(!resultat.prenom&&typeof data.prenoms==="string")resultat.prenom=data.prenoms;
 return resultat;
};
const lectureVehicule=(data:Record<string,unknown>):VehiculeAgence=>{
 const v=objetAgence(data.vehicule),valeurs=vehiculeAgenceVide();
 for(const cle of Object.keys(valeurs) as (keyof VehiculeAgence)[]){const valeur=v[cle];if(typeof valeur==="string"||typeof valeur==="number")Object.assign(valeurs,{[cle]:String(valeur)});if(typeof valeur==="boolean")Object.assign(valeurs,{[cle]:valeur})}
 if(typeof v.possede_licence_transport==="boolean")valeurs.possede_licence_transport=v.possede_licence_transport?"oui":"non";
 return valeurs;
};
const lectureMembres=(data:Record<string,unknown>):MembreSante[]=>{
 const personnes=objetAgence(data.healthRequest).insuredPeople;
 return Array.isArray(personnes)?personnes.flatMap(p=>{
   const m=objetAgence(p);return m.relationship==="spouse"||m.relationship==="child"?[{id:String(m.id??crypto.randomUUID()),relationship:m.relationship,firstNames:String(m.firstNames??""),lastName:String(m.lastName??""),birthDate:String(m.birthDate??"")}]:[];
 }):[];
};

export function FormulaireAgence({etape,onEtape,onProgression,clientInitial,referenceSource,dossierInitial,revisionCourante,lectureSeule=false,onEnregistre,onOccupation,onModifie}:{etape:EtapeInformationsAgence;onEtape:(etape:EtapeInformationsAgence)=>void;onProgression:(valeur:ProgressionInformationsAgence)=>void;clientInitial?:ClientAgence;referenceSource?:string;dossierInitial?:DetailDemandeClient;revisionCourante?:string;lectureSeule?:boolean;onEnregistre:(detail:DetailDemandeClient,modifie:boolean)=>void;onOccupation:(valeur:boolean)=>void;onModifie:(valeur:boolean)=>void}){
 const initiales=dossierInitial?.donnees??{},couvertureInitiale=objetAgence(initiales.couverture);
 const [parametres,setParametres]=useState<ParametresAgence|null>(null);
 const [apporteurs,setApporteurs]=useState<{id:string;code:string;nom:string}[]>([]);
 const [client,setClient]=useState<PersonneAgence>(()=>dossierInitial?lecturePersonne(objetAgence(initiales.souscripteur)):clientInitial?personneDepuisFiche(clientInitial):personneAgenceVide());
 const [contexte,setContexte]=useState<ContexteAgence|null>(null);
 const [source,setSource]=useState(referenceSource??"");
 const [produit,setProduit]=useState(()=>donneesMoto(initiales,dossierInitial?.sous_type??dossierInitial?.produit)?"moto":dossierInitial?.produit??"");
 const [assurance,setAssurance]=useState(()=>dossierInitial?.produit==="moto"?"automobile":dossierInitial?.produit??"");
 const [proprietaireDefini,setProprietaireDefini]=useState(!!dossierInitial);
 const [chauffeurDefini,setChauffeurDefini]=useState(!!dossierInitial);
 const [contextePret,setContextePret]=useState(!clientInitial||!!dossierInitial);
 const [apporteur,setApporteur]=useState(()=>dossierInitial?.saisie_backoffice?.affaire_directe===true?"direct":String(dossierInitial?.saisie_backoffice?.apporteur_id??(dossierInitial?.saisie_backoffice?.apporteur_libelle?"apporte":"")));
 const [nomApporteur,setNomApporteur]=useState(()=>String(dossierInitial?.saisie_backoffice?.apporteur_libelle??""));
 const [pourAutrui,setPourAutrui]=useState(()=>objetAgence(initiales.beneficiaire).pour_autrui===true);
 const [autreAssure,setAutreAssure]=useState(()=>lecturePersonne(objetAgence(initiales.assure)));
 const [conducteurDistinct,setConducteurDistinct]=useState(()=>roleConducteurDepuisDonnees(initiales)!=="souscripteur");
 const [conducteurEstAssure,setConducteurEstAssure]=useState(()=>roleConducteurDepuisDonnees(initiales)==="assure");
 const [conducteur,setConducteur]=useState(()=>lecturePersonne(objetAgence(initiales.conducteur)));
 const [vehicule,setVehicule]=useState(()=>lectureVehicule(initiales));
 const [dateEffet,setDateEffet]=useState(()=>String(couvertureInitiale.date_effet_souhaitee??initiales.date_effet??""));
 const [duree,setDuree]=useState(()=>couvertureInitiale.duree_mois?String(couvertureInitiale.duree_mois):"");
 const [vignette,setVignette]=useState(()=>(initiales.possede_dta??initiales.possede_vignette)===true?"oui":(initiales.possede_dta??initiales.possede_vignette)===false?"non":"");
 const [garanties,setGaranties]=useState<string[]>(()=>{
   const choix=Array.isArray(couvertureInitiale.garanties)?couvertureInitiale.garanties.filter((g):g is string=>typeof g==="string"):[];
   return donneesMoto(initiales,dossierInitial?.produit)||dossierInitial?.sous_type==="moto_deux_trois_roues"?normaliserGarantiesMoto(choix):[...new Set(["responsabilite_civile","defense_et_recours",...choix])];
 });
 const [autres,setAutres]=useState<Record<string,string>>(()=>Object.fromEntries(Object.entries(objetAgence(initiales.informations_risque)).filter((e):e is [string,string]=>typeof e[1]==="string")));
 const [membres,setMembres]=useState<MembreSante[]>(()=>lectureMembres(initiales));
 const [notes,setNotes]=useState(()=>String(initiales.notes_gestionnaire??""));
 const [erreur,setErreur]=useState("");
 const [envoi,setEnvoi]=useState(false);
 const [version,setVersion]=useState(0);
 const [identifiant]=useState(()=>crypto.randomUUID());
 const [enregistrement,setEnregistrement]=useState<DetailDemandeClient|null>(dossierInitial??null);
 const [modifie,setModifie]=useState(false);
 const signalerModification=()=>{setModifie(true);onModifie(true)};
 const soumission=useRef(false);
 const erreurRef=useRef<HTMLDivElement>(null);
 const vehiculeMotorise=assurance==="automobile";
 const moto=produit==="moto";
 const categoriesVoiture=categoriesVoitureAgence(parametres?.categories??{},vehicule.usage);
 const categoriesUsage=moto?CATEGORIES_MOTO_AGENCE:categoriesVoiture;
 const poidsTotal=calculerPoidsTotal(vehicule.charge_utile_kg,vehicule.poids_vide_kg);
 const chauffeurAssure=vehiculeMotorise&&pourAutrui&&conducteurDistinct&&conducteurEstAssure;
 const roleConducteur=!conducteurDistinct?"souscripteur":chauffeurAssure?"assure":"autre";
 const chauffeur=roleConducteur==="souscripteur"?client:roleConducteur==="assure"?autreAssure:conducteur;
 const assurancePrete=!!parametres&&contextePret&&!!assurance;
 const vehiculePret=assurancePrete&&!!produit;
 const personnesPretes=vehiculePret&&(vehiculeMotorise||proprietaireDefini);
 useEffect(()=>{onProgression({assurance:assurancePrete,vehicule:vehiculePret,personnes:personnesPretes,motorise:vehiculeMotorise})},[assurancePrete,vehiculePret,personnesPretes,vehiculeMotorise,onProgression]);
 const choisirProduit=(valeur:string)=>{
   if(valeur===produit)return;
   setProduit(valeur);setProprietaireDefini(false);setChauffeurDefini(false);setPourAutrui(false);setConducteurDistinct(false);setConducteurEstAssure(false);setMembres([]);setDateEffet("");setVehicule(vehiculeAgenceVide());setDuree("");setGaranties(valeur==="moto"?normaliserGarantiesMoto([]):["responsabilite_civile","defense_et_recours"]);setAutres({});signalerModification();
 };
 const choisirAssurance=(valeur:string)=>{
   if(envoi||lectureSeule&&valeur!==assurance)return;
   if(valeur!==assurance){setAssurance(valeur);choisirProduit(valeur==="automobile"?"":valeur)}
   onEtape(valeur==="automobile"?"vehicule":"personnes");
 };
 const choisirVehicule=(nouveauProduit:string)=>{
   if(envoi||lectureSeule&&nouveauProduit!==produit)return;
   if(!lectureSeule)choisirProduit(nouveauProduit);
   onEtape("saisie");
 };
 const changerProprietaireDistinct=(valeur:boolean)=>{setPourAutrui(valeur);if(!valeur)setConducteurEstAssure(false)};
 const changerChauffeurDistinct=(valeur:boolean)=>{setConducteurDistinct(valeur);if(!valeur)setConducteurEstAssure(false)};
 const choisirAssure=(valeur:"souscripteur"|"autre")=>{
   if(proprietaireDefini&&pourAutrui===(valeur==="autre"))return;
   setPourAutrui(valeur==="autre");setProprietaireDefini(true);setChauffeurDefini(false);setConducteurDistinct(false);setConducteurEstAssure(false);signalerModification();
 };
 const choisirChauffeur=(valeur:"souscripteur"|"assure"|"autre")=>{if(chauffeurDefini&&roleConducteur===valeur)return;setConducteurDistinct(valeur!=="souscripteur");setConducteurEstAssure(valeur==="assure");setChauffeurDefini(true);signalerModification()};
 const reprendre=(ancien:SourceAgence)=>{
   const data=ancien.donnees,couverture=objetAgence(data.couverture),benef=objetAgence(data.beneficiaire),profil=objetAgence(data.conducteur);
   const souscripteur=lecturePersonne(objetAgence(data.souscripteur));
   setClient(courant=>{
     const reprise={...courant};
     for(const cle of Object.keys(reprise) as (keyof PersonneAgence)[])if(!reprise[cle]&&souscripteur[cle])reprise[cle]=souscripteur[cle];
     if(profil.est_souscripteur!==false)for(const cle of ["date_naissance","profession","numero_permis","categorie_permis","permis_delivre_le","permis_valide_jusqu_au"] as const)if(!reprise[cle]&&typeof profil[cle]==="string")reprise[cle]=String(profil[cle]);
     return reprise;
   });
   setProduit(donneesMoto(data,ancien.produit)?"moto":ancien.produit);
   setAssurance(donneesMoto(data,ancien.produit)||ancien.produit==="automobile"?"automobile":ancien.produit);setProprietaireDefini(true);setChauffeurDefini(true);
   const valeurs=lectureVehicule(data);
   setVehicule(valeurs);setDuree(couverture.duree_mois?String(couverture.duree_mois):"");setDateEffet("");setVignette((data.possede_dta??data.possede_vignette)===true?"oui":(data.possede_dta??data.possede_vignette)===false?"non":"");
   const choix=Array.isArray(couverture.garanties)?couverture.garanties.filter((g):g is string=>typeof g==="string"):[];
   setGaranties(donneesMoto(data,ancien.produit)?normaliserGarantiesMoto(choix):[...new Set(["responsabilite_civile","defense_et_recours",...choix])]);
   setPourAutrui(benef.pour_autrui===true);if(benef.pour_autrui)setAutreAssure(lecturePersonne(objetAgence(data.assure)));
   const role=roleConducteurDepuisDonnees(data);setConducteurDistinct(role!=="souscripteur");setConducteurEstAssure(role==="assure");
   if(role==="autre")setConducteur(lecturePersonne(profil));
   if(role==="assure")setAutreAssure(v=>({...v,...lecturePersonne({...objetAgence(data.assure),...profil,prenom:profil.prenoms??profil.prenom??objetAgence(data.assure).prenom})}));
   setAutres(Object.fromEntries(Object.entries(objetAgence(data.informations_risque)).filter((e):e is [string,string]=>typeof e[1]==="string")));
 };
 useEffect(()=>{
   let actif=true;Promise.all([appelerAgence<ParametresAgence>("/parametres"),appelerSaisie<{id:string;code:string;nom:string}[]>("/apporteurs")]).then(([p,a])=>{if(actif){setParametres(p);setApporteurs(a)}}).catch(cause=>{if(actif)setErreur(String(cause))});return()=>{actif=false};
 },[version]);
 useEffect(()=>{
   if(!clientInitial||dossierInitial)return;let actif=true;
   appelerAgence<ContexteAgence>(`/clients/${clientInitial.id}`).then(c=>{if(!actif)return;setContexte(c);setClient(personneDepuisFiche(c.client));const reference=referenceSource??(c.dossiers.length===1?c.dossiers[0].reference:"");setSource(reference);const ancien=c.dossiers.find(d=>d.reference===reference);if(ancien)reprendre(ancien);setContextePret(true)}).catch(cause=>{if(actif)setErreur(String(cause))});return()=>{actif=false};
 },[clientInitial,referenceSource,dossierInitial,version]);
 const modifierVehicule=(cle:keyof VehiculeAgence,valeur:string|boolean)=>setVehicule(v=>({...v,[cle]:valeur}));
 const places=parametres?.places[vehicule.usage];
 const durees=moto?[2,3,4,6,8,12]:parametres?.durees[vehicule.usage]??[2,4,6,8,12];
 const lt=produit==="automobile"&&concerneLicenceTransport(vehicule.usage);
 const dta=produit==="automobile"?(vignette==="oui"?0:vignette==="non"&&vehicule.puissance_fiscale&&(!lt||vehicule.possede_licence_transport)?montantDta(vehicule.usage,Number(vehicule.puissance_fiscale),lt?vehicule.possede_licence_transport==="oui":null):undefined):undefined;
 const champVehicule=(cle:keyof VehiculeAgence,label:string,type="text",requis=true)=><label className="agency-field" htmlFor={`agence-vehicule-${cle}`} key={cle}><span>{label}{requis?" *":""}</span><Input id={`agence-vehicule-${cle}`} type={type} required={requis} min={type==="number"?cle==="charge_utile_kg"?0:1:undefined} max={cle==="puissance_fiscale"?99:cle==="nombre_places"?100:["charge_utile_kg","poids_vide_kg","cylindree_cm3"].includes(cle)?moto&&cle==="cylindree_cm3"?10000:100000:cle==="date_premiere_mise_circulation"?new Date().toLocaleDateString("en-CA"):undefined} step={type==="number"?1:undefined} maxLength={cle==="numero_chassis"?17:100} pattern={cle==="numero_chassis"?"[A-Z0-9]{17}":cle==="immatriculation"?moto?"[A-Z]{4} [0-9]{3} [A-Z]{2}":"[A-Z]{2} [0-9]{3} [A-Z]{2}":undefined} placeholder={cle==="immatriculation"?moto?"CEMT 551 EA":"LT 123 AB":undefined} value={String(vehicule[cle])} onChange={e=>modifierVehicule(cle,["numero_chassis","immatriculation"].includes(cle)?e.target.value.toUpperCase():e.target.value)}/></label>;
 const soumettre=async(e:FormEvent<HTMLFormElement>)=>{
   e.preventDefault();if(soumission.current||!parametres)return;
   if(etape!=="saisie"||!personnesPretes)return;
   if(enregistrement&&(!modifie||lectureSeule)){onEnregistre(enregistrement,false);return}
   if(!client.adresse_email.trim()||!client.nui.trim()){setErreur("L’adresse e-mail et le NIU du client sont obligatoires.");erreurRef.current?.focus();return}
   if(vehiculeMotorise&&!chauffeur.profession){setErreur("Choisissez le métier du chauffeur pour appliquer le tarif de la compagnie.");erreurRef.current?.focus();return}
   if(!dateEffetAutorisee(dateEffet)){setErreur("La date de prise d'effet doit être aujourd'hui ou une date future.");erreurRef.current?.focus();return}
   if(apporteur==="apporte"&&nomApporteur.trim().length<2){setErreur("Renseignez le nom de l’apporteur.");erreurRef.current?.focus();return}
   soumission.current=true;setEnvoi(true);onOccupation(true);setErreur("");
   try{
     let donnees:Record<string,unknown>={informations_risque:autres,notes_gestionnaire:notes,date_effet:dateEffet};
     if(vehiculeMotorise)donnees={notes_gestionnaire:notes,vehicule:{...vehicule,type_vehicule:moto?"moto_deux_trois_roues":"voiture",annee:Number(vehicule.date_premiere_mise_circulation.slice(0,4)),puissance_fiscale:Number(vehicule.puissance_fiscale||0),nombre_places:Number(vehicule.nombre_places),carrosserie:vehicule.carrosserie||null,cylindree_cm3:vehicule.cylindree_cm3?Number(vehicule.cylindree_cm3):null,charge_utile_kg:vehicule.charge_utile_kg!==""?Number(vehicule.charge_utile_kg):null,poids_vide_kg:vehicule.poids_vide_kg!==""?Number(vehicule.poids_vide_kg):null,poids_total_kg:poidsTotal,valeur_estimee:vehicule.valeur_estimee?Number(vehicule.valeur_estimee):null,possede_licence_transport:lt?vehicule.possede_licence_transport==="oui":null},couverture:{duree_mois:Number(duree),date_effet_souhaitee:dateEffet,garanties:moto?normaliserGarantiesMoto(garanties):garanties},possede_dta:vignette==="oui"};
     if(produit==="sante"){const assure=pourAutrui?autreAssure:client;donnees.healthRequest={insuredName:`${assure.nom} ${assure.prenom}`,insuredPeople:[{id:"principal",relationship:"principal",firstNames:assure.prenom,lastName:assure.nom,birthDate:assure.date_naissance,desiredStartDate:dateEffet},...membres]}}
     const clientApi=personneVersApi(client,{souscripteur:true,chauffeur:vehiculeMotorise&&!conducteurDistinct},moto);
     const assureApi=pourAutrui?personneVersApi(autreAssure,{souscripteur:false,chauffeur:chauffeurAssure,naissance:!vehiculeMotorise},moto):null;
     const conducteurApi=vehiculeMotorise&&roleConducteur==="autre"?personneVersApi(conducteur,{souscripteur:false,chauffeur:true},moto):null;
     const chemin=enregistrement?`/souscriptions/${encodeURIComponent(enregistrement.reference)}`:"/souscriptions";
     const detail=await appelerAgence<DetailDemandeClient>(chemin,enregistrement?"PATCH":"POST",{identifiant_saisie:identifiant,client_agence_id:enregistrement?.client.id??clientInitial?.id??null,reference_reprise:source||null,produit,client:clientApi,assure:assureApi,conducteur:conducteurApi,role_conducteur:vehiculeMotorise?roleConducteur:null,affaire_directe:apporteur==="direct",apporteur_id:["direct","apporte"].includes(apporteur)?null:apporteur,apporteur_nom:apporteur==="apporte"?nomApporteur.trim():null,donnees,...(enregistrement?{modifie_le_attendu:revisionCourante??enregistrement.modifie_le}:{})});
     setEnregistrement(detail);setModifie(false);onModifie(false);onEnregistre(detail,true);
   }catch(cause){setErreur(cause instanceof ErreurApi&&cause.statut===422&&cause.details.length?messageValidationAgence(cause.details):cause instanceof Error?cause.message:"L’enregistrement a échoué.");requestAnimationFrame(()=>erreurRef.current?.focus())}
   finally{soumission.current=false;setEnvoi(false);onOccupation(false)}
 };
 const carteGrise=vehiculeMotorise?<section className="agency-vehicle-section"><div className="agency-section-heading"><div><h3>Véhicule · informations de la carte grise</h3><p>Les caractéristiques du véhicule déterminent les tarifs compatibles.</p></div></div><div className="agency-native-grid">
       {champVehicule("marque","Marque")}{champVehicule("modele","Modèle / type")}{champVehicule("immatriculation","Immatriculation")}{champVehicule("date_premiere_mise_circulation","Première mise en circulation","date")}{champVehicule("numero_chassis","Numéro de châssis (17 caractères)")}
       <label className="agency-field" htmlFor="agence-vehicule-energie"><span>Énergie *</span><select id="agence-vehicule-energie" className="agency-select" required value={vehicule.energie} onChange={e=>modifierVehicule("energie",e.target.value)}><option value="">Sélectionner</option><option value="essence">Essence</option><option value={moto?"electrique":"diesel"}>{moto?"Électrique":"Diesel"}</option></select></label>
       {!moto&&champVehicule("puissance_fiscale","Puissance fiscale (CV)","number")}
       <label className="agency-field" htmlFor="agence-vehicule-carrosserie"><span>Carrosserie</span><select id="agence-vehicule-carrosserie" className="agency-select" value={vehicule.carrosserie} onChange={e=>modifierVehicule("carrosserie",e.target.value)}><option value="">Sélectionner</option>{(parametres?.carrosseries?.[moto?"moto":"voiture"]??[]).map(c=><option key={c} value={c}>{c}</option>)}</select></label>
       {champVehicule("cylindree_cm3","Cylindrée (cm³)","number",moto)}
       {champVehicule("charge_utile_kg","Charge utile (kg)","number",false)}
       {champVehicule("poids_vide_kg","Poids à vide (kg)","number",false)}
       <label className="agency-field" htmlFor="agence-vehicule-poids_total_kg"><span>Poids total calculé (kg)</span><Input id="agence-vehicule-poids_total_kg" type="number" readOnly value={poidsTotal??""} placeholder="Calcul automatique"/><small>Poids à vide + charge utile</small></label>
       <label className="agency-field" htmlFor="agence-vehicule-usage"><span>Catégorie / usage *</span><select id="agence-vehicule-usage" className="agency-select" required value={vehicule.usage} onChange={e=>{setVehicule(v=>({...v,usage:e.target.value,nombre_places:"",possede_licence_transport:""}));setDuree("")}}><option value="">Sélectionner</option>{Object.entries(categoriesUsage).map(([code,label])=><option key={code} value={code}>{label}</option>)}</select></label>
       {!moto&&places?<label className="agency-field" htmlFor="agence-vehicule-nombre_places"><span>Places, chauffeur compris *</span><select id="agence-vehicule-nombre_places" className="agency-select" required value={vehicule.nombre_places} onChange={e=>modifierVehicule("nombre_places",e.target.value)}><option value="">Sélectionner</option>{places.map(p=><option value={p} key={p}>{p} places</option>)}</select></label>:champVehicule("nombre_places","Places, chauffeur compris","number")}
       {!moto&&<label className="agency-field" htmlFor="agence-vehicule-zone"><span>Zone de circulation *</span><select id="agence-vehicule-zone" className="agency-select" required value={vehicule.zone_circulation_principale} onChange={e=>modifierVehicule("zone_circulation_principale",e.target.value)}><option value="">Sélectionner</option>{["A","B","C"].map(z=><option key={z}>{z}</option>)}</select></label>}
       {lt&&<ChoixOuiNon id="agence-vehicule-lt" libelle="Le véhicule possède-t-il une licence de transport (LT) ?" valeur={vehicule.possede_licence_transport===""?null:vehicule.possede_licence_transport==="oui"} onChange={valeur=>modifierVehicule("possede_licence_transport",valeur?"oui":"non")}/>}
       {champVehicule("valeur_estimee","Valeur vénale (FCFA)","number",false)}
     </div><div className="agency-inline-options"><label><input type="checkbox" checked={vehicule.possede_remorque} onChange={e=>modifierVehicule("possede_remorque",e.target.checked)}/> Présence d’une remorque</label><label><input type="checkbox" checked={vehicule.transporte_matieres_inflammables} onChange={e=>modifierVehicule("transporte_matieres_inflammables",e.target.checked)}/> Transport de matières inflammables</label></div>{dta!==undefined&&<p className="agency-info-note">DTA à ajouter : <strong>{dta.toLocaleString("fr-FR")} FCFA</strong>. {vignette==="oui"?"Le souscripteur a déjà sa vignette.":lt&&vehicule.possede_licence_transport==="non"?"Le tarif général s’applique en l’absence de licence de transport.":"Calculée selon les caractéristiques déclarées."}</p>}</section>:null;
 return <form onSubmit={e=>void soumettre(e)} onChange={signalerModification} className="agency-native-form">
   {lectureSeule&&<p className="agency-info-note">Un paiement ou un contrat est enregistré. Ces informations restent consultables et sont verrouillées.</p>}
   {erreur&&<div ref={erreurRef} role="alert" tabIndex={-1} className="agency-form-error"><strong>Vérifiez la saisie</strong><p className="whitespace-pre-line">{erreur}</p>{(!parametres||!contextePret)&&<Button type="button" variant="outline" onClick={()=>{setErreur("");setVersion(v=>v+1)}}>Réessayer</Button>}</div>}
   {etape==="assurance"&&<>
     {contexte&&contexte.dossiers.length>0&&<label className="agency-field" htmlFor="agence-source"><span>Informations à reprendre</span><select id="agence-source" className="agency-select" disabled={lectureSeule||envoi} value={source} onChange={e=>{setSource(e.target.value);const ancien=contexte.dossiers.find(d=>d.reference===e.target.value);if(ancien){reprendre(ancien);signalerModification()}else{choisirProduit("");setAssurance("")}}}><option value="">Nouveau véhicule ou nouvelle assurance</option>{contexte.dossiers.map(d=><option value={d.reference} key={d.reference}>{d.reference} · {d.libelle_produit} · {String(objetAgence(d.donnees.vehicule).immatriculation??"")}</option>)}</select></label>}
     <ChoixAssuranceAgence produits={parametres&&contextePret?parametres.produits:null} valeur={assurance} disabled={envoi} lectureSeule={lectureSeule} onChange={choisirAssurance}/>
   </>}
   {etape==="vehicule"&&<>
     <ChoixVehiculeAgence valeur={produit} categoriesVoiture={categoriesVoiture} disabled={envoi} lectureSeule={lectureSeule} onChange={choisirVehicule}/>
   </>}
   {etape==="personnes"&&<>
     <PersonnesConcerneesAgence motorise={vehiculeMotorise} assure={proprietaireDefini?pourAutrui?"autre":"souscripteur":null} chauffeur={chauffeurDefini?roleConducteur:null} disabled={lectureSeule||envoi} onAssure={choisirAssure} onChauffeur={choisirChauffeur}/>
     <div className="agency-actions"><Button type="button" disabled={!personnesPretes||envoi} onClick={()=>onEtape("saisie")}>{lectureSeule?"Consulter les personnes":"Renseigner les personnes"}<ArrowRight/></Button></div>
   </>}
   {etape==="saisie"&&personnesPretes&&<>
     <div className="agency-step-heading"><h2 tabIndex={-1}>Informations à renseigner</h2><p>{parametres?.produits[produit]}{vehiculeMotorise?` · ${moto?"Moto":"Voiture"}`:""} · Une seule fiche par personne.</p></div>
     <fieldset disabled={lectureSeule||envoi} className="agency-form-sections">
     {vehiculeMotorise&&<section className="agency-roles-box" aria-labelledby="agence-roles-titre">
       <h3 id="agence-roles-titre">Le client présent est le souscripteur</h3>
       <p>Par défaut, il est aussi l’assuré (titulaire de la carte grise) et le chauffeur du véhicule. Cochez uniquement ce qui est différent.</p>
       <label className="agency-role-option"><input type="checkbox" checked={pourAutrui} onChange={e=>changerProprietaireDistinct(e.target.checked)}/><span><strong>Le véhicule appartient à une autre personne</strong><small>Le titulaire de la carte grise figurera comme assuré sur la police.</small></span></label>
       <label className="agency-role-option"><input type="checkbox" checked={conducteurDistinct} onChange={e=>changerChauffeurDistinct(e.target.checked)}/><span><strong>Le véhicule est conduit par une autre personne</strong><small>Le permis du chauffeur sera demandé à la place de celui du souscripteur.</small></span></label>
       {pourAutrui&&conducteurDistinct&&<fieldset className="agency-role-driver"><legend>Qui conduit le véhicule ?</legend>
         <label><input type="radio" name="agence-qui-conduit" checked={conducteurEstAssure} onChange={()=>setConducteurEstAssure(true)}/>Le propriétaire du véhicule</label>
         <label><input type="radio" name="agence-qui-conduit" checked={!conducteurEstAssure} onChange={()=>setConducteurEstAssure(false)}/>Une autre personne</label>
       </fieldset>}
     </section>}
     <FichePersonneAgence prefixe="agence-client" titre={["Souscripteur",...(!pourAutrui?["assuré"]:[]),...(vehiculeMotorise&&!conducteurDistinct?["chauffeur"]:[])].join(" · ")} valeur={client} onChange={v=>{setClient(v);signalerModification()}} cni permis={vehiculeMotorise&&!conducteurDistinct} moto={moto} lectureSeule={lectureSeule} coordonneesObligatoires>{!pourAutrui&&carteGrise}</FichePersonneAgence>
     {pourAutrui&&<FichePersonneAgence prefixe="agence-assure" titre={vehiculeMotorise?chauffeurAssure?"Propriétaire du véhicule · assuré · chauffeur":"Propriétaire du véhicule · assuré":"Assuré"} valeur={autreAssure} onChange={v=>{setAutreAssure(v);signalerModification()}} permis={chauffeurAssure} moto={moto} naissanceObligatoire={!vehiculeMotorise} lectureSeule={lectureSeule}>{carteGrise}</FichePersonneAgence>}
     {conducteurDistinct&&vehiculeMotorise&&!chauffeurAssure&&<FichePersonneAgence prefixe="agence-conducteur" titre="Chauffeur" valeur={conducteur} onChange={v=>{setConducteur(v);signalerModification()}} lectureSeule={lectureSeule} permis moto={moto}/>}

     {(CHAMPS[produit]?.length??0)>0&&<section className="agency-intake-section"><h2>Informations sur le risque à assurer</h2><div className="agency-native-grid">{CHAMPS[produit].map(c=><label key={c.cle} htmlFor={`agence-risque-${c.cle}`} className="agency-field"><span>{c.label}{c.requis?" *":""}</span><Input id={`agence-risque-${c.cle}`} type={c.type??"text"} min={c.type==="number"?0:undefined} required={c.requis} value={autres[c.cle]??""} onChange={e=>setAutres(v=>({...v,[c.cle]:e.target.value}))}/></label>)}</div></section>}
     {produit==="sante"&&<section className="agency-intake-section"><h2>Bénéficiaires santé</h2><p>La personne assurée est reprise comme assuré principal. Ajoutez les bénéficiaires à couvrir.</p>{membres.map((m,index)=><div className="agency-family-row" key={m.id}><label className="agency-field">Lien<select className="agency-select" value={m.relationship} onChange={e=>setMembres(v=>v.map((x,i)=>i===index?{...x,relationship:e.target.value as MembreSante["relationship"]}:x))}><option value="spouse">Conjoint</option><option value="child">Enfant</option></select></label>{([['lastName','Nom'],['firstNames','Prénoms'],['birthDate','Date de naissance']] as const).map(([cle,label])=><label key={cle} className="agency-field">{label}<Input type={cle==="birthDate"?"date":"text"} required value={m[cle]} onChange={e=>setMembres(v=>v.map((x,i)=>i===index?{...x,[cle]:e.target.value}:x))}/></label>)}<Button type="button" variant="outline" onClick={()=>setMembres(v=>v.filter(x=>x.id!==m.id))}>Retirer</Button></div>)}<Button type="button" variant="outline" onClick={()=>setMembres(v=>[...v,{id:crypto.randomUUID(),relationship:v.some(m=>m.relationship==="spouse")?"child":"spouse",firstNames:"",lastName:"",birthDate:""}])}>Ajouter un bénéficiaire</Button></section>}
     <section className="agency-intake-section"><h2>Couverture et origine de l’affaire</h2><div className="agency-native-grid"><label className="agency-field" htmlFor="agence-date-effet"><span>Date d’effet souhaitée *</span><Input id="agence-date-effet" type="date" min={dateCouranteCameroun()} required value={dateEffet} onChange={e=>setDateEffet(e.target.value)}/></label>{vehiculeMotorise&&<label className="agency-field" htmlFor="agence-duree"><span>Durée de couverture *</span><select id="agence-duree" className="agency-select" required value={duree} onChange={e=>setDuree(e.target.value)}><option value="">Sélectionner</option>{durees.map(n=><option key={n} value={n}>{n} mois</option>)}</select></label>}{vehiculeMotorise&&<label className="agency-field" htmlFor="agence-date-echeance"><span>Date d’échéance</span><Input id="agence-date-echeance" type="date" readOnly value={dateEcheanceAssurance(dateEffet,Number(duree))} aria-describedby="agence-echeance-aide"/><small id="agence-echeance-aide">Calculée automatiquement, dernier jour couvert inclus.</small></label>}
       <label className="agency-field" htmlFor="agence-apporteur"><span>Origine de l’affaire *</span><select id="agence-apporteur" className="agency-select" required value={apporteur} onChange={e=>setApporteur(e.target.value)}><option value="">Sélectionner</option><option value="direct">Affaire directe</option><option value="apporte">Affaire apportée</option>{apporteurs.length>0&&<optgroup label="Apporteurs enregistrés">{apporteurs.map(a=><option value={a.id} key={a.id}>{a.code} — {a.nom}</option>)}</optgroup>}</select></label>
       {apporteur==="apporte"&&<label className="agency-field" htmlFor="agence-apporteur-nom"><span>Nom de l’apporteur *</span><Input id="agence-apporteur-nom" required minLength={2} maxLength={120} value={nomApporteur} onChange={e=>setNomApporteur(e.target.value)}/></label>}
       {vehiculeMotorise&&<ChoixOuiNon id="agence-dta" libelle="Le souscripteur a une vignette ?" valeur={vignette===""?null:vignette==="oui"} onChange={valeur=>setVignette(valeur?"oui":"non")}/>}
     </div>{vehiculeMotorise&&<fieldset className="agency-guarantees"><legend>Garanties souhaitées</legend>{Object.entries(moto?garantiesMoto:parametres?.garanties??{}).map(([code,label])=>{const obligatoire=(moto?["responsabilite_civile"]:["responsabilite_civile","defense_et_recours"]).includes(code);return <label key={code}><input type="checkbox" checked={garanties.includes(code)} disabled={obligatoire} onChange={e=>setGaranties(v=>e.target.checked?[...v,code]:v.filter(g=>g!==code))}/><span>{label}{obligatoire&&<small>Obligatoire</small>}</span></label>})}</fieldset>}
       <label className="agency-field mt-5" htmlFor="agence-notes"><span>Observations du gestionnaire</span><textarea id="agence-notes" className="agency-select" rows={3} maxLength={5000} value={notes} onChange={e=>setNotes(e.target.value)}/></label>
     </section>
     <div className="agency-intake-footer"><p>Les tarifs seront calculés par les compagnies à partir de ces informations.</p><Button type="submit" disabled={envoi||!parametres}>{envoi?<LoaderCircle className="animate-spin"/>:<ArrowRight/>}Enregistrer et afficher les offres</Button></div>
   </fieldset>
   {enregistrement&&<Button type="button" disabled={envoi||(!lectureSeule&&modifie)} variant="outline" onClick={()=>onEnregistre(enregistrement,false)}>Continuer vers les offres</Button>}
   </>}
 </form>;
}
