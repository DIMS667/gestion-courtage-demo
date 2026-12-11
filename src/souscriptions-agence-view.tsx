import {useEffect,useState,useCallback} from "react";
import {Eye,Plus,Search,FilePlus2} from "lucide-react";
import {toast} from "sonner";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Skeleton} from "@/components/ui/skeleton";
import {Table,TableHeader,TableHead,TableBody,TableRow,TableCell} from "@/components/ui/table";
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription} from "@/components/ui/dialog";
import {apiBackoffice,type ResumeDemandeClient,type DetailDemandeClient,type ContratAssuranceBackoffice,type PaiementBackoffice,type UtilisateurBackoffice} from "./services/api-backoffice";
import {appelerAgence,type ClientAgence} from "./services/agence";
import {SouscriptionAgence,type RenduOffresAgence,type RenduPaiementAgence} from "./souscription-agence";

const montant=(v:number)=>`${v.toLocaleString("fr-FR")} FCFA`;
const date=(v:string)=>new Date(`${v.slice(0,10)}T12:00:00`).toLocaleDateString("fr-FR");
const MODES:Record<string,string>={especes:"Espèces",virement:"Virement",mtn_momo:"MTN MoMo",orange_money:"Orange Money"};
type LigneAgence={client:ClientAgence;dossier?:ResumeDemandeClient;contrat?:ContratAssuranceBackoffice};
type Creation={client?:ClientAgence;source?:string;dossier?:DetailDemandeClient};
function clientDossier(c:ResumeDemandeClient["client"]):ClientAgence{return {...c,adresse:"",ville:"",nui:"",numero_cni:"",informations:{},acces_portail:false,cree_le:""}}

function LignesChargementAgence() {
  const [visible,setVisible]=useState(false);
  useEffect(()=>{const delai=setTimeout(()=>setVisible(true),180);return()=>clearTimeout(delai)},[]);
  const barre="h-4 bg-slate-200 motion-reduce:animate-none";
  return <>{Array.from({length:5},(_,index)=><TableRow key={index} aria-hidden="true" className={visible?"":"invisible"}>
    <TableCell><Skeleton className={`${barre} w-36`}/></TableCell>
    <TableCell><Skeleton className={`${barre} w-40`}/><Skeleton className="mt-2 h-3 w-28 bg-slate-200 motion-reduce:animate-none"/></TableCell>
    <TableCell><Skeleton className={`${barre} w-32`}/></TableCell>
    <TableCell><Skeleton className={`${barre} w-32`}/></TableCell>
    <TableCell><Skeleton className={`${barre} w-24`}/></TableCell>
    <TableCell><div className="agency-table-actions"><Skeleton className="h-8 w-36 bg-slate-200 motion-reduce:animate-none"/><Skeleton className="h-8 w-40 bg-slate-200 motion-reduce:animate-none"/></div></TableCell>
  </TableRow>)}</>;
}

