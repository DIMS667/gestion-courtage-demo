import {useCallback,useEffect,useRef,useState,type ReactNode} from "react";
import {ArrowLeft,Check,LoaderCircle} from "lucide-react";
import {toast} from "sonner";
import {Dialog,DialogContent,DialogDescription,DialogHeader,DialogTitle} from "@/components/ui/dialog";
import {Button} from "@/components/ui/button";
import {FormulaireAgence} from "./formulaire-agence";
import {apiBackoffice,appelerSaisie,televerserDocumentSaisie,type DetailDemandeClient,type OffreAssuranceBackoffice,type PaiementBackoffice,type ContratAssuranceBackoffice,type SuiviFractionnement} from "./services/api-backoffice";
import type {ClientAgence} from "./services/agence";
import type {EtapeInformationsAgence,ProgressionInformationsAgence} from "./choix-parcours-agence";
import "./souscription-agence.css";

export type RenduOffresAgence=(dossier:DetailDemandeClient,onChoix:(offre:OffreAssuranceBackoffice)=>Promise<void>)=>ReactNode;
export type RenduPaiementAgence=(dossier:DetailDemandeClient,offre:OffreAssuranceBackoffice,suivi:SuiviFractionnement|null,onConfirme:(paiement:PaiementBackoffice)=>void,onPlusTard:()=>void,onOccupation:(occupe:boolean)=>void)=>ReactNode;
type Etape=EtapeInformationsAgence|"offre"|"paiement"|"police";
const TITRES:Record<Etape,string>={assurance:"Assurance",vehicule:"Véhicule",personnes:"Personnes",saisie:"Informations",offre:"Offre",paiement:"Règlement",police:"Police"};
const estEtapeInformations=(etape:Etape):etape is EtapeInformationsAgence=>["assurance","vehicule","personnes","saisie"].includes(etape);

