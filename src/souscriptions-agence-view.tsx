import {useEffect,useState,useCallback,useRef} from "react";
import {Plus} from "lucide-react";
import {toast} from "sonner";
import {Button} from "@/components/ui/button";
import {ConsultationAgence} from "./consultation-agence";
import {apiBackoffice,type ResumeDemandeClient,type DetailDemandeClient,type ContratAssuranceBackoffice,type UtilisateurBackoffice} from "./services/api-backoffice";
import {appelerAgence,type ClientAgence} from "./services/agence";
import {SouscriptionAgence,type RenduOffresAgence,type RenduPaiementAgence} from "./souscription-agence";
import {TableSouscriptionsAgence,type LigneAgence} from "./table-souscriptions-agence";

type Creation={client?:ClientAgence;source?:string;dossier?:DetailDemandeClient};
function clientDossier(c:ResumeDemandeClient["client"]):ClientAgence{return {...c,adresse:"",ville:"",nui:"",numero_cni:"",informations:{},acces_portail:false,cree_le:""}}

export function SouscriptionsAgenceView({version,utilisateur,referenceInitiale,onConsulter,onFermerConsultation,onPreparerPolice,renderOffres,renderPaiement}:{version:number;utilisateur:UtilisateurBackoffice;referenceInitiale:string|null;onConsulter:(reference:string)=>void;onFermerConsultation:()=>void;onPreparerPolice:(contrat:ContratAssuranceBackoffice)=>void;renderOffres:RenduOffresAgence;renderPaiement:RenduPaiementAgence}) {
  const [recherche,setRecherche]=useState("");
  const [versionLocale,setVersionLocale]=useState(0);
  const [creation,setCreation]=useState<Creation|null>(null);
  const [repriseEnCours,setRepriseEnCours]=useState<string|null>(null);
  const repriseCourante=useRef<AbortController|null>(null);
  useEffect(()=>()=>repriseCourante.current?.abort(),[]);
  const cle=`${version}:${versionLocale}:${recherche.trim()}`;
  const [resultat,setResultat]=useState<{cle:string;lignes:LigneAgence[];erreur:string}|null>(null);
  const actualiser=useCallback(()=>setVersionLocale(v=>v+1),[]);
  useEffect(()=>{
    let actif=true;
    const timer=setTimeout(()=>{
      Promise.all([apiBackoffice.listerDemandes({origine:"agence",recherche:recherche.trim()||undefined}),appelerAgence<ClientAgence[]>(`/clients${recherche.trim()?`?recherche=${encodeURIComponent(recherche.trim())}`:""}`),apiBackoffice.listerContratsReels()]).then(([demandes,clients,contrats])=>{
        if(!actif)return;
        const agences=demandes.filter(d=>d.origine==="agence");
        const lignes:LigneAgence[]=agences.map(d=>({client:clients.find(c=>c.id===d.client.id)??clientDossier(d.client),dossier:d,contrat:contrats.find(c=>c.demande_reference===d.reference)}));
        for(const client of clients)if(!agences.some(d=>d.client.id===client.id))lignes.push({client});
        setResultat({cle,lignes,erreur:""});
      }).catch(cause=>{if(actif)setResultat({cle,lignes:[],erreur:cause instanceof Error?cause.message:"Chargement des souscriptions impossible."})});
    },recherche.trim()?250:0);
    return()=>{actif=false;clearTimeout(timer)};
  },[cle,recherche]);
  const chargement=resultat?.cle!==cle;
  const lignes=!chargement?resultat.lignes:[];
  const annulerReprise = () => {
    repriseCourante.current?.abort();
    repriseCourante.current = null;
    setRepriseEnCours(null);
  };
  const ouvrirCreation = (valeur: Creation) => {
    annulerReprise();
    if (referenceInitiale) onFermerConsultation();
    setCreation(valeur);
  };
  const reprendre = async (ligne: LigneAgence, reference: string) => {
    if (repriseCourante.current) return;
    const requete = new AbortController();
    repriseCourante.current = requete;
    setRepriseEnCours(reference);
    try {
      const dossier = await apiBackoffice.obtenirDemande(reference);
      if (requete.signal.aborted) return;
      if (dossier.origine !== "agence") throw new Error("Ce dossier ne correspond pas à une souscription en agence.");
      if (dossier.responsable?.id !== utilisateur.id || ["police_disponible", "finalisee"].includes(dossier.statut)) {
        actualiser();
        onConsulter(reference);
        return;
      }
      ouvrirCreation({client:ligne.client,dossier});
    } catch (cause) {
      if (!requete.signal.aborted) {
        toast.error(cause instanceof Error ? cause.message : "Impossible de reprendre cette souscription.");
      }
    } finally {
      if (repriseCourante.current === requete) {
        repriseCourante.current = null;
        setRepriseEnCours(null);
      }
    }
  };
  return <>
    <div className="module-heading"><div><p className="eyebrow">Production</p><h1>Souscription en agence</h1><p>Retrouvez les dossiers et les polices des clients servis en agence.</p></div><Button onClick={()=>ouvrirCreation({})}><Plus/>Nouvelle souscription</Button></div>
    <TableSouscriptionsAgence
      lignes={lignes}
      chargement={chargement}
      erreur={resultat?.erreur}
      recherche={recherche}
      onRecherche={setRecherche}
      onReessayer={actualiser}
      utilisateurId={utilisateur.id}
      repriseEnCours={repriseEnCours}
      onConsulter={reference => {annulerReprise();onConsulter(reference);}}
      onReprendre={(ligne, reference) => void reprendre(ligne, reference)}
      onPreparerPolice={contrat => {annulerReprise();onPreparerPolice(contrat);}}
      onNouveauContrat={ligne => ouvrirCreation({client:ligne.client,source:ligne.dossier?.reference})}
    />
    {referenceInitiale&&!creation&&<ConsultationAgence key={referenceInitiale} reference={referenceInitiale} utilisateur={utilisateur} client={dossier=>lignes.find(ligne=>ligne.client.id===dossier.client.id)?.client??clientDossier(dossier.client)} onFermer={onFermerConsultation} onAutre={client=>ouvrirCreation({client,source:referenceInitiale})} onContinuer={(client,dossier)=>ouvrirCreation({client,dossier})} onPreparerPolice={onPreparerPolice}/>}
    {creation&&<SouscriptionAgence key={creation.dossier?.reference??creation.client?.id??"nouveau"} clientInitial={creation.client} referenceSource={creation.source} dossierInitial={creation.dossier} onFermer={()=>setCreation(null)} onActualiser={actualiser} onPreparerPolice={contrat=>{setCreation(null);onPreparerPolice(contrat)}} renderOffres={renderOffres} renderPaiement={renderPaiement}/>}
  </>;
}