export function SouscriptionsAgenceView({version,utilisateur,referenceInitiale,onConsulter,onFermerConsultation,onPreparerPolice,renderOffres,renderPaiement}:{version:number;utilisateur:UtilisateurBackoffice;referenceInitiale:string|null;onConsulter:(reference:string)=>void;onFermerConsultation:()=>void;onPreparerPolice:(contrat:ContratAssuranceBackoffice)=>void;renderOffres:RenduOffresAgence;renderPaiement:RenduPaiementAgence}) {
  const [recherche,setRecherche]=useState("");
  const [versionLocale,setVersionLocale]=useState(0);
  const [creation,setCreation]=useState<Creation|null>(null);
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
  const ouvrirCreation=(valeur:Creation)=>{onFermerConsultation();setCreation(valeur)};
  return <>
    <div className="module-heading"><div><p className="eyebrow">Production</p><h1>Souscription en agence</h1><p>Servez le client présent en agence : contrat, règlement et police.</p></div><Button onClick={()=>setCreation({})}><Plus/>Nouvelle souscription</Button></div>
    <div className="toolbar"><div className="filter-search"><Search/><Input type="search" aria-label="Rechercher une souscription ou un client" value={recherche} onChange={event=>setRecherche(event.target.value)} placeholder="Client, téléphone, NUI, CNI ou référence…"/></div></div>
    {!chargement&&resultat.erreur?<div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4"><p>{resultat.erreur}</p><Button variant="outline" onClick={actualiser}>Réessayer</Button></div>:<div className="table-card" aria-busy={chargement}>{chargement&&<span role="status" className="sr-only">Chargement des souscriptions</span>}<Table aria-label="Souscriptions en agence"><TableHeader><TableRow><TableHead>Référence</TableHead><TableHead>Client</TableHead><TableHead>Produit</TableHead><TableHead>Responsable</TableHead><TableHead>Créée le</TableHead><TableHead>Actions</TableHead></TableRow></TableHeader><TableBody>{chargement?<LignesChargementAgence key={cle}/>:lignes.map(ligne=><TableRow key={ligne.dossier?.id??ligne.client.id}>
      <TableCell className="ref-cell">{ligne.contrat?.numero_police||ligne.contrat?.reference||ligne.dossier?.reference||"—"}</TableCell>
      <TableCell><strong>{ligne.client.nom_complet}</strong><small className="block break-all">{[ligne.client.numero_telephone,ligne.client.nui?`NUI : ${ligne.client.nui}`:ligne.client.adresse_email].filter(Boolean).join(" · ")}</small></TableCell>
      <TableCell>{ligne.dossier?.libelle_produit||ligne.contrat?.libelle_produit||"—"}</TableCell><TableCell>{ligne.dossier?.responsable?.nom_complet??"—"}</TableCell><TableCell>{ligne.dossier?date(ligne.dossier.cree_le):ligne.client.cree_le?date(ligne.client.cree_le):"—"}</TableCell>
      <TableCell><div className="agency-table-actions">{ligne.dossier&&<Button size="sm" variant="outline" onClick={()=>onConsulter(ligne.dossier!.reference)}><Eye/>{ligne.contrat?"Voir le contrat":"Voir la souscription"}</Button>}<Button size="sm" variant="outline" onClick={()=>ouvrirCreation({client:ligne.client,source:ligne.dossier?.reference})}><FilePlus2/>Faire un autre contrat</Button></div></TableCell>
    </TableRow>)}</TableBody></Table>{!chargement&&lignes.length===0&&<div className="request-empty-state"><strong>Aucune souscription pour cette recherche</strong><span>Les contrats des clients servis en agence apparaîtront ici.</span></div>}</div>}
    {referenceInitiale&&!creation&&<ConsultationAgence key={referenceInitiale} reference={referenceInitiale} utilisateur={utilisateur} onFermer={onFermerConsultation} onAutre={client=>ouvrirCreation({client,source:referenceInitiale})} onContinuer={(client,dossier)=>ouvrirCreation({client,dossier})} onPreparerPolice={onPreparerPolice}/>}
    {creation&&<SouscriptionAgence key={creation.dossier?.reference??creation.client?.id??"nouveau"} clientInitial={creation.client} referenceSource={creation.source} dossierInitial={creation.dossier} onFermer={()=>setCreation(null)} onActualiser={actualiser} onPreparerPolice={contrat=>{setCreation(null);onPreparerPolice(contrat)}} renderOffres={renderOffres} renderPaiement={renderPaiement}/>}
  </>;
}

