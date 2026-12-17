// Champ date toujours affiché en JJ/MM/AAAA (le champ natif suit la langue du navigateur, souvent MM/JJ/AAAA).
// La valeur reçue et renvoyée reste au format AAAA-MM-JJ.
import {useEffect, useRef, useState} from "react";
import {CalendarDays} from "lucide-react";
import {fr} from "react-day-picker/locale";
import {Calendar} from "@/components/ui/calendar";
import {Input} from "@/components/ui/input";
import {Popover, PopoverContent, PopoverTrigger} from "@/components/ui/popover";
import {erreurDate, isoVersTexte, masquerDate, texteVersIso} from "../services/dates-fr";
import "./champ-date.css";

type Props = {
  id?: string;
  value: string;
  onChange: (iso: string) => void;
  min?: string;
  max?: string;
  required?: boolean;
  readOnly?: boolean;
  disabled?: boolean;
  className?: string;
  "aria-describedby"?: string;
};

const versDate = (iso: string) => new Date(`${iso}T12:00:00`);
const versIso = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

export function ChampDate({id, value, onChange, min, max, required, readOnly, disabled, className, ...aria}: Props) {
  const [texte, setTexte] = useState(() => isoVersTexte(value));
  const [valeurConnue, setValeurConnue] = useState(value);
  const [ouvert, setOuvert] = useState(false);
  const champ = useRef<HTMLInputElement>(null);

  // La valeur change de l'extérieur (calcul, reprise d'un dossier) : on l'affiche, sans écraser une saisie en cours.
  if (value !== valeurConnue) {
    setValeurConnue(value);
    if (value !== texteVersIso(texte)) setTexte(isoVersTexte(value));
  }

  const message = erreurDate(texte, {min, max});
  useEffect(() => { champ.current?.setCustomValidity(message ? `Date : ${message}` : ""); }, [message]);

  const saisir = (brut: string) => {
    const masque = masquerDate(brut);
    setTexte(masque);
    const iso = texteVersIso(masque);
    if (iso !== value) onChange(iso);
  };

  const fige = readOnly || disabled;
  return <div className={`champ-date ${className ?? ""}`}>
    <Input ref={champ} id={id} type="text" inputMode="numeric" autoComplete="off" placeholder="JJ/MM/AAAA"
      maxLength={10} required={required} readOnly={readOnly} disabled={disabled} value={texte}
      aria-describedby={aria["aria-describedby"]} aria-invalid={message ? true : undefined}
      onChange={e => saisir(e.target.value)}/>
    {!fige && <Popover open={ouvert} onOpenChange={setOuvert}>
      <PopoverTrigger asChild>
        <button type="button" className="champ-date-bouton" aria-label="Choisir dans le calendrier">
          <CalendarDays size={16} aria-hidden="true"/>
        </button>
      </PopoverTrigger>
      <PopoverContent className="champ-date-calendrier" align="end">
        <Calendar mode="single" locale={fr} captionLayout="dropdown"
          formatters={{formatMonthDropdown: date => date.toLocaleString("fr-FR", {month: "short"})}}
          selected={value ? versDate(value) : undefined}
          defaultMonth={value ? versDate(value) : min ? versDate(min) : max ? versDate(max) : undefined}
          startMonth={new Date(1920, 0)} endMonth={new Date(new Date().getFullYear() + 5, 11)}
          disabled={[...(min ? [{before: versDate(min)}] : []), ...(max ? [{after: versDate(max)}] : [])]}
          onSelect={date => { if (date) { const iso = versIso(date); setTexte(isoVersTexte(iso)); onChange(iso); setOuvert(false); } }}/>
      </PopoverContent>
    </Popover>}
  </div>;
}
