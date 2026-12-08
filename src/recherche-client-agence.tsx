import {useEffect,useState} from "react";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {apiBackoffice,type ClientBackoffice} from "./services/api-backoffice";

export function RechercheClientAgence({onPrepare}:{onPrepare:(client:ClientBackoffice)=>void}) {
  const [recherche,setRecherche]=useState("");
  const [resultat,setResultat]=useState<{terme:string;clients:ClientBackoffice[];erreur:string}|null>(null);
  const [nouvelEssai,setNouvelEssai]=useState(0);
  const terme=recherche.trim();
  const chargement=terme.length>=2&&resultat?.terme!==terme;
  useEffect(()=>{
    if(terme.length<2)return;
    let actif=true;
    const timer=setTimeout(()=>{
      apiBackoffice.listerClients({recherche:terme}).then(clients=>{
        if(actif)setResultat({terme,clients,erreur:""});
      }).catch(cause=>{
        if(actif)setResultat({terme,clients:[],erreur:cause instanceof Error?cause.message:"Recherche impossible."});
      });
    },250);
    return()=>{actif=false;clearTimeout(timer)};
  },[terme,nouvelEssai]);
  return <section className="mb-8 grid gap-4 rounded-2xl border border-slate-200 bg-white p-5" aria-labelledby="recherche-client-agence-title">
    <div><h2 id="recherche-client-agence-title" className="text-lg font-semibold">Clients existants</h2><p className="mt-1 text-sm text-muted-foreground">Retrouvez un client pour préparer un contrat avec ses informations déjà enregistrées.</p></div>
    <label className="grid gap-2 text-sm font-medium">Rechercher un client<Input type="search" maxLength={160} value={recherche} onChange={event=>setRecherche(event.target.value)} placeholder="Nom, téléphone ou e-mail"/></label>
    {terme.length<2?<p className="text-sm text-muted-foreground">Saisissez au moins deux caractères. Pour un nouveau client, utilisez « Nouvelle souscription ».</p>:chargement?<p role="status" className="text-sm text-muted-foreground">Recherche des clients…</p>:resultat?.erreur?<div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-red-700"><span>{resultat.erreur}</span><Button variant="outline" onClick={()=>{setResultat(null);setNouvelEssai(v=>v+1)}}>Réessayer</Button></div>:<div className="grid gap-3">{resultat?.clients.map(client=><article key={client.id} className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4"><div className="min-w-0"><strong className="block">{client.nom_complet}</strong><span className="block break-all text-sm text-muted-foreground">{client.numero_telephone} · {client.adresse_email}</span>{client.statut==="bloque"&&<small className="text-red-700">Compte bloqué</small>}</div><Button disabled={client.statut==="bloque"} onClick={()=>onPrepare(client)} aria-label={`Préparer un contrat pour ${client.nom_complet}`}>Préparer un contrat</Button></article>)}{resultat?.clients.length===0&&<p className="text-sm text-muted-foreground">Aucun client ne correspond à cette recherche. Utilisez « Nouvelle souscription » pour créer sa fiche.</p>}</div>}
  </section>;
}
