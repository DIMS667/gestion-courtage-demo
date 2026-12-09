import {useEffect,useRef,useState,type ReactNode} from "react";
import {ArrowLeft,Check,LoaderCircle} from "lucide-react";
import {toast} from "sonner";
import {Dialog,DialogContent,DialogDescription,DialogHeader,DialogTitle} from "@/components/ui/dialog";
import {Button} from "@/components/ui/button";
import {FormulaireAgence} from "./formulaire-agence";
import {apiBackoffice,appelerSaisie,televerserDocumentSaisie,type DetailDemandeClient,type OffreAssuranceBackoffice,type PaiementBackoffice,type ContratAssuranceBackoffice,type SuiviFractionnement} from "./services/api-backoffice";
import type {ClientAgence} from "./services/agence";
import "./souscription-agence.css";

export type RenduOffresAgence=(dossier:DetailDemandeClient,onChoix:(offre:OffreAssuranceBackoffice)=>Promise<void>)=>ReactNode;
export type RenduPaiementAgence=(dossier:DetailDemandeClient,offre:OffreAssuranceBackoffice,suivi:SuiviFractionnement|null,onConfirme:(paiement:PaiementBackoffice)=>void,onPlusTard:()=>void,onOccupation:(occupe:boolean)=>void)=>ReactNode;
type Etape="saisie"|"offre"|"paiement"|"police";
const ETAPES:Etape[]=["saisie","offre","paiement","police"];
const TITRES:Record<Etape,string>={saisie:"Informations",offre:"Offre",paiement:"Règlement",police:"Police"};

