import {useCallback,useEffect,useRef,useState,type ReactNode} from "react";
import {ArrowLeft,Check,X} from "lucide-react";
import {toast} from "sonner";
import {Dialog,DialogContent,DialogDescription,DialogHeader,DialogTitle} from "@/components/ui/dialog";
import {Button} from "@/components/ui/button";
import {SaisieAgence} from "./saisie-agence/saisie-agence";
import {PoliceAgence,ReglementAgence,ReglementVerrouille} from "./reglement-agence/reglement-agence";
import {apiBackoffice,appelerSaisie,type DetailDemandeClient,type OffreAssuranceBackoffice,type PaiementBackoffice,type ContratAssuranceBackoffice,type SuiviFractionnement} from "./services/api-backoffice";
import type {ClientAgence, RenouvellementAgence} from "./services/agence";
import "./souscription-agence.css";

export type RenduOffresAgence=(dossier:DetailDemandeClient,onChoix:(offre:OffreAssuranceBackoffice)=>Promise<void>)=>ReactNode;
type Etape="informations"|"offre"|"paiement"|"police";
const ETAPES:Etape[]=["informations","offre","paiement","police"];
const TITRES:Record<Etape,string>={informations:"Informations",offre:"Offre",paiement:"Règlement",police:"Police"};
const PRECEDENTES:Record<Etape,Etape>={informations:"informations",offre:"informations",paiement:"offre",police:"paiement"};

const initiales=(nom:string)=>nom.split(/\s+/).filter(Boolean).slice(0,2).map(mot=>mot[0]).join("").toUpperCase()||"FU";