function ConsultationAgence({reference,utilisateur,onFermer,onAutre,onContinuer,onPreparerPolice}:{reference:string;utilisateur:UtilisateurBackoffice;onFermer:()=>void;onAutre:(client:ClientAgence)=>void;onContinuer:(client:ClientAgence,dossier:DetailDemandeClient)=>void;onPreparerPolice:(contrat:ContratAssuranceBackoffice)=>void}) {
  const [resultat,setResultat]=useState<{dossier:DetailDemandeClient;contrat?:ContratAssuranceBackoffice;paiements:PaiementBackoffice[]}|null>(null);
  const [erreur,setErreur]=useState("");
  const [version,setVersion]=useState(0);
  const [operation,setOperation]=useState(false);
  useEffect(()=>{let actif=true;Promise.all([apiBackoffice.obtenirDemande(reference),apiBackoffice.listerContratsReels(),apiBackoffice.listerPaiementsReels()]).then(([dossier,contrats,paiements])=>{
    if(dossier.origine!=="agence")throw new Error("Ce dossier ne correspond pas à une souscription en agence.");
    if(actif)setResultat({dossier,contrat:contrats.find(c=>c.demande_reference===reference),paiements:paiements.filter(p=>p.demande_reference===reference&&p.statut==="reussi")});
  }).catch(cause=>{if(actif)setErreur(cause instanceof Error?cause.message:"Consultation impossible.")});return()=>{actif=false}},[reference,version]);
  const c=resultat?.contrat,d=resultat?.dossier;
  const afficherPolice=async()=>{if(!c)return;const fenetre=window.open("","_blank");setOperation(true);try{const lien=await apiBackoffice.obtenirLienPoliceContrat(c.id);if(fenetre)fenetre.location.href=lien.url;else window.location.assign(lien.url)}catch(cause){fenetre?.close();toast.error(String(cause))}finally{setOperation(false)}};
  const donnees=d?.donnees??{};
  const vehicule=donnees.vehicule as Record<string,unknown>|undefined;
  const conducteur=donnees.conducteur as Record<string,unknown>|undefined;
  const assure=donnees.assure as Record<string,unknown>|undefined;
  const caracteristiques=([['carrosserie','Carrosserie'],['cylindree_cm3','Cylindrée (cm³)'],['charge_utile_kg','Charge utile (kg)'],['poids_vide_kg','Poids à vide (kg)'],['poids_total_kg','Poids total calculé (kg)']] as const).flatMap(([cle,label])=>vehicule?.[cle]!==null&&vehicule?.[cle]!==undefined&&vehicule?.[cle]!==""?[{cle,label,valeur:vehicule[cle]}]:[]);
  return <Dialog open onOpenChange={ouvert=>{if(!ouvert)onFermer()}}><DialogContent className="agency-wizard-dialog agency-consultation-dialog"><DialogHeader className="agency-wizard-header"><DialogTitle>{c?"Contrat du client":"Souscription du client"}</DialogTitle><DialogDescription>{d?`${d.client.nom_complet} · ${c?.numero_police||c?.reference||reference}`:"Chargement des informations…"}</DialogDescription></DialogHeader><div className="agency-wizard-body agency-consultation">
    {erreur&&<div role="alert"><p>{erreur}</p><Button variant="outline" onClick={()=>{setErreur("");setVersion(v=>v+1)}}>Réessayer</Button></div>}
    {!resultat&&!erreur&&<p role="status">Chargement du contrat…</p>}
    {d&&<><dl className="agency-info-grid"><div><dt>Souscripteur</dt><dd>{d.client.nom_complet}<br/>{d.client.numero_telephone}<br/>{d.client.adresse_email}</dd></div><div><dt>Gestionnaire</dt><dd>{d.responsable?.nom_complet??"—"}</dd></div><div><dt>Apporteur</dt><dd>{String(d.saisie_backoffice?.apporteur_libelle??"Affaire directe")}</dd></div><div><dt>Assuré</dt><dd>{assure?[assure.nom,assure.prenom].filter(Boolean).join(" "):"—"}</dd></div>{vehicule&&<div><dt>Véhicule</dt><dd>{[vehicule.marque,vehicule.modele,vehicule.immatriculation].filter(Boolean).join(" · ")}</dd></div>}{conducteur&&<div><dt>Chauffeur</dt><dd>{[conducteur.nom,conducteur.prenoms].filter(Boolean).join(" ")}</dd></div>}</dl>
      {caracteristiques.length>0&&<section><h2 className="mb-3 font-semibold">Caractéristiques du véhicule</h2><dl className="agency-info-grid">{caracteristiques.map(c=><div key={c.cle}><dt>{c.label}</dt><dd>{typeof c.valeur==="number"?c.valeur.toLocaleString("fr-FR"):String(c.valeur)}</dd></div>)}</dl></section>}
      {c?<section className="agency-contract-summary"><h2 className="mb-4 text-xl font-semibold">{c.libelle_produit}</h2><dl className="agency-info-grid"><div><dt>Assureur</dt><dd>{c.assureur}</dd></div><div><dt>Offre retenue</dt><dd>{c.offre_reference}</dd></div><div><dt>Prime TTC</dt><dd className="font-semibold">{montant(c.prime_xaf)}</dd></div><div><dt>Période de couverture</dt><dd>{date(c.date_effet)} au {date(c.date_expiration)}</dd></div></dl><h3 className="mt-5 font-semibold">Garanties</h3><ul className="mt-2 list-disc pl-5">{c.garanties.map((g,i)=><li key={i}>{g}</li>)}</ul></section>:<p className="rounded-xl bg-slate-50 p-4 text-sm">La police n’a pas encore été préparée. Reprenez cette souscription pour terminer l’offre et le règlement.</p>}
      {c&&<DetailsContratAgence contrat={c}/>}
      {resultat.paiements.length>0&&<section><h2 className="mb-3 font-semibold">Règlements enregistrés</h2>{resultat.paiements.map(p=><p key={p.id} className="mb-3 rounded-xl border p-3 text-sm"><strong>{p.reference}</strong> · {montant(p.montant_xaf)} · {MODES[p.mode_paiement]??p.mode_paiement} · {p.date_paiement?date(p.date_paiement):""}<br/>{p.reference_transaction} · {p.enregistre_par_nom}{p.detail_fraction?.date_debut&&p.detail_fraction.date_fin&&<small className="mt-1 block">Période réglée : {date(p.detail_fraction.date_debut)} au {date(p.detail_fraction.date_fin)}</small>}</p>)}</section>}
      <div className="agency-actions"><Button variant="outline" disabled={operation} onClick={()=>onAutre(clientDossier(d.client))}>Faire un autre contrat</Button>{c?.police_disponible&&<Button variant="outline" disabled={operation} onClick={()=>void afficherPolice()}>Consulter la police PDF</Button>}{d.responsable?.id===utilisateur.id&&(c?.statut==="en_preparation"?<Button onClick={()=>onPreparerPolice(c)}>Préparer la police</Button>:!c&&<Button onClick={()=>onContinuer(clientDossier(d.client),d)}>Continuer la souscription</Button>)}</div>
    </>}
  </div></DialogContent></Dialog>;
}

