import {useEffect,useRef,useState,type ReactNode} from "react";
import {Check,LoaderCircle,ArrowLeft} from "lucide-react";
import {toast} from "sonner";
import {Dialog,DialogContent,DialogDescription,DialogHeader,DialogTitle} from "@/components/ui/dialog";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {apiBackoffice,appelerSaisie,televerserDocumentSaisie,type ClientBackoffice,type ContexteClientAgence,type DossierReutilisableAgence,type RepriseDossierAgence,type DetailDemandeClient,type OffreAssuranceBackoffice,type PaiementBackoffice,type ContratAssuranceBackoffice,type SuiviFractionnement} from "./services/api-backoffice";
import "./souscription-agence.css";

export type RenduOffresAgence=(dossier:DetailDemandeClient,onChoix:(offre:OffreAssuranceBackoffice)=>Promise<void>)=>ReactNode;
export type RenduPaiementAgence=(dossier:DetailDemandeClient,offre:OffreAssuranceBackoffice,suivi:SuiviFractionnement|null,onConfirme:(paiement:PaiementBackoffice)=>void,onPlusTard:()=>void,onOccupation:(occupe:boolean)=>void)=>ReactNode;
type Etape="client"|"origine"|"informations"|"offre"|"paiement"|"police";
const ETAPES:Etape[]=["client","origine","informations","offre","paiement","police"];
const TITRES:Record<Etape,string>={client:"Client",origine:"Apporteur",informations:"Informations",offre:"Offre",paiement:"Paiement",police:"Police"};
type Apporteur={id:string;code:string;nom:string};

