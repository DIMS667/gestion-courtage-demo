import {Input} from "@/components/ui/input";
import {MetierSelect} from "./components/metier-select";
import type {PersonneAgence} from "./services/agence";

export function FichePersonneAgence({prefixe,titre,valeur,onChange,cni=false,permis=false,moto=false,lectureSeule=false,coordonneesObligatoires=false,naissanceObligatoire=false,children}:{prefixe:string;titre:string;valeur:PersonneAgence;onChange:(p:PersonneAgence)=>void;cni?:boolean;permis?:boolean;moto?:boolean;lectureSeule?:boolean;coordonneesObligatoires?:boolean;naissanceObligatoire?:boolean;children?:ReactNode}){
 const modifier=(cle:keyof PersonneAgence,v:string)=>onChange({...valeur,[cle]:v});
 const aujourdHui=new Date().toLocaleDateString("en-CA");
 const champ=(cle:keyof PersonneAgence,label:string,type="text",obligatoire=false)=> <label className="agency-field" htmlFor={`${prefixe}-${cle}`} key={cle}><span>{label}{obligatoire&&<span aria-hidden="true"> *</span>}</span><Input id={`${prefixe}-${cle}`} type={type} value={valeur[cle]} required={obligatoire} readOnly={lectureSeule} max={type==="date"&&(cle==="date_naissance"||cle==="cni_delivree_le"||cle==="permis_delivre_le")?aujourdHui:undefined} maxLength={cle==="adresse"?255:cle==="adresse_email"?320:cle==="nui"?40:["numero_cni","numero_permis"].includes(cle)?80:cle==="nom"||cle==="prenom"?100:120} onChange={e=>modifier(cle,["nui","numero_cni","numero_permis"].includes(cle)?e.target.value.toUpperCase():e.target.value)}/></label>;
 return <fieldset className="agency-person-card" disabled={lectureSeule}><legend>{titre}</legend><div className="agency-native-grid">
   {coordonneesObligatoires&&<label className="agency-field" htmlFor={`${prefixe}-civilite`}><span>Civilité</span><select id={`${prefixe}-civilite`} className="agency-select" value={valeur.civilite} onChange={e=>modifier("civilite",e.target.value)}><option value="">Sélectionner</option><option>Monsieur</option><option>Madame</option></select></label>}
   {champ("nom","Nom","text",true)}{champ("prenom","Prénoms","text",true)}
   {(coordonneesObligatoires||permis||naissanceObligatoire)&&<>{champ("date_naissance","Date de naissance","date",true)}{coordonneesObligatoires&&champ("lieu_naissance","Lieu de naissance")}{champ("telephone","Téléphone","tel",true)}
   <div className="agency-field"><label htmlFor={`${prefixe}-profession`}>Profession{permis?" *":""}</label><MetierSelect id={`${prefixe}-profession`} value={valeur.profession} onChange={m=>modifier("profession",m.libelle)} required={permis} disabled={lectureSeule}/></div></>}
   {coordonneesObligatoires&&<>{champ("adresse_email","Email","email",true)}{champ("nui","NUI","text",true)}</>}
   {champ("adresse","Adresse")}{champ("ville","Ville")}
 </div>{cni&&<><h3 className="agency-subheading">Carte nationale d’identité (CNI)</h3><div className="agency-native-grid">
   {champ("numero_cni","Numéro de CNI","text",true)}{champ("cni_delivree_le","CNI délivrée le","date")}{champ("cni_valide_jusqu_au","CNI valable jusqu’au","date")}{champ("cni_delivree_a","Lieu de délivrance de la CNI")}
 </div></>}{permis&&<><h3 className="agency-subheading">Permis de conduire</h3><div className="agency-native-grid">
   {champ("numero_permis","Numéro du permis","text",true)}
   <label className="agency-field" htmlFor={`${prefixe}-categorie_permis`}><span>Catégorie du permis *</span><select id={`${prefixe}-categorie_permis`} className="agency-select" required value={moto?"A":valeur.categorie_permis} disabled={moto||lectureSeule} onChange={e=>modifier("categorie_permis",e.target.value)}>{!moto&&<option value="">Sélectionner</option>}{(moto?["A"]:["B","C","D","E","F","G"]).map(c=><option key={c} value={c}>Catégorie {c}</option>)}</select></label>
   {champ("permis_delivre_le","Permis obtenu le","date",true)}{champ("permis_valide_jusqu_au","Permis valable jusqu’au","date",true)}
 </div></>}
 {children}
 </fieldset>;
}
import type {ReactNode} from "react";