export function SouscriptionAgence({onFermer,onActualiser,onPreparerPolice,clientInitial,referenceSource,dossierInitial,renderOffres,renderPaiement}:{onFermer:()=>void;onActualiser:()=>void;onPreparerPolice:(contrat:ContratAssuranceBackoffice)=>void;clientInitial?:ClientAgence;referenceSource?:string;dossierInitial?:DetailDemandeClient;renderOffres:RenduOffresAgence;renderPaiement:RenduPaiementAgence}) {
 const [phase,setPhase]=useState<Etape>(dossierInitial?"offre":"saisie");
 const [dossier,setDossier]=useState<DetailDemandeClient|null>(dossierInitial??null);
 const [reference,setReference]=useState(dossierInitial?.reference??"");
 const [offre,setOffre]=useState<OffreAssuranceBackoffice|null>(null);
 const [suivi,setSuivi]=useState<SuiviFractionnement|null>(null);
 const [paiement,setPaiement]=useState<PaiementBackoffice|null>(null);
 const [contrat,setContrat]=useState<ContratAssuranceBackoffice|null>(null);
 const [justificatif,setJustificatif]=useState<File|null>(null);
 const [justificatifDepose,setJustificatifDepose]=useState(false);
 const [operation,setOperation]=useState(false);
 const [erreur,setErreur]=useState("");
 const [version,setVersion]=useState(0);
 const [reglementPret,setReglementPret]=useState(false);
 const occupe=useRef(false);
 const corps=useRef<HTMLDivElement>(null);
 useEffect(()=>{occupe.current=operation},[operation]);
 useEffect(()=>{corps.current?.scrollTo({top:0})},[phase]);
 useEffect(()=>{
   if(!reference)return;let actif=true;
   Promise.all([apiBackoffice.obtenirDemande(reference),apiBackoffice.listerOffresDemande(reference)]).then(([detail,offres])=>{
     if(!actif)return;setDossier(detail);const choisie=offres.find(o=>o.selectionnee);if(choisie){setOffre(choisie);setPhase("paiement")}
   }).catch(cause=>{if(actif)setErreur(cause instanceof Error?cause.message:"La souscription n’a pas pu être chargée.")});return()=>{actif=false};
 },[reference,version]);
 useEffect(()=>{
   if(!dossier||!offre)return;let actif=true;
   Promise.all([apiBackoffice.obtenirEcheancierPaiements(dossier.reference),apiBackoffice.listerPaiementsReels(),apiBackoffice.listerContratsReels()]).then(([echeancier,paiements,contrats])=>{
     if(!actif)return;if(echeancier&&echeancier.offre_id!==offre.id)throw new Error("L’offre retenue a changé. Rouvrez la souscription.");setSuivi(echeancier);
     const confirme=paiements.find(p=>p.demande_reference===dossier.reference&&p.offre_id===offre.id&&p.statut==="reussi");
     const existant=contrats.find(c=>c.demande_reference===dossier.reference);if(existant)setContrat(existant);if(confirme){setPaiement(confirme);setPhase("police")}setReglementPret(true);
   }).catch(cause=>{if(actif)setErreur(cause instanceof Error?cause.message:"Vérification des règlements impossible.")});return()=>{actif=false};
 },[dossier,offre,version]);
 const fermer=()=>{
   if(occupe.current)return;
   if(phase==="police"&&justificatif&&!justificatifDepose){setErreur("Joignez le justificatif avec « Terminer » avant de fermer.");return}
   if(phase!=="police"&&!window.confirm("Fermer cette souscription ? Les éléments enregistrés seront conservés, les saisies non enregistrées seront perdues."))return;
   onActualiser();onFermer();
 };
 const retenir=async(choisie:OffreAssuranceBackoffice)=>{if(!dossier)return;await appelerSaisie(`/demandes/${encodeURIComponent(dossier.reference)}/choix`,"POST",{offre_id:choisie.id,confirmation_client:true});setReglementPret(false);setOffre({...choisie,selectionnee:true});setPhase("paiement");onActualiser()};
 const deposerJustificatif=async()=>{if(!dossier||!justificatif||justificatifDepose)return;await televerserDocumentSaisie(dossier.reference,"reglement_justificatif",justificatif);setJustificatifDepose(true)};
 const confirmer=async(reglement:PaiementBackoffice)=>{setPaiement(reglement);setPhase("police");onActualiser();if(justificatif){setOperation(true);try{await deposerJustificatif()}catch(cause){setErreur(`Le paiement est enregistré. Le justificatif n’a pas pu être joint : ${String(cause)}`)}finally{setOperation(false)}}};
 const preparerPolice=async()=>{if(!dossier||operation)return;setOperation(true);setErreur("");try{await deposerJustificatif();const resultat=contrat??await apiBackoffice.preparerContrat(dossier.reference);setContrat(resultat);onActualiser();onPreparerPolice(resultat)}catch(cause){setErreur(cause instanceof Error?cause.message:"La préparation de la police a échoué.")}finally{setOperation(false)}};
 return <Dialog open onOpenChange={ouvert=>{if(!ouvert)fermer()}}><DialogContent className="agency-wizard-dialog" showCloseButton={!operation} onInteractOutside={event=>event.preventDefault()} onEscapeKeyDown={event=>{if(occupe.current)event.preventDefault()}}>
   <DialogHeader className="agency-wizard-header"><p className="eyebrow">Production · Souscription en agence</p><DialogTitle>{dossierInitial?"Reprendre la souscription":clientInitial?"Établir un autre contrat":"Nouvelle souscription"}</DialogTitle><DialogDescription>{dossier?.client.nom_complet??clientInitial?.nom_complet??"Renseignez les informations du client présent en agence et des pièces qu’il vous remet."}</DialogDescription></DialogHeader>
   <ol className="agency-wizard-steps" aria-label="Étapes de la souscription">{ETAPES.map((etape,index)=><li key={etape} aria-current={phase===etape?"step":undefined} className={ETAPES.indexOf(phase)>index?"is-done":""}><span>{ETAPES.indexOf(phase)>index?<Check size={15}/>:index+1}</span><strong>{TITRES[etape]}</strong></li>)}</ol>
   <div className="agency-wizard-body" ref={corps} aria-busy={operation}>
     {erreur&&<div role="alert" className="agency-form-error"><p>{erreur}</p><Button variant="outline" disabled={operation} onClick={()=>{setErreur("");setVersion(v=>v+1)}}>Réessayer</Button></div>}
     {phase==="saisie"&&<FormulaireAgence clientInitial={clientInitial} referenceSource={referenceSource} onOccupation={setOperation} onEnregistre={detail=>{setDossier(detail);setReference(detail.reference);setPhase("offre");onActualiser()}}/>}
     {phase==="offre"&&(dossier?renderOffres(dossier,retenir):<p role="status">Chargement des offres…</p>)}
     {phase==="paiement"&&(!reglementPret?<p role="status">Vérification du règlement…</p>:dossier&&offre&&<div className="grid gap-5"><Button variant="outline" disabled={operation} onClick={()=>{setPhase("offre");setOffre(null);setReglementPret(false)}}><ArrowLeft/>Précédent : offre</Button><label className="agency-field">Justificatif de paiement (facultatif)<input type="file" accept="application/pdf,image/jpeg,image/png" disabled={operation} onChange={e=>{setJustificatif(e.target.files?.[0]??null);setJustificatifDepose(false)}}/></label>{renderPaiement(dossier,offre,suivi,confirmer,()=>{toast.success("Souscription enregistrée. Le règlement pourra être ajouté depuis le tableau.");onActualiser();onFermer()},setOperation)}</div>)}
     {phase==="police"&&<section className="grid gap-5"><div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5"><h2 className="text-xl font-semibold">Paiement enregistré</h2>{paiement&&<p className="mt-2">{paiement.reference} · {paiement.montant_xaf.toLocaleString("fr-FR")} FCFA</p>}<p className="mt-2 text-sm">Vous pouvez maintenant préparer la police du client.</p></div>{justificatif&&!justificatifDepose&&<div className="grid gap-3 rounded-xl border p-4"><p>Justificatif à joindre : {justificatif.name}</p><label className="agency-field">Remplacer le justificatif<input type="file" accept="application/pdf,image/jpeg,image/png" disabled={operation} onChange={e=>{setJustificatif(e.target.files?.[0]??null);setErreur("")}}/></label><Button variant="outline" disabled={operation} onClick={()=>{setJustificatif(null);setErreur("")}}>Retirer le justificatif</Button></div>}<div className="agency-actions"><Button variant="outline" disabled={operation} onClick={async()=>{setOperation(true);try{await deposerJustificatif();onActualiser();onFermer()}catch(cause){setErreur(String(cause))}finally{setOperation(false)}}}>Terminer</Button><Button disabled={operation} onClick={()=>void preparerPolice()}>{operation&&<LoaderCircle className="animate-spin"/>}Préparer la police</Button></div></section>}
   </div>
 </DialogContent></Dialog>;
}