export function SouscriptionAgence({onFermer,onActualiser,onPreparerPolice,clientInitial,referenceSource,dossierInitial,renderOffres,renderPaiement}:{onFermer:()=>void;onActualiser:()=>void;onPreparerPolice:(contrat:ContratAssuranceBackoffice)=>void;clientInitial?:ClientBackoffice;referenceSource?:string;dossierInitial?:DetailDemandeClient;renderOffres:RenduOffresAgence;renderPaiement:RenduPaiementAgence}) {
  const [phase,setPhase]=useState<Etape>(dossierInitial?"offre":clientInitial?"origine":"client");
  const [client,setClient]=useState<ClientBackoffice|null>(clientInitial??null);
  const [fiche,setFiche]=useState({nom_complet:"",adresse_email:"",numero_telephone:"",adresse:"",ville:""});
  const [apporteurs,setApporteurs]=useState<Apporteur[]>([]);
  const [choixApporteur,setChoixApporteur]=useState("");
  const [nouvelApporteur,setNouvelApporteur]=useState({code:"",nom:""});
  const [dossiers,setDossiers]=useState<DossierReutilisableAgence[]>([]);
  const [contextePret,setContextePret]=useState(!clientInitial||Boolean(dossierInitial));
  const [sourceReference,setSourceReference]=useState(referenceSource??(clientInitial?"":"nouveau"));
  const [reprise,setReprise]=useState<RepriseDossierAgence|null>(null);
  const [formulaireMonte,setFormulaireMonte]=useState(false);
  const [dossier,setDossier]=useState<DetailDemandeClient|null>(dossierInitial??null);
  const [referenceEnregistree,setReferenceEnregistree]=useState(dossierInitial?.reference??"");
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
  const frame=useRef<HTMLIFrameElement>(null);
  const corps=useRef<HTMLDivElement>(null);
  const envoi=useRef(false);
  const occupe=useRef(false);
  useEffect(()=>{occupe.current=operation},[operation]);
  const [canal]=useState(()=>crypto.randomUUID());
  const [identifiant]=useState(()=>crypto.randomUUID());
  const [hauteur,setHauteur]=useState(800);
  const actualiserRef=useRef(onActualiser);
  useEffect(()=>{actualiserRef.current=onActualiser},[onActualiser]);
  const changerOccupation=setOperation;
  const origineReprise=reprise?.reference===sourceReference?reprise.apporteur:undefined;
  const apporteur=choixApporteur||(origineReprise?.affaire_directe?"direct":apporteurs.find(p=>p.id===origineReprise?.apporteur_id)?.id??"");
  const sourcePrete=sourceReference==="nouveau"||Boolean(sourceReference&&reprise?.reference===sourceReference);

  useEffect(()=>{corps.current?.scrollTo({top:0})},[phase]);
  useEffect(()=>{let actif=true;appelerSaisie<Apporteur[]>("/apporteurs").then(p=>{if(actif)setApporteurs(p)}).catch(cause=>{if(actif)setErreur(String(cause))});return()=>{actif=false}},[version]);
  useEffect(()=>{
    if(!clientInitial||dossierInitial)return;
    let actif=true;
    appelerSaisie<ContexteClientAgence>(`/clients/${clientInitial.id}/contexte`).then(contexte=>{
      if(!actif)return;
      setClient({...clientInitial,...contexte.client});setDossiers(contexte.dossiers);
      setSourceReference(referenceSource??(contexte.dossiers.length===1?contexte.dossiers[0].reference:contexte.dossiers.length?"":"nouveau"));
      setContextePret(true);setErreur("");
    }).catch(cause=>{if(actif)setErreur(cause instanceof Error?cause.message:"Chargement du client impossible.")});
    return()=>{actif=false};
  },[clientInitial,dossierInitial,referenceSource,version]);
  const clientId=client?.id;
  useEffect(()=>{
    if(!clientId||!sourceReference||sourceReference==="nouveau"||dossierInitial)return;
    let actif=true;
    appelerSaisie<RepriseDossierAgence>(`/clients/${clientId}/reprise/${encodeURIComponent(sourceReference)}`).then(source=>{if(actif){setReprise(source);setErreur("")}}).catch(cause=>{if(actif)setErreur(cause instanceof Error?cause.message:"Reprise du dossier impossible.")});
    return()=>{actif=false};
  },[clientId,sourceReference,dossierInitial,version]);
  useEffect(()=>{
    if(!referenceEnregistree)return;
    let actif=true;
    Promise.all([apiBackoffice.obtenirDemande(referenceEnregistree),apiBackoffice.listerOffresDemande(referenceEnregistree)]).then(([detail,offres])=>{
      if(!actif)return;setDossier(detail);
      const choisie=offres.find(o=>o.selectionnee);
      if(choisie){setOffre(choisie);setPhase("paiement")}
    }).catch(cause=>{if(actif)setErreur(cause instanceof Error?cause.message:"La souscription a été enregistrée, mais son chargement a échoué.")});
    return()=>{actif=false};
  },[referenceEnregistree,version]);
  useEffect(()=>{
    if(!dossier||!offre)return;
    let actif=true;
    Promise.all([apiBackoffice.obtenirEcheancierPaiements(dossier.reference),apiBackoffice.listerPaiementsReels(),apiBackoffice.listerContratsReels()]).then(([echeancier,paiements,contrats])=>{
      if(!actif)return;
      if(echeancier&&echeancier.offre_id!==offre.id)throw new Error("L’offre retenue a changé. Rouvrez la souscription.");
      setSuivi(echeancier);
      const confirme=paiements.find(p=>p.demande_reference===dossier.reference&&p.offre_id===offre.id&&p.statut==="reussi");
      const existant=contrats.find(c=>c.demande_reference===dossier.reference);
      if(existant)setContrat(existant);
      if(confirme){setPaiement(confirme);setPhase("police")}
      setReglementPret(true);
    }).catch(cause=>{if(actif)setErreur(cause instanceof Error?cause.message:"Vérification des règlements impossible.")});
    return()=>{actif=false};
  },[dossier,offre,version]);
  useEffect(()=>{
    if(!formulaireMonte||!client)return;
    let actif=true;
    const recevoir=async(event:MessageEvent)=>{
      if(event.origin!==location.origin||event.source!==frame.current?.contentWindow)return;
      const data=event.data;
      if(data?.type==="saisie:pret"){
        const noms=client.nom_complet.trim().split(/\s+/);
        frame.current?.contentWindow?.postMessage({type:"saisie:init",canal,reprise:sourceReference==="nouveau"?null:reprise,client:{id:client.id,firstName:noms.slice(0,-1).join(" "),lastName:noms.at(-1)??"",phone:client.numero_telephone,email:client.adresse_email,address:client.adresse,city:client.ville,preferences:{email:true,whatsapp:false,inApp:true}}},location.origin);
      }
      if(data?.type==="saisie:taille"&&data.canal===canal&&Number.isFinite(data.hauteur)){setHauteur(Math.min(25000,Math.max(400,Math.ceil(data.hauteur))));return}
      if(data?.type==="saisie:etape"&&data.canal===canal){corps.current?.scrollTo({top:0});return}
      if(data?.type!=="saisie:appel"||data.canal!==canal)return;
      try{
        let resultat:unknown;
        if(data.operation==="renouvellements")resultat=await appelerSaisie(`/clients/${client.id}/renouvellements`);
        else if(data.operation==="profil")resultat=await appelerSaisie(`/clients/${client.id}`,"PATCH",data.donnees);
        else if(data.operation==="automobile"||data.operation==="generale"){
          if(envoi.current)throw new Error("L’enregistrement est déjà en cours.");
          envoi.current=true;changerOccupation(true);
          try{resultat=await appelerSaisie(`/clients/${client.id}/demandes`,"POST",{identifiant_saisie:identifiant,type:data.operation,donnees:data.donnees,affaire_directe:apporteur==="direct",apporteur_id:apporteur==="direct"?null:apporteur,reference_reprise:sourceReference==="nouveau"?null:sourceReference})}
          finally{envoi.current=false;changerOccupation(false)}
          if(actif){setReferenceEnregistree((resultat as {reference:string}).reference);setPhase("offre");setFormulaireMonte(false);actualiserRef.current()}
        }else throw new Error("Opération de saisie invalide.");
        if(actif)frame.current?.contentWindow?.postMessage({type:"saisie:resultat",canal,id:data.id,resultat},location.origin);
      }catch(cause){if(actif)frame.current?.contentWindow?.postMessage({type:"saisie:resultat",canal,id:data.id,erreur:cause instanceof Error?cause.message:"Enregistrement impossible."},location.origin)}
    };
    window.addEventListener("message",recevoir);return()=>{actif=false;window.removeEventListener("message",recevoir)};
  },[formulaireMonte,client,apporteur,canal,identifiant,reprise,sourceReference,changerOccupation]);

  const fermer=()=>{
    if(occupe.current||envoi.current)return;
    if(phase==="police"&&justificatif&&!justificatifDepose){setErreur("Le paiement est enregistré. Joignez le justificatif avec « Terminer » avant de fermer.");return}
    if(phase!=="police"&&(client||Object.values(fiche).some(Boolean))&&!window.confirm("Fermer cette souscription ? Les éléments déjà enregistrés seront conservés, les saisies non enregistrées seront perdues."))return;
    onActualiser();onFermer();
  };
  const retenir=async(choisie:OffreAssuranceBackoffice)=>{
    if(!dossier)return;
    await appelerSaisie(`/demandes/${encodeURIComponent(dossier.reference)}/choix`,"POST",{offre_id:choisie.id,confirmation_client:true});
    setReglementPret(false);setOffre({...choisie,selectionnee:true});setPhase("paiement");onActualiser();
  };
  const confirmer=async(reglement:PaiementBackoffice)=>{
    setPaiement(reglement);setPhase("police");onActualiser();
    if(justificatif){changerOccupation(true);try{await deposerJustificatif()}catch(cause){setErreur(`Le paiement est enregistré. Le justificatif n’a pas pu être joint : ${String(cause)}`)}finally{changerOccupation(false)}}
  };
  const deposerJustificatif=async()=>{if(!dossier||!justificatif||justificatifDepose)return;await televerserDocumentSaisie(dossier.reference,"reglement_justificatif",justificatif);setJustificatifDepose(true)};
  const preparerPolice=async()=>{
    if(!dossier||operation)return;
    changerOccupation(true);setErreur("");
    try{await deposerJustificatif();const resultat=contrat??await apiBackoffice.preparerContrat(dossier.reference);setContrat(resultat);onActualiser();onPreparerPolice(resultat)}
    catch(cause){setErreur(cause instanceof Error?cause.message:"Le règlement reste enregistré. La préparation de la police a échoué.")}
    finally{changerOccupation(false)}
  };

  return <Dialog open onOpenChange={ouvert=>{if(!ouvert)fermer()}}><DialogContent className="agency-wizard-dialog" showCloseButton={!operation} onInteractOutside={event=>event.preventDefault()} onEscapeKeyDown={event=>{if(occupe.current)event.preventDefault()}}>
    <DialogHeader className="agency-wizard-header"><p className="eyebrow">Souscription en agence</p><DialogTitle>{dossierInitial?"Continuer la souscription":clientInitial?"Un autre contrat pour le client":"Nouvelle souscription"}</DialogTitle><DialogDescription>{client?client.nom_complet:"Accompagnez le client présent en agence jusqu’à la préparation de sa police."}</DialogDescription></DialogHeader>
    <ol className="agency-wizard-steps" aria-label="Étapes de la souscription">{ETAPES.map((etape,index)=><li key={etape} aria-current={phase===etape?"step":undefined} className={ETAPES.indexOf(phase)>index?"is-done":""}><span>{ETAPES.indexOf(phase)>index?<Check size={15}/>:index+1}</span><strong>{TITRES[etape]}</strong></li>)}</ol>
    <div className="agency-wizard-body" ref={corps} aria-busy={operation}>
      {erreur&&<div role="alert" className="mb-4 grid gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"><p>{erreur}</p><Button variant="outline" onClick={()=>{setErreur("");setVersion(v=>v+1)}} disabled={operation}>Réessayer</Button></div>}
      {phase==="client"&&<form className="agency-fields" onSubmit={async event=>{event.preventDefault();if(occupe.current)return;changerOccupation(true);setErreur("");try{setClient(await appelerSaisie<ClientBackoffice>("/clients","POST",fiche));setPhase("origine");onActualiser()}catch(cause){setErreur(cause instanceof Error?cause.message:"Création du client impossible.")}finally{changerOccupation(false)}}}>
        <h2 className="text-xl font-semibold sm:col-span-2">Nouveau client</h2>{Object.entries({nom_complet:"Nom et prénoms",adresse_email:"Email",numero_telephone:"Téléphone",adresse:"Adresse",ville:"Ville"}).map(([key,label])=><label key={key} className="grid gap-2">{label}<Input type={key==="adresse_email"?"email":key==="numero_telephone"?"tel":"text"} required={["nom_complet","adresse_email","numero_telephone"].includes(key)} disabled={operation} value={fiche[key as keyof typeof fiche]} onChange={e=>setFiche(v=>({...v,[key]:e.target.value}))}/></label>)}<p className="text-sm text-muted-foreground sm:col-span-2">La fiche client sera enregistrée. Aucun mot de passe n’est demandé.</p><div className="agency-actions sm:col-span-2"><Button type="submit" disabled={operation}>{operation&&<LoaderCircle className="animate-spin"/>}Enregistrer et continuer</Button></div>
      </form>}
      {phase==="origine"&&<section className="grid gap-5">
        <h2 className="text-xl font-semibold">Origine de l’affaire</h2>{client&&<div className="rounded-xl bg-blue-50 p-4"><strong>{client.nom_complet}</strong><p className="break-all text-sm">{client.numero_telephone} · {client.adresse_email}</p><p className="text-sm">{[client.adresse,client.ville].filter(Boolean).join(" · ")}</p></div>}
        {!contextePret&&<p role="status">Chargement des informations du client…</p>}
        {formulaireMonte&&dossiers.length>0&&<Button variant="outline" onClick={()=>{if(window.confirm("Changer de dossier effacera les informations non enregistrées du formulaire. Continuer ?"))setFormulaireMonte(false)}}>Changer de dossier</Button>}
        {dossiers.length>0&&<label className="grid gap-2">Dossier à reprendre<select className="agency-select" value={sourceReference} onChange={event=>{setSourceReference(event.target.value);setReprise(null);setChoixApporteur("");setFormulaireMonte(false);setErreur("")}} disabled={formulaireMonte}><option value="">Choisir le véhicule ou le dossier</option>{dossiers.map(d=><option key={d.reference} value={d.reference}>{d.numero_police??d.contrat_reference??d.reference} · {d.vehicule||d.libelle_produit}{d.assure?` · ${d.assure}`:""}</option>)}<option value="nouveau">Autre véhicule ou nouvelle assurance</option></select></label>}
        <label className="grid gap-2">Apporteur ou affaire directe<select className="agency-select" value={apporteur} onChange={e=>setChoixApporteur(e.target.value)}><option value="">Sélectionner</option><option value="direct">Affaire directe</option>{apporteurs.map(p=><option key={p.id} value={p.id}>{p.code} — {p.nom}</option>)}</select></label>
        <details className="rounded-xl border p-3"><summary>Ajouter un apporteur</summary><form className="agency-fields mt-4" onSubmit={async event=>{event.preventDefault();changerOccupation(true);try{const nouveau=await appelerSaisie<Apporteur>("/apporteurs","POST",nouvelApporteur);setApporteurs(v=>[...v,nouveau]);setChoixApporteur(nouveau.id);setNouvelApporteur({code:"",nom:""})}catch(cause){setErreur(String(cause))}finally{changerOccupation(false)}}}><label className="grid gap-2">Code<Input required maxLength={40} value={nouvelApporteur.code} onChange={e=>setNouvelApporteur(v=>({...v,code:e.target.value}))}/></label><label className="grid gap-2">Nom de l’apporteur<Input required minLength={2} maxLength={160} value={nouvelApporteur.nom} onChange={e=>setNouvelApporteur(v=>({...v,nom:e.target.value}))}/></label><Button type="submit" disabled={operation}>Enregistrer l’apporteur</Button></form></details>
        <div className="agency-actions"><Button disabled={!apporteur||!contextePret||!sourcePrete||operation} onClick={()=>{setFormulaireMonte(true);setPhase("informations")}}>Suivant</Button></div>
      </section>}
      {formulaireMonte&&<section hidden={phase!=="informations"}><Button variant="outline" onClick={()=>setPhase("origine")} disabled={operation}><ArrowLeft/>Précédent : apporteur</Button><iframe ref={frame} title="Informations de la souscription en agence" src="/saisie-client/saisie-client.html" className="agency-form-frame" style={{height:hauteur}}/></section>}
      {phase==="offre"&&(dossier?renderOffres(dossier,retenir):<p role="status">Chargement des tarifs de la souscription…</p>)}
      {phase==="paiement"&&(!reglementPret?<p role="status">Vérification du règlement et du montant à encaisser…</p>:dossier&&offre&&<div className="grid gap-5"><Button variant="outline" disabled={operation} onClick={()=>{setPhase("offre");setOffre(null);setReglementPret(false)}}><ArrowLeft/>Précédent : offre</Button><label className="grid gap-2 text-sm">Justificatif de paiement (facultatif)<input type="file" accept="application/pdf,image/jpeg,image/png" disabled={operation} onChange={event=>{setJustificatif(event.target.files?.[0]??null);setJustificatifDepose(false)}}/></label>{renderPaiement(dossier,offre,suivi,confirmer,()=>{toast.success("Souscription enregistrée. Le paiement pourra être ajouté depuis cette ligne du tableau.");onActualiser();onFermer()},setOperation)}</div>)}
      {phase==="police"&&<section className="grid gap-5"><div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5"><h2 className="text-xl font-semibold">{paiement?"Paiement enregistré":"Souscription enregistrée"}</h2>{paiement&&<p className="mt-2">{paiement.reference} · {paiement.montant_xaf.toLocaleString("fr-FR")} FCFA</p>}<p className="mt-2 text-sm">Vous pouvez maintenant compléter la police du client.</p></div>{justificatif&&!justificatifDepose&&<div className="grid gap-3 rounded-xl border p-4"><p className="text-sm">Le justificatif {justificatif.name} doit encore être joint au dossier.</p><label className="grid gap-2 text-sm">Remplacer le justificatif<input type="file" accept="application/pdf,image/jpeg,image/png" disabled={operation} onChange={event=>{setJustificatif(event.target.files?.[0]??null);setErreur("")}}/></label><Button variant="outline" disabled={operation} onClick={()=>{setJustificatif(null);setErreur("")}}>Retirer le justificatif</Button></div>}<div className="agency-actions"><Button variant="outline" disabled={operation} onClick={async()=>{changerOccupation(true);try{await deposerJustificatif();onActualiser();onFermer()}catch(cause){setErreur(String(cause))}finally{changerOccupation(false)}}}>Terminer</Button><Button disabled={operation} onClick={()=>void preparerPolice()}>{operation&&<LoaderCircle className="animate-spin"/>}Préparer la police</Button></div></section>}
    </div>
  </DialogContent></Dialog>;
}
