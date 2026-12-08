import {useEffect,useRef,useState} from "react";
import {toast} from "sonner";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {apiBackoffice,appelerSaisie,type ClientBackoffice} from "./services/api-backoffice";

type Apporteur={id:string;code:string;nom:string};
export function SouscriptionAgence({onBack,onCreated}:{onBack:()=>void;onCreated:(ref:string)=>void}){
  const [recherche,setRecherche]=useState("");
  const [clients,setClients]=useState<ClientBackoffice[]>([]);
  const [client,setClient]=useState<ClientBackoffice|null>(null);
  const [apporteurs,setApporteurs]=useState<Apporteur[]>([]);
  const [apporteur,setApporteur]=useState("");
  const [code,setCode]=useState("");const[nomApporteur,setNomApporteur]=useState("");
  const [nouveau,setNouveau]=useState(false);
  const [fiche,setFiche]=useState({nom_complet:"",adresse_email:"",numero_telephone:"",adresse:"",ville:""});
  const [etape,setEtape]=useState(false);const[operation,setOperation]=useState(false);
  const frame=useRef<HTMLIFrameElement>(null);
  const [hauteur,setHauteur]=useState(800);
  const [canal]=useState(()=>crypto.randomUUID());
  const [identifiant,setIdentifiant]=useState(()=>crypto.randomUUID());
  const envoi=useRef(false);
  const onCreatedRef=useRef(onCreated);
  useEffect(()=>{onCreatedRef.current=onCreated},[onCreated]);
  const [erreur,setErreur]=useState("");
  useEffect(()=>{let actif=true;const timer=setTimeout(()=>{apiBackoffice.listerClients({recherche}).then(v=>{if(actif)setClients(v)}).catch(e=>{if(actif)setErreur(String(e))});},250);return()=>{actif=false;clearTimeout(timer)}},[recherche]);
  useEffect(()=>{appelerSaisie<Apporteur[]>("/apporteurs").then(setApporteurs).catch(e=>setErreur(String(e)))},[]);
  useEffect(()=>{
    if(!etape||!client)return;
    let actif=true;
    const recevoir=async(event:MessageEvent)=>{
      if(event.origin!==location.origin||event.source!==frame.current?.contentWindow)return;
      const data=event.data;
      if(data?.type==="saisie:pret"){
        const noms=client.nom_complet.trim().split(/\s+/);
        frame.current?.contentWindow?.postMessage({type:"saisie:init",canal,client:{id:client.id,firstName:noms.slice(0,-1).join(" "),lastName:noms.at(-1)??"",phone:client.numero_telephone,email:client.adresse_email,address:client.adresse,city:client.ville,preferences:{email:true,whatsapp:false,inApp:true}}},location.origin);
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
          try{resultat=await appelerSaisie(`/clients/${client.id}/demandes`,"POST",{identifiant_saisie:identifiant,type:data.operation,donnees:data.donnees,affaire_directe:apporteur==="direct",apporteur_id:apporteur==="direct"?null:apporteur});}
          finally{envoi.current=false;}
          if(actif){toast.success("Souscription enregistrée. Le dossier vous est affecté.");onCreatedRef.current((resultat as {reference:string}).reference);}
        }else throw new Error("Opération de saisie invalide.");
        if(actif)frame.current?.contentWindow?.postMessage({type:"saisie:resultat",canal,id:data.id,resultat},location.origin);
      }catch(cause){if(actif)frame.current?.contentWindow?.postMessage({type:"saisie:resultat",canal,id:data.id,erreur:cause instanceof Error?cause.message:"Enregistrement impossible."},location.origin);}
    };
    window.addEventListener("message",recevoir);return()=>{actif=false;window.removeEventListener("message",recevoir)};
  },[etape,client,apporteur,canal,identifiant]);
  const creerClient=async()=>{setOperation(true);setErreur("");try{const c=await appelerSaisie<ClientBackoffice>("/clients","POST",fiche);setClient(c);setNouveau(false);}catch(e){setErreur(e instanceof Error?e.message:String(e))}finally{setOperation(false)}};
  const ajouterApporteur=async()=>{setOperation(true);try{const p=await appelerSaisie<Apporteur>("/apporteurs","POST",{code,nom:nomApporteur});setApporteurs(v=>[...v,p]);setApporteur(p.id);setCode("");setNomApporteur("");}catch(e){setErreur(e instanceof Error?e.message:String(e))}finally{setOperation(false)}};
  return <div className="request-page"><Button variant="outline" onClick={onBack}>Retour aux souscriptions en agence</Button><header className="request-page-header"><div><p className="eyebrow">Production</p><h1>Souscription en agence</h1><p>Constituez le dossier du client présent en agence.</p></div></header>{erreur&&<p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-800">{erreur}</p>}{!etape?<section className="rounded-2xl border bg-white p-5 space-y-5">
    <h2 className="text-lg font-semibold">Client et apporteur</h2>
    <label className="grid gap-2">Rechercher un client<Input value={recherche} onChange={e=>setRecherche(e.target.value)} placeholder="Nom, téléphone ou email"/></label>
    <div className="max-h-64 overflow-y-auto grid gap-2">{clients.map(c=><button key={c.id} className={`rounded-xl border p-3 text-left ${client?.id===c.id?"border-blue-600 bg-blue-50":""}`} onClick={()=>{setClient(c);setNouveau(false)}}><strong className="block">{c.nom_complet}</strong><span className="break-all text-sm">{c.numero_telephone} · {c.adresse_email}</span></button>)}</div>
    <Button variant="outline" onClick={()=>setNouveau(v=>!v)}>Créer une fiche client</Button>
    {nouveau&&<form className="grid gap-4 sm:grid-cols-2 rounded-xl border p-4" onSubmit={e=>{e.preventDefault();void creerClient()}}>{Object.entries({nom_complet:"Nom et prénoms",adresse_email:"Email",numero_telephone:"Téléphone",adresse:"Adresse",ville:"Ville"}).map(([key,label])=><label key={key} className="grid gap-2">{label}<Input type={key==="adresse_email"?"email":key==="numero_telephone"?"tel":"text"} required={["nom_complet","adresse_email","numero_telephone"].includes(key)} value={fiche[key as keyof typeof fiche]} onChange={e=>setFiche(v=>({...v,[key]:e.target.value}))}/></label>)}<p className="text-sm text-muted-foreground sm:col-span-2">Aucun mot de passe n’est demandé pour servir le client. Il pourra activer son accès au portail après vérification de son email.</p><Button disabled={operation} type="submit">Enregistrer le client</Button></form>}
    {client&&<p className="rounded-xl bg-blue-50 p-3">Client sélectionné : <strong>{client.nom_complet}</strong></p>}
    <label className="grid gap-2">Origine de l’affaire<select className="w-full rounded-lg border p-3" value={apporteur} onChange={e=>setApporteur(e.target.value)}><option value="">Sélectionner</option><option value="direct">Affaire directe</option>{apporteurs.map(p=><option key={p.id} value={p.id}>{p.code} — {p.nom}</option>)}</select></label>
    <details className="rounded-xl border p-3"><summary>Ajouter un apporteur</summary><div className="mt-3 grid gap-3 sm:grid-cols-2"><label>Code<Input value={code} onChange={e=>setCode(e.target.value)} maxLength={40}/></label><label>Nom de l’apporteur<Input value={nomApporteur} onChange={e=>setNomApporteur(e.target.value)} maxLength={160}/></label><Button disabled={!code.trim()||nomApporteur.trim().length<2||operation} onClick={()=>void ajouterApporteur()}>Enregistrer l’apporteur</Button></div></details>
    <Button disabled={!client||!apporteur||operation} onClick={()=>{setIdentifiant(crypto.randomUUID());setEtape(true)}}>Renseigner la souscription</Button>
    </section>:<><div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-white p-4"><span><strong>{client?.nom_complet}</strong> · {apporteur==="direct"?"Affaire directe":apporteurs.find(p=>p.id===apporteur)?.nom}</span><Button variant="outline" onClick={()=>{if(window.confirm("Revenir au choix du client effacera la saisie en cours. Continuer ?"))setEtape(false)}}>Changer de client ou d’apporteur</Button></div><iframe ref={frame} title="Formulaire de souscription en agence" src="/saisie-client/saisie-client.html" className="w-full rounded-2xl border bg-white" style={{height:hauteur}}/></>}</div>;
}
