export function ChoixOuiNon({id,libelle,valeur,onChange,disabled=false,required=true}:{
  id:string;libelle:string;valeur:boolean|null;onChange:(valeur:boolean)=>void;disabled?:boolean;required?:boolean;
}) {
  return <fieldset className="grid min-w-0 gap-2" disabled={disabled}>
    <legend className="mb-2 text-sm font-medium">{libelle}{required?" *":""}</legend>
    <div className="flex flex-wrap gap-3">
      {([true,false] as const).map(choix=><label key={String(choix)} className={`flex cursor-pointer items-center gap-2 rounded-lg border px-4 py-2.5 text-sm ${valeur===choix?"border-blue-400 bg-blue-50":"bg-white"}`}>
        <input id={`${id}-${choix?"oui":"non"}`} type="radio" name={id} required={required} checked={valeur===choix} disabled={disabled} onChange={()=>onChange(choix)} className="accent-blue-700"/>
        {choix?"Oui":"Non"}
      </label>)}
    </div>
  </fieldset>;
}