export function SouscriptionAgence({onFermer,onActualiser,clientInitial,referenceSource,renouvellement,dossierInitial,renderOffres}:{onFermer:()=>void;onActualiser:()=>void;clientInitial?:ClientAgence;referenceSource?:string;renouvellement?:RenouvellementAgence;dossierInitial?:DetailDemandeClient;renderOffres:RenduOffresAgence}) {
 const [phase,setPhase]=useState<Etape>(dossierInitial?"offre":"informations");
 const precedente=PRECEDENTES[phase];
 const [dossier,setDossier]=useState<DetailDemandeClient|null>(dossierInitial??null);
 const [reference,setReference]=useState(dossierInitial?.reference??"");
 const [offre,setOffre]=useState<OffreAssuranceBackoffice|null>(null);
 const [suivi,setSuivi]=useState<SuiviFractionnement|null>(null);
 const [paiement,setPaiement]=useState<PaiementBackoffice|null>(null);
 const [contrat,setContrat]=useState<ContratAssuranceBackoffice|null>(null);
 const [emission,setEmission]=useState(false);
 const [erreurEmission,setErreurEmission]=useState("");
 const emissionDemandee=useRef<string|null>(null);
 const actualiser=useRef(onActualiser);
 const [operation,setOperation]=useState(false);
 const [erreur,setErreur]=useState("");
 const [version,setVersion]=useState(0);
 const [reglementPret,setReglementPret]=useState(false);
 const [brouillonModifie,setBrouillonModifie]=useState(false);
 const [navigationManuelle,setNavigationManuelle]=useState(false);
 const signalerModification=useCallback((valeur:boolean)=>setBrouillonModifie(valeur),[]);
 const occupe=useRef(false);
 const corps=useRef<HTMLDivElement>(null);
 useEffect(()=>{occupe.current=operation||emission},[operation,emission]);
 useEffect(()=>{actualiser.current=onActualiser});
 const emettrePolice=useCallback(async(referenceDossier:string)=>{
   emissionDemandee.current=referenceDossier;setEmission(true);setErreurEmission("");
   try{setContrat(await apiBackoffice.emettrePoliceAgence(referenceDossier));actualiser.current()}
   catch(cause){setErreurEmission(cause instanceof Error?cause.message:"La police n’a pas pu être établie.")}
   finally{setEmission(false)}
 },[]);
 useEffect(()=>{corps.current?.scrollTo({top:0})},[phase]);
 useEffect(()=>{
   if(!reference)return;let actif=true;
   Promise.all([apiBackoffice.obtenirDemande(reference),apiBackoffice.listerOffresDemande(reference)]).then(([detail,offres])=>{
     if(!actif)return;setDossier(detail);const choisie=offres.find(o=>o.selectionnee);if(choisie){setOffre(choisie);if(!navigationManuelle)setPhase("paiement")}
   }).catch(cause=>{if(actif)setErreur(cause instanceof Error?cause.message:"La souscription n’a pas pu être chargée.")});return()=>{actif=false};
 },[reference,version,navigationManuelle]);
 useEffect(()=>{
   if(!dossier||!offre)return;let actif=true;
   Promise.all([apiBackoffice.obtenirEcheancierPaiements(dossier.reference),apiBackoffice.listerPaiementsReels(),apiBackoffice.listerContratsReels()]).then(([echeancier,paiements,contrats])=>{
     if(!actif)return;if(echeancier&&echeancier.offre_id!==offre.id)throw new Error("L’offre retenue a changé. Rouvrez la souscription.");setSuivi(echeancier);
     const confirme=paiements.find(p=>p.demande_reference===dossier.reference&&p.offre_id===offre.id&&p.statut==="reussi");
     const existant=contrats.find(c=>c.demande_reference===dossier.reference);setContrat(existant??null);setPaiement(confirme??null);if((confirme||existant)&&!navigationManuelle)setPhase("police");setReglementPret(true);
     if(confirme&&existant?.statut!=="actif"&&emissionDemandee.current!==dossier.reference)void emettrePolice(dossier.reference);
   }).catch(cause=>{if(actif)setErreur(cause instanceof Error?cause.message:"Vérification des règlements impossible.")});return()=>{actif=false};
 },[dossier,offre,version,navigationManuelle,emettrePolice]);
 const nomClient=dossier?.client.nom_complet??clientInitial?.nom_complet??"";
 const renouvellementDossier=(dossier??dossierInitial)?.saisie_backoffice?.renouvellement as {assureur?:unknown}|undefined;
 const assureurRenouvellement=renouvellement?.assureur??(typeof renouvellementDossier?.assureur==="string"?renouvellementDossier.assureur:"");
 const fermer=()=>{
   if(occupe.current)return;
   if(phase!=="police"&&!window.confirm("Fermer cette souscription ? Les éléments enregistrés seront conservés, les saisies non enregistrées seront perdues."))return;
   onActualiser();onFermer();
 };
 const verrouille=!!paiement||!!contrat;
 const peutAller=(etape:Etape)=>{
   if(operation)return false;
   if(etape==="informations")return true;
   if(brouillonModifie)return false;
   return etape==="offre"?!!dossier:etape==="paiement"?!!offre:verrouille;
 };
 const estComplete=(etape:Etape)=>etape==="informations"?!!dossier&&!brouillonModifie:etape==="offre"?!!offre&&!brouillonModifie:etape==="paiement"?verrouille:contrat?.statut==="actif";
 const aller=(etape:Etape)=>{if(!peutAller(etape))return;setNavigationManuelle(true);setErreur("");setPhase(etape)};
 const enregistrerInformations=(detail:DetailDemandeClient,modifie:boolean)=>{
   if(modifie){setOffre(null);setPaiement(null);setContrat(null);setReglementPret(false);setDossier(detail);setReference(detail.reference);setVersion(v=>v+1);onActualiser()}
   setNavigationManuelle(true);setPhase("offre");
 };
 const retenir=async(choisie:OffreAssuranceBackoffice)=>{
   if(!dossier||verrouille||operation)return;
   setOperation(true);
   try{
     await appelerSaisie(`/demandes/${encodeURIComponent(dossier.reference)}/choix`,"POST",{offre_id:choisie.id,confirmation_client:true});
     setReglementPret(false);setOffre({...choisie,selectionnee:true});setNavigationManuelle(false);setPhase("paiement");onActualiser();
     setDossier(await apiBackoffice.obtenirDemande(dossier.reference));
   }finally{setOperation(false)}
 };
 const confirmer=(reglement:PaiementBackoffice)=>{setPaiement(reglement);setNavigationManuelle(true);setPhase("police");onActualiser();if(dossier)void emettrePolice(dossier.reference)};
 return <Dialog open onOpenChange={ouvert=>{if(!ouvert)fermer()}}><DialogContent className="agency-wizard-dialog" showCloseButton={false} onInteractOutside={event=>event.preventDefault()} onEscapeKeyDown={event=>{if(occupe.current)event.preventDefault()}}>
   <DialogHeader className="agency-wizard-header">
     <div className="agency-wizard-identite">
       <span className="agency-wizard-avatar" aria-hidden="true">{initiales(nomClient)}</span>
       <div className="min-w-0">
         <p className="agency-wizard-eyebrow">{assureurRenouvellement?"Renouvellement · même véhicule, même compagnie":dossierInitial?"Reprise d’une souscription":clientInitial?"Nouveau contrat · client connu":"Souscription en agence"}</p>
         <DialogTitle>{nomClient||"Nouvelle souscription"}{dossier&&<span className="agency-wizard-produit"> · {dossier.libelle_produit}</span>}</DialogTitle>
         <DialogDescription className="sr-only">Saisie de la souscription du client présent en agence, de ses informations jusqu’à la police.</DialogDescription>
       </div>
     </div>
     <Button type="button" variant="outline" disabled={operation} onClick={fermer}><X/>Fermer</Button>
   </DialogHeader>
   <nav className="agency-wizard-steps" aria-label="Étapes de la souscription"><ol>{ETAPES.map((etape,index)=>{const faite=estComplete(etape)&&phase!==etape;const courante=phase===etape;return <li key={etape} className={faite?"is-done":courante?"is-current":""}><button type="button" disabled={!peutAller(etape)} aria-current={courante?"step":undefined} onClick={()=>aller(etape)}><span className="agency-wizard-step-state">{faite&&<Check size={12} aria-hidden="true"/>}Étape {index+1}{faite?" · terminée":courante?" · en cours":""}</span><strong>{TITRES[etape]}</strong></button></li>})}</ol></nav>
   <div className="agency-wizard-body" ref={corps} aria-busy={operation}>
     {erreur&&<div role="alert" className="agency-form-error"><p>{erreur}</p><Button variant="outline" disabled={operation} onClick={()=>{setErreur("");setVersion(v=>v+1)}}>Réessayer</Button></div>}
     {phase==="offre"&&<Button className="mb-5" type="button" variant="outline" disabled={operation} onClick={()=>aller(precedente)}><ArrowLeft/>Précédent : {TITRES[precedente].toLocaleLowerCase("fr")}</Button>}
     <div hidden={phase!=="informations"}><SaisieAgence actif={phase==="informations"} clientInitial={clientInitial} referenceSource={referenceSource} renouvellement={renouvellement} dossierInitial={dossierInitial} revisionCourante={dossier?.modifie_le} lectureSeule={verrouille||!!offre&&!reglementPret} onModifie={signalerModification} onOccupation={setOperation} onEnregistre={enregistrerInformations}/></div>
     {dossier&&<div hidden={phase!=="offre"}>{verrouille&&<p className="agency-info-note">L’offre est verrouillée. Vous pouvez consulter les propositions.</p>}{assureurRenouvellement&&<p className="agency-info-note mb-5">Renouvellement : seules les offres de <strong>{assureurRenouvellement}</strong>, la compagnie du contrat renouvelé, sont proposées.</p>}<fieldset key={dossier.modifie_le} disabled={verrouille||operation} className="agency-form-sections">{renderOffres(dossier,retenir)}</fieldset>{offre&&<Button type="button" className="mt-5" disabled={operation} onClick={()=>aller("paiement")}>Continuer vers le règlement</Button>}</div>}
     {offre&&dossier&&<div hidden={phase!=="paiement"}>{!reglementPret?<p role="status">Vérification du règlement…</p>:verrouille?<ReglementVerrouille dossier={dossier} offre={offre} paiement={paiement} onContinuer={()=>aller("police")}/>:<ReglementAgence key={offre.id} dossier={dossier} offre={offre} suivi={suivi} onConfirme={confirmer} onPlusTard={()=>{toast.success("Souscription enregistrée. Le règlement pourra être ajouté depuis le tableau.");onActualiser();onFermer()}} onOccupation={setOperation} onChangerOffre={()=>aller("offre")}/>}</div>}
     {phase==="police"&&dossier&&<PoliceAgence dossier={dossier} offre={offre} paiement={paiement} contrat={contrat} emission={emission} erreurEmission={erreurEmission} onReessayer={()=>void emettrePolice(dossier.reference)} onTerminer={()=>{onActualiser();onFermer()}}/>}
   </div>
 </DialogContent></Dialog>;
}
