import {useState} from "react";
import {Button} from "@/components/ui/button";
import {appelerSaisie,type OffreAssuranceBackoffice} from "./services/api-backoffice";

export function ChoixOffreAgence({reference,offres,onSelected}:{reference:string;offres:OffreAssuranceBackoffice[];onSelected:()=>Promise<void>}){
  const [offre,setOffre]=useState("");
  const [confirme,setConfirme]=useState(false);
  const [envoi,setEnvoi]=useState(false);
  const [erreur,setErreur]=useState("");
  const disponibles=offres.filter(o=>o.transmise&&!o.selectionnee&&o.detail_calcul.calcul_complet!==false);
  if(!disponibles.length)return null;
  return <form className="m-4 grid gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4" onSubmit={async event=>{
    event.preventDefault();if(!offre||!confirme||envoi)return;setEnvoi(true);setErreur("");
    try{await appelerSaisie(`/demandes/${encodeURIComponent(reference)}/choix`,"POST",{offre_id:offre,confirmation_client:true});await onSelected();setOffre("");setConfirme(false);}
    catch(cause){setErreur(cause instanceof Error?cause.message:"Choix non enregistré.");}
    finally{setEnvoi(false);}
  }}>
    <strong>Choix du client en agence</strong>
    <p className="text-sm text-slate-600">Enregistrez l’offre retenue par le client présent avec vous.</p>
    <label className="grid gap-2 text-sm">Offre retenue<select className="min-w-0 w-full rounded-lg border border-slate-200 bg-white p-2" value={offre} onChange={event=>{setOffre(event.target.value);setConfirme(false)}} required disabled={envoi}>
      <option value="">Choisir une offre validée</option>{disponibles.map(o=><option key={o.id} value={o.id}>{o.reference} · {o.prime_xaf.toLocaleString("fr-FR")} FCFA · {o.assureur}</option>)}
    </select></label>
    <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={confirme} onChange={event=>setConfirme(event.target.checked)} disabled={envoi}/><span>Le client a confirmé ce choix.</span></label>
    {erreur&&<p role="alert" className="text-sm text-red-700">{erreur}</p>}
    <Button type="submit" disabled={!confirme||!offre||envoi}>{envoi?"Enregistrement…":"Enregistrer le choix du client"}</Button>
  </form>;
}
