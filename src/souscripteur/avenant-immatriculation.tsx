// Avenant de changement d'immatriculation : même véhicule (même châssis), nouvelle plaque, sans prime.
// Code CIMA art. 7 (avenant signé des parties), art. 12 (déclaration sous 15 jours).
import { useState, type FormEvent } from "react";
import { LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ChampDate } from "../components/champ-date";
import { apiBackoffice } from "../services/api-backoffice";
import { dateCouranteCameroun } from "../services/dates";
import { formaterImmatriculation } from "../services/immatriculation";
import "../souscription-agence.css";

export const DELAI_DECLARATION_JOURS = 15;

/** Plus tôt possible : début de la période, ou 15 jours avant aujourd'hui (art. 12). */
export function dateEffetMinimale(debutPeriode: string, aujourdhui: string): string {
  const [a, m, j] = aujourdhui.split("-").map(Number);
  const limite = new Date(Date.UTC(a, m - 1, j - DELAI_DECLARATION_JOURS)).toISOString().slice(0, 10);
  return debutPeriode > limite ? debutPeriode : limite;
}

export function AvenantImmatriculation({ contratId, numeroPolice, ancienne, debutPeriode, onFermer, onEnregistre }: {
  contratId: string;
  numeroPolice: string;
  ancienne: string;
  debutPeriode: string;
  onFermer: () => void;
  onEnregistre: (numero: string) => void;
}) {
  const aujourdhui = dateCouranteCameroun();
  const [nouvelle, setNouvelle] = useState("");
  const [dateEffet, setDateEffet] = useState(aujourdhui);
  const [carteGrise, setCarteGrise] = useState<File | null>(null);
  const [commentaire, setCommentaire] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");

  const enregistrer = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (envoi || !event.currentTarget.reportValidity()) return;
    if (formaterImmatriculation(nouvelle) === formaterImmatriculation(ancienne)) {
      setErreur("La nouvelle immatriculation est identique à l’actuelle.");
      return;
    }
    if (!carteGrise) return;
    const formulaire = new FormData();
    formulaire.append("nouvelle_immatriculation", nouvelle);
    formulaire.append("date_effet", dateEffet);
    formulaire.append("commentaire", commentaire);
    formulaire.append("carte_grise", carteGrise);
    setEnvoi(true);
    setErreur("");
    try {
      const avenant = await apiBackoffice.creerAvenantImmatriculation(contratId, formulaire);
      toast.success(`Avenant ${avenant.numero} enregistré. Imprimez-le pour les signatures.`);
      onEnregistre(avenant.numero);
    } catch (cause) {
      setErreur(cause instanceof Error ? cause.message : "Enregistrement de l’avenant impossible.");
    } finally {
      setEnvoi(false);
    }
  };

  return <Dialog open onOpenChange={ouvert => { if (!ouvert && !envoi) onFermer(); }}>
    <DialogContent className="souscripteur-modifier">
      <DialogHeader>
        <DialogTitle>Avenant — changement d’immatriculation</DialogTitle>
        <DialogDescription>
          Police {numeroPolice}. Même véhicule (même numéro de châssis), nouvelle plaque. La prime, les garanties et la période ne changent pas.
        </DialogDescription>
      </DialogHeader>
      <form id="form-avenant-immatriculation" className="souscripteur-modifier-corps" onSubmit={event => void enregistrer(event)}>
        <div className="agency-native-grid">
          <label className="agency-field" htmlFor="avenant-ancienne"><span>Immatriculation actuelle</span>
            <Input id="avenant-ancienne" readOnly value={ancienne || "—"} />
          </label>
          <label className="agency-field" htmlFor="avenant-nouvelle"><span>Nouvelle immatriculation <span aria-hidden="true">*</span></span>
            <Input id="avenant-nouvelle" autoFocus required minLength={4} maxLength={40} autoComplete="off" placeholder="LT 456 CD"
              value={nouvelle} onChange={event => setNouvelle(formaterImmatriculation(event.target.value))} />
          </label>
          <label className="agency-field" htmlFor="avenant-date"><span>Date du changement <span aria-hidden="true">*</span></span>
            <ChampDate id="avenant-date" required value={dateEffet} onChange={setDateEffet}
              min={dateEffetMinimale(debutPeriode, aujourdhui)} max={aujourdhui} aria-describedby="avenant-date-aide" />
            <small id="avenant-date-aide">À déclarer dans les 15 jours (Code CIMA art. 12).</small>
          </label>
          <label className="agency-field" htmlFor="avenant-carte-grise"><span>Nouvelle carte grise <span aria-hidden="true">*</span></span>
            <Input id="avenant-carte-grise" type="file" required accept="application/pdf,image/jpeg,image/png"
              onChange={event => setCarteGrise(event.target.files?.[0] ?? null)} />
          </label>
        </div>
        <label className="agency-field" htmlFor="avenant-commentaire"><span>Commentaire</span>
          <Textarea id="avenant-commentaire" maxLength={1000} rows={2} value={commentaire} onChange={event => setCommentaire(event.target.value)} />
        </label>
        <p className="souscripteur-note">L’avenant devra être imprimé et signé par le souscripteur et par la compagnie (Code CIMA art. 7).</p>
        {erreur && <p role="alert" className="souscripteur-modifier-erreur">{erreur}</p>}
      </form>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onFermer} disabled={envoi}>Annuler</Button>
        <Button type="submit" form="form-avenant-immatriculation" disabled={envoi}>{envoi && <LoaderCircle className="animate-spin" />}Enregistrer l’avenant</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}