function DetailsContratAgence({contrat}:{contrat:ContratAssuranceBackoffice}) {
  const infos=contrat.informations_police;
  const prix=([['prime_nette_xaf','Prime nette'],['accessoires_xaf','Accessoires'],['fichier_asac_xaf','Fichier ASAC'],['taxes_xaf','Taxes'],['carte_cemac_xaf','Carte CEMAC'],['dta_xaf','DTA'],['autres_frais_xaf','Autres frais']] as const).flatMap(([cle,label])=>typeof infos[cle]==="number"?[{cle,label,valeur:infos[cle]}]:[]);
  const references=([['numero_cni','CNI du souscripteur'],['numero_contribuable','Numéro de contribuable'],['numero_attestation','Numéro d’attestation'],['numero_carte_rose','Numéro de carte rose'],['nature_operation','Nature de l’opération'],['profession_souscripteur','Profession du souscripteur'],['profession_assure','Profession de l’assuré'],['territoire_couverture','Territoire de couverture']] as const).flatMap(([cle,label])=>infos[cle]?[{cle,label,valeur:infos[cle]}]:[]);
  return <>
    {prix.length>0&&<section><h2 className="mb-3 font-semibold">Décomposition de la prime</h2><dl className="agency-info-grid">{prix.map(p=><div key={p.cle}><dt>{p.label}</dt><dd>{montant(p.valeur)}</dd></div>)}</dl></section>}
    {infos.details_garanties?.length&&<section className="min-w-0"><h2 className="mb-3 font-semibold">Détail des garanties du contrat</h2><Table><TableHeader><TableRow><TableHead>Garantie</TableHead><TableHead>Capital</TableHead><TableHead>Franchise</TableHead><TableHead>Prime</TableHead></TableRow></TableHeader><TableBody>{infos.details_garanties.map((g,i)=><TableRow key={i}><TableCell>{g.libelle}</TableCell><TableCell>{g.capital_montant??"—"}</TableCell><TableCell>{g.franchise??"—"}</TableCell><TableCell>{g.prime_xaf==null?"—":montant(g.prime_xaf)}</TableCell></TableRow>)}</TableBody></Table></section>}
    {references.length>0&&<dl className="agency-info-grid">{references.map(r=><div key={r.cle}><dt>{r.label}</dt><dd>{r.valeur}</dd></div>)}</dl>}
    {infos.observations&&<p className="whitespace-pre-wrap text-sm">{infos.observations}</p>}
  </>;
}