export function SouscriptionAgence({onFermer,onActualiser,onPreparerPolice,clientInitial,referenceSource,dossierInitial,renderOffres,renderPaiement}:{onFermer:()=>void;onActualiser:()=>void;onPreparerPolice:(contrat:ContratAssuranceBackoffice)=>void;clientInitial?:ClientAgence;referenceSource?:string;dossierInitial?:DetailDemandeClient;renderOffres:RenduOffresAgence;renderPaiement:RenduPaiementAgence}) {
 const [phase,setPhase]=useState<Etape>(dossierInitial?"offre":"assurance");
 const [progression,setProgression]=useState<ProgressionInformationsAgence>({assurance:!!dossierInitial,vehicule:!!dossierInitial,personnes:!!dossierInitial,motorise:["automobile","moto"].includes(dossierInitial?.produit??"")});
 const signalerProgression=useCallback((valeur:ProgressionInformationsAgence)=>setProgression(valeur),[]);
 // Auto/moto : le client en agence est souscripteur, assuré et chauffeur par défaut ;
 // les exceptions se cochent dans la fiche, sans étape « Personnes ».
 const etapes:Etape[]=["assurance",...(progression.motorise?["vehicule" as const]:["personnes" as const]),"saisie","offre","paiement","police"];
 const precedente:Etape=({assurance:"assurance",vehicule:"assurance",personnes:"assurance",saisie:progression.motorise?"vehicule":"personnes",offre:"saisie",paiement:"offre",police:"paiement"} as const)[phase];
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
 const [brouillonModifie,setBrouillonModifie]=useState(false);
 const [navigationManuelle,setNavigationManuelle]=useState(false);
 const signalerModification=useCallback((valeur:boolean)=>setBrouillonModifie(valeur),[]);
 const occupe=useRef(false);
 const corps=useRef<HTMLDivElement>(null);
 useEffect(()=>{occupe.current=operation},[operation]);
 useEffect(()=>{
   corps.current?.scrollTo({top:0});
   if(!estEtapeInformations(phase))return;
   const image=requestAnimationFrame(()=>corps.current?.querySelector<HTMLElement>(".agency-step-heading h2")?.focus({preventScroll:true}));
   return()=>cancelAnimationFrame(image);
 },[phase]);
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
   }).catch(cause=>{if(actif)setErreur(cause instanceof Error?cause.message:"Vérification des règlements impossible.")});return()=>{actif=false};
 },[dossier,offre,version,navigationManuelle]);
 const fermer=()=>{
   if(occupe.current)return;
   if(paiement&&justificatif&&!justificatifDepose){setErreur("Joignez le justificatif avec « Terminer » avant de fermer.");return}
   if(phase!=="police"&&!window.confirm("Fermer cette souscription ? Les éléments enregistrés seront conservés, les saisies non enregistrées seront perdues."))return;
   onActualiser();onFermer();
 };
 const verrouille=!!paiement||!!contrat;
 const peutAller=(etape:Etape)=>{
   if(operation)return false;
   if(etape==="assurance")return true;
   if(etape==="vehicule")return progression.assurance&&progression.motorise;
   if(etape==="personnes")return progression.vehicule;
   if(etape==="saisie")return progression.personnes;
   if(brouillonModifie)return false;
   return etape==="offre"?!!dossier:etape==="paiement"?!!offre:verrouille;
 };
 const estComplete=(etape:Etape)=>etape==="assurance"?progression.assurance:etape==="vehicule"?progression.vehicule:etape==="personnes"?progression.personnes:etape==="saisie"?!!dossier&&!brouillonModifie:etape==="offre"?!!offre&&!brouillonModifie:etape==="paiement"?verrouille:contrat?.police_disponible;
 const aller=(etape:Etape)=>{if(!peutAller(etape))return;setNavigationManuelle(true);setErreur("");setPhase(etape)};
 const avancerInformations=(etape:EtapeInformationsAgence)=>{if(occupe.current)return;if(etape==="vehicule")setProgression(p=>({...p,motorise:true}));setNavigationManuelle(true);setErreur("");setPhase(etape)};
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
 const deposerJustificatif=async()=>{if(!dossier||!justificatif||justificatifDepose)return;await televerserDocumentSaisie(dossier.reference,"reglement_justificatif",justificatif);setJustificatifDepose(true)};
 const confirmer=async(reglement:PaiementBackoffice)=>{setPaiement(reglement);setPhase("police");onActualiser();if(justificatif){setOperation(true);try{await deposerJustificatif()}catch(cause){setErreur(`Le paiement est enregistré. Le justificatif n’a pas pu être joint : ${String(cause)}`)}finally{setOperation(false)}}};
 const preparerPolice=async()=>{if(!dossier||operation)return;setOperation(true);setErreur("");try{await deposerJustificatif();const resultat=contrat??await apiBackoffice.preparerContrat(dossier.reference);setContrat(resultat);onActualiser();onPreparerPolice(resultat)}catch(cause){setErreur(cause instanceof Error?cause.message:"La préparation de la police a échoué.")}finally{setOperation(false)}};
 return <Dialog open onOpenChange={ouvert=>{if(!ouvert)fermer()}}><DialogContent className="agency-wizard-dialog" showCloseButton={!operation} onInteractOutside={event=>event.preventDefault()} onEscapeKeyDown={event=>{if(occupe.current)event.preventDefault()}}>
   <DialogHeader className="agency-wizard-header"><p className="eyebrow">Production · Souscription en agence</p><DialogTitle>{dossierInitial?"Reprendre la souscription":clientInitial?"Établir un autre contrat":"Nouvelle souscription"}</DialogTitle><DialogDescription>{dossier?.client.nom_complet??clientInitial?.nom_complet??"Renseignez les informations du client présent en agence et des pièces qu’il vous remet."}</DialogDescription></DialogHeader>
   <ol className="agency-wizard-steps" aria-label="Étapes de la souscription">{etapes.map((etape,index)=><li key={etape} aria-current={phase===etape?"step":undefined} className={estComplete(etape)&&phase!==etape?"is-done":""}><button type="button" disabled={!peutAller(etape)} aria-current={phase===etape?"step":undefined} onClick={()=>aller(etape)}><span>{estComplete(etape)&&phase!==etape?<Check size={15}/>:index+1}</span><strong>{TITRES[etape]}</strong></button></li>)}</ol>
   <div className="agency-wizard-body" ref={corps} aria-busy={operation}>
     {erreur&&<div role="alert" className="agency-form-error"><p>{erreur}</p><Button variant="outline" disabled={operation} onClick={()=>{setErreur("");setVersion(v=>v+1)}}>Réessayer</Button></div>}
     {phase!=="assurance"&&<Button className="mb-5" type="button" variant="outline" disabled={operation} onClick={()=>aller(precedente)}><ArrowLeft/>Précédent : {TITRES[precedente].toLocaleLowerCase("fr")}</Button>}
     <div hidden={!estEtapeInformations(phase)}><FormulaireAgence etape={estEtapeInformations(phase)?phase:"saisie"} onEtape={avancerInformations} onProgression={signalerProgression} clientInitial={clientInitial} referenceSource={referenceSource} dossierInitial={dossierInitial} revisionCourante={dossier?.modifie_le} lectureSeule={verrouille||!!offre&&!reglementPret} onModifie={signalerModification} onOccupation={setOperation} onEnregistre={enregistrerInformations}/></div>
     {dossier&&<div hidden={phase!=="offre"}>{verrouille&&<p className="agency-info-note">L’offre est verrouillée. Vous pouvez consulter les propositions.</p>}<fieldset key={dossier.modifie_le} disabled={verrouille||operation} className="agency-form-sections">{renderOffres(dossier,retenir)}</fieldset>{offre&&<Button type="button" className="mt-5" disabled={operation} onClick={()=>aller("paiement")}>Continuer vers le règlement</Button>}</div>}
     {offre&&dossier&&<div hidden={phase!=="paiement"}>{!reglementPret?<p role="status">Vérification du règlement…</p>:verrouille?<section className="grid gap-5"><h2 className="text-xl font-semibold">{paiement?"Paiement déjà enregistré":"Contrat déjà en préparation"}</h2>{paiement&&<p>{paiement.reference} · {paiement.montant_xaf.toLocaleString("fr-FR")} FCFA</p>}<p>Le règlement et le choix de l’offre sont verrouillés.</p><Button type="button" onClick={()=>aller("police")}>Continuer vers la police</Button></section>:<div className="grid gap-5"><label className="agency-field">Justificatif de paiement (facultatif)<input type="file" accept="application/pdf,image/jpeg,image/png" disabled={operation} onChange={e=>{setJustificatif(e.target.files?.[0]??null);setJustificatifDepose(false)}}/></label><div key={offre.id}>{renderPaiement(dossier,offre,suivi,confirmer,()=>{toast.success("Souscription enregistrée. Le règlement pourra être ajouté depuis le tableau.");onActualiser();onFermer()},setOperation)}</div></div>}</div>}
     {phase==="police"&&<section className="grid gap-5"><div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5"><h2 className="text-xl font-semibold">{paiement?"Paiement enregistré":"Contrat en préparation"}</h2>{paiement&&<p className="mt-2">{paiement.reference} · {paiement.montant_xaf.toLocaleString("fr-FR")} FCFA</p>}<p className="mt-2 text-sm">Vous pouvez maintenant préparer la police du client.</p></div>{justificatif&&!justificatifDepose&&<div className="grid gap-3 rounded-xl border p-4"><p>Justificatif à joindre : {justificatif.name}</p><label className="agency-field">Remplacer le justificatif<input type="file" accept="application/pdf,image/jpeg,image/png" disabled={operation} onChange={e=>{setJustificatif(e.target.files?.[0]??null);setErreur("")}}/></label><Button variant="outline" disabled={operation} onClick={()=>{setJustificatif(null);setErreur("")}}>Retirer le justificatif</Button></div>}<div className="agency-actions"><Button variant="outline" disabled={operation} onClick={async()=>{setOperation(true);try{await deposerJustificatif();onActualiser();onFermer()}catch(cause){setErreur(String(cause))}finally{setOperation(false)}}}>Terminer</Button><Button disabled={operation} onClick={()=>void preparerPolice()}>{operation&&<LoaderCircle className="animate-spin"/>}Préparer la police</Button></div></section>}
   </div>
 </DialogContent></Dialog>;
}
