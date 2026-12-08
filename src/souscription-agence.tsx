import {useEffect,useRef,useState} from "react";
import {toast} from "sonner";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {appelerSaisie,type ClientBackoffice,type ContexteClientAgence,type DossierReutilisableAgence,type RepriseDossierAgence} from "./services/api-backoffice";

type Apporteur={id:string;code:string;nom:string};
export function SouscriptionAgence({onBack,onCreated,clientInitial}:{onBack:()=>void;onCreated:(ref:string)=>void;clientInitial?:ClientBackoffice}) {
  const [client,setClient]=useState<ClientBackoffice|null>(clientInitial??null);
  const [apporteurs,setApporteurs]=useState<Apporteur[]>([]);
  const [apporteurChoisi,setApporteur]=useState("");
  const [code,setCode]=useState("");
  const [nomApporteur,setNomApporteur]=useState("");
  const [fiche,setFiche]=useState({nom_complet:"",adresse_email:"",numero_telephone:"",adresse:"",ville:""});
  const [dossiers,setDossiers]=useState<DossierReutilisableAgence[]>([]);
  const [contextePret,setContextePret]=useState(!clientInitial);
  const [sourceReference,setSourceReference]=useState(clientInitial?"":"nouveau");
  const [reprise,setReprise]=useState<RepriseDossierAgence|null>(null);
  const [erreurContexte,setErreurContexte]=useState("");
  const [erreurReprise,setErreurReprise]=useState("");
  const [versionContexte,setVersionContexte]=useState(0);
  const [versionReprise,setVersionReprise]=useState(0);
  const [etape,setEtape]=useState(false);
  const [operation,setOperation]=useState(false);
  const [erreur,setErreur]=useState("");
  const frame=useRef<HTMLIFrameElement>(null);
  const [hauteur,setHauteur]=useState(800);
  const [canal]=useState(()=>crypto.randomUUID());
  const [identifiant,setIdentifiant]=useState(()=>crypto.randomUUID());
  const envoi=useRef(false);
  const onCreatedRef=useRef(onCreated);
  useEffect(()=>{onCreatedRef.current=onCreated},[onCreated]);
  useEffect(()=>{let actif=true;appelerSaisie<Apporteur[]>("/apporteurs").then(p=>{if(actif)setApporteurs(p)}).catch(e=>{if(actif)setErreur(String(e))});return()=>{actif=false}},[]);
  useEffect(()=>{
    if(!clientInitial)return;
    let actif=true;
    appelerSaisie<ContexteClientAgence>(`/clients/${clientInitial.id}/contexte`).then(contexte=>{
      if(!actif)return;
      setClient({...clientInitial,...contexte.client});setDossiers(contexte.dossiers);
      setSourceReference(contexte.dossiers.length===1?contexte.dossiers[0].reference:contexte.dossiers.length?"":"nouveau");
      setErreurContexte("");setContextePret(true);
    }).catch(cause=>{if(actif)setErreurContexte(cause instanceof Error?cause.message:"Chargement du client impossible.")});
    return()=>{actif=false};
  },[clientInitial,versionContexte]);
  const clientId=client?.id;
  useEffect(()=>{
    if(!clientId||!sourceReference||sourceReference==="nouveau")return;
    let actif=true;
    appelerSaisie<RepriseDossierAgence>(`/clients/${clientId}/reprise/${encodeURIComponent(sourceReference)}`).then(source=>{
      if(actif){setReprise(source);setErreurReprise("")}
    }).catch(cause=>{if(actif)setErreurReprise(cause instanceof Error?cause.message:"Reprise du dossier impossible.")});
    return()=>{actif=false};
  },[clientId,sourceReference,versionReprise]);
  const origineReprise=reprise?.reference===sourceReference?reprise.apporteur:undefined;
  const apporteur=apporteurChoisi||(origineReprise?.affaire_directe?"direct":apporteurs.find(p=>p.id===origineReprise?.apporteur_id)?.id??"");
  const sourcePrete=sourceReference==="nouveau"||Boolean(sourceReference&&reprise?.reference===sourceReference);
  useEffect(()=>{
    if(!etape||!client)return;
    let actif=true;
    const recevoir=async(event:MessageEvent)=>{
      if(event.origin!==location.origin||event.source!==frame.current?.contentWindow)return;
      const data=event.data;
      if(data?.type==="saisie:pret"){
        const noms=client.nom_complet.trim().split(/\s+/);
        frame.current?.contentWindow?.postMessage({type:"saisie:init",canal,reprise:sourceReference==="nouveau"?null:reprise,client:{id:client.id,firstName:noms.slice(0,-1).join(" "),lastName:noms.at(-1)??"",phone:client.numero_telephone,email:client.adresse_email,address:client.adresse,city:client.ville,preferences:{email:true,whatsapp:false,inApp:true}}},location.origin);
      }
      if(data?.type==="saisie:taille"&&data.canal===canal&&Number.isFinite(data.hauteur)){
        setHauteur(Math.min(25000,Math.max(400,Math.ceil(data.hauteur))));return;
      }
      if(data?.type!=="saisie:appel"||data.canal!==canal)return;
      try{
        let resultat:unknown;
        if(data.operation==="renouvellements")resultat=await appelerSaisie(`/clients/${client.id}/renouvellements`);
        else if(data.operation==="profil")resultat=await appelerSaisie(`/clients/${client.id}`,"PATCH",data.donnees);
        else if(data.operation==="automobile"||data.operation==="generale"){
          if(envoi.current)throw new Error("L’enregistrement est déjà en cours.");
          envoi.current=true;
          try{resultat=await appelerSaisie(`/clients/${client.id}/demandes`,"POST",{identifiant_saisie:identifiant,type:data.operation,donnees:data.donnees,affaire_directe:apporteur==="direct",apporteur_id:apporteur==="direct"?null:apporteur,reference_reprise:sourceReference==="nouveau"?null:sourceReference});}
          finally{envoi.current=false;}
          if(actif){toast.success("Souscription enregistrée. Le dossier vous est affecté.");onCreatedRef.current((resultat as {reference:string}).reference);}
        }else throw new Error("Opération de saisie invalide.");
        if(actif)frame.current?.contentWindow?.postMessage({type:"saisie:resultat",canal,id:data.id,resultat},location.origin);
      }catch(cause){if(actif)frame.current?.contentWindow?.postMessage({type:"saisie:resultat",canal,id:data.id,erreur:cause instanceof Error?cause.message:"Enregistrement impossible."},location.origin);}
    };
    window.addEventListener("message",recevoir);return()=>{actif=false;window.removeEventListener("message",recevoir)};
  },[etape,client,apporteur,canal,identifiant,reprise,sourceReference]);
  const creerClient=async()=>{setOperation(true);setErreur("");try{setClient(await appelerSaisie<ClientBackoffice>("/clients","POST",fiche));}catch(e){setErreur(e instanceof Error?e.message:String(e))}finally{setOperation(false)}};
  const ajouterApporteur=async()=>{setOperation(true);try{const p=await appelerSaisie<Apporteur>("/apporteurs","POST",{code,nom:nomApporteur});setApporteurs(v=>[...v,p]);setApporteur(p.id);setCode("");setNomApporteur("");}catch(e){setErreur(e instanceof Error?e.message:String(e))}finally{setOperation(false)}};
  return <div className="request-page">
    <Button variant="outline" onClick={onBack}>Retour aux souscriptions en agence</Button>
    <header className="request-page-header"><div><p className="eyebrow">Production</p><h1>{clientInitial?"Préparer un contrat":"Nouvelle souscription"}</h1><p>{clientInitial?"Les informations du client sont reprises de sa fiche et du dossier sélectionné.":"Créez la fiche du nouveau client pour commencer sa souscription."}</p></div></header>
    {erreur&&<p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-800">{erreur}</p>}
    {!etape?<section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-5">
      {!client?<form className="grid gap-4 sm:grid-cols-2" onSubmit={e=>{e.preventDefault();void creerClient()}}><h2 className="text-lg font-semibold sm:col-span-2">Nouveau client</h2>{Object.entries({nom_complet:"Nom et prénoms",adresse_email:"Email",numero_telephone:"Téléphone",adresse:"Adresse",ville:"Ville"}).map(([key,label])=><label key={key} className="grid gap-2">{label}<Input type={key==="adresse_email"?"email":key==="numero_telephone"?"tel":"text"} required={["nom_complet","adresse_email","numero_telephone"].includes(key)} value={fiche[key as keyof typeof fiche]} onChange={e=>setFiche(v=>({...v,[key]:e.target.value}))}/></label>)}<p className="text-sm text-muted-foreground sm:col-span-2">Aucun mot de passe n’est demandé. Le client pourra activer son accès au portail après vérification de son email.</p><Button disabled={operation} type="submit">Enregistrer le client</Button></form>:<>
        <div className="rounded-xl bg-blue-50 p-4"><strong className="block">{client.nom_complet}</strong><p className="break-all text-sm">{client.numero_telephone} · {client.adresse_email}</p><p className="text-sm">{[client.adresse,client.ville].filter(Boolean).join(" · ")}</p></div>
        {!contextePret&&!erreurContexte&&<p role="status">Chargement des informations du client…</p>}
        {erreurContexte&&<div role="alert" className="text-sm text-red-700"><p>{erreurContexte}</p><Button variant="outline" onClick={()=>{setErreurContexte("");setContextePret(false);setVersionContexte(v=>v+1)}}>Réessayer le chargement</Button></div>}
        {contextePret&&dossiers.length>0&&<label className="grid gap-2">Dossier à reprendre<select className="w-full min-w-0 rounded-lg border border-slate-200 p-3" value={sourceReference} onChange={event=>{setSourceReference(event.target.value);setReprise(null);setApporteur("");setErreurReprise("")}}><option value="">Choisir le véhicule ou le dossier</option>{dossiers.map(d=><option key={d.reference} value={d.reference}>{d.numero_police??d.contrat_reference??d.reference} · {d.vehicule||d.libelle_produit}{d.assure?` · ${d.assure}`:""}</option>)}<option value="nouveau">Autre véhicule ou nouvelle assurance</option></select><small className="text-muted-foreground">Les informations seront préremplies ; les tarifs seront recalculés pour le nouveau contrat.</small></label>}
        {sourceReference!=="nouveau"&&sourceReference&&!sourcePrete&&!erreurReprise&&<p role="status">Chargement du dossier à reprendre…</p>}
        {erreurReprise&&<div role="alert" className="text-sm text-red-700"><p>{erreurReprise}</p><Button variant="outline" onClick={()=>{setErreurReprise("");setVersionReprise(v=>v+1)}}>Réessayer la reprise</Button></div>}
        <label className="grid gap-2">Origine de l’affaire<select className="w-full rounded-lg border border-slate-200 p-3" value={apporteur} onChange={e=>setApporteur(e.target.value)}><option value="">Sélectionner</option><option value="direct">Affaire directe</option>{apporteurs.map(p=><option key={p.id} value={p.id}>{p.code} — {p.nom}</option>)}</select></label>
        <details className="rounded-xl border border-slate-200 p-3"><summary>Ajouter un apporteur</summary><div className="mt-3 grid gap-3 sm:grid-cols-2"><label>Code<Input value={code} onChange={e=>setCode(e.target.value)} maxLength={40}/></label><label>Nom de l’apporteur<Input value={nomApporteur} onChange={e=>setNomApporteur(e.target.value)} maxLength={160}/></label><Button disabled={!code.trim()||nomApporteur.trim().length<2||operation} onClick={()=>void ajouterApporteur()}>Enregistrer l’apporteur</Button></div></details>
        <Button disabled={!apporteur||!contextePret||!sourcePrete||operation} onClick={()=>{setIdentifiant(crypto.randomUUID());setEtape(true)}}>Continuer la souscription</Button>
      </>}
    </section>:<>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4"><span><strong>{client?.nom_complet}</strong> · {apporteur==="direct"?"Affaire directe":apporteurs.find(p=>p.id===apporteur)?.nom}</span><Button variant="outline" onClick={()=>{if(window.confirm("Revenir à cette étape effacera les modifications du formulaire. Continuer ?"))setEtape(false)}}>Modifier la préparation</Button></div>
      <iframe ref={frame} title="Formulaire de souscription en agence" src="/saisie-client/saisie-client.html" className="w-full rounded-2xl border border-slate-200 bg-white" style={{height:hauteur}}/>
    </>}
  </div>;
}
