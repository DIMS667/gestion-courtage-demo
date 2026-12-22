// Suspension de garantie puis remise en vigueur (Code CIMA art. 7 et 16, règle des 3/4 de la compagnie).
// Les calculs (jours, report, remboursement) viennent du serveur : partage/souscriptions/suspension.py.
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Info, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { ChampDate } from "../components/champ-date";
import { appelerAgence } from "../services/agence";
import { dateCouranteCameroun } from "../services/dates";
import "../souscription-agence.css";

const MOTIFS = { panne: "Véhicule en panne ou en réparation", absence: "Absence ou voyage du souscripteur", autre: "Autre immobilisation du véhicule" } as const;
type Avantage = "aucun" | "report" | "remboursement";
export type CalculReprise = {
  jours: number; avantage_ouvert: boolean; raison_sans_avantage: string | null; jours_report: number;
  nouvelle_echeance: string | null; remboursement_xaf: number | null; avantages_possibles: Avantage[]; echeance: string;
  sans_report?: string | null;
};

const dateFr = (iso: string) => iso.slice(0, 10).split("-").reverse().join("/");
const chemin = (contratId: string, suite: string) => `/contrats/${encodeURIComponent(contratId)}/${suite}`;
const dateComplete = (iso: string) => /^\d{4}-\d{2}-\d{2}$/.test(iso);

/** Libellés des choix ouverts à la remise en vigueur. */
export function choixReprise(calcul: CalculReprise): { valeur: Avantage; titre: string; detail: string }[] {
  return calcul.avantages_possibles.map(valeur => valeur === "report"
    ? { valeur, titre: `Reporter l’échéance au ${dateFr(calcul.nouvelle_echeance ?? calcul.echeance)}`, detail: `3/4 de ${calcul.jours} jours : ${calcul.jours_report} jours de plus.` }
    : valeur === "remboursement"
      ? { valeur, titre: `Rembourser ${(calcul.remboursement_xaf ?? 0).toLocaleString("fr-FR")} FCFA`, detail: `3/4 du prorata de la prime nette. L’échéance reste au ${dateFr(calcul.echeance)}.` }
      : { valeur, titre: "Reprise sans compensation", detail: calcul.raison_sans_avantage ?? "" });
}

type Props = { contratId: string; numeroPolice: string; onFermer: () => void; onEnregistre: () => void };

function CadreAvenant({ titre, description, formulaire, bloque, envoi, erreur, onFermer, onValider, children }: {
  titre: string; description: string; formulaire: string; bloque?: boolean; envoi: boolean; erreur: string;
  onFermer: () => void; onValider: () => void; children: ReactNode;
}) {
  const soumettre = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!envoi && !bloque && event.currentTarget.reportValidity()) onValider();
  };
  return <Dialog open onOpenChange={ouvert => { if (!ouvert && !envoi) onFermer(); }}>
    <DialogContent className="souscripteur-modifier">
      <DialogHeader><DialogTitle>{titre}</DialogTitle><DialogDescription>{description}</DialogDescription></DialogHeader>
      <form id={formulaire} className="souscripteur-modifier-corps" onSubmit={soumettre}>
        {children}
        <p className="souscripteur-note">L’avenant devra être imprimé et signé par le souscripteur et par la compagnie (Code CIMA art. 7).</p>
        {erreur && <p role="alert" className="souscripteur-modifier-erreur">{erreur}</p>}
      </form>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onFermer} disabled={envoi}>Annuler</Button>
        <Button type="submit" form={formulaire} disabled={envoi || bloque}>{envoi && <LoaderCircle className="animate-spin" />}Enregistrer l’avenant</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}

/** Encadré qui explique au gestionnaire pourquoi un choix n'est pas proposé. */
function Explication({ titre, children }: { titre: string; children: ReactNode }) {
  return <div className="souscripteur-explication" role="note">
    <Info aria-hidden="true" size={18} />
    <p><strong>{titre}</strong>{children}</p>
  </div>;
}

function useEnvoi(onEnregistre: () => void) {
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");
  const envoyer = async (url: string, donnees: object) => {
    setEnvoi(true);
    setErreur("");
    try {
      const avenant = await appelerAgence<{ numero: string }>(url, "POST", donnees);
      toast.success(`Avenant ${avenant.numero} enregistré. Imprimez-le pour les signatures.`);
      onEnregistre();
    } catch (cause) {
      setErreur(cause instanceof Error ? cause.message : "Enregistrement de l’avenant impossible.");
      setEnvoi(false);
    }
  };
  return { envoi, erreur, envoyer };
}

function Commentaire({ valeur, onChange }: { valeur: string; onChange: (valeur: string) => void }) {
  return <label className="agency-field" htmlFor="avenant-commentaire"><span>Commentaire</span>
    <Textarea id="avenant-commentaire" maxLength={1000} rows={2} value={valeur} onChange={event => onChange(event.target.value)} />
  </label>;
}

export function AvenantSuspension({ contratId, numeroPolice, echeance, avertissement, onFermer, onEnregistre }: Props & { echeance: string; avertissement?: string | null }) {
  const aujourdhui = dateCouranteCameroun();
  const [debut, setDebut] = useState(aujourdhui);
  const [motif, setMotif] = useState<keyof typeof MOTIFS>("panne");
  const [suiteSinistre, setSuiteSinistre] = useState<boolean | null>(null);
  const [restitues, setRestitues] = useState(false);
  const [commentaire, setCommentaire] = useState("");
  const { envoi, erreur, envoyer } = useEnvoi(onEnregistre);
  return <CadreAvenant titre="Avenant — suspension de garantie" formulaire="form-avenant-suspension" envoi={envoi} erreur={erreur} onFermer={onFermer}
    description={`Police ${numeroPolice}. Pendant la suspension, aucun sinistre n’est couvert et le véhicule ne doit pas circuler.`}
    onValider={() => void envoyer(chemin(contratId, "avenants/suspension"), { date_debut: debut, motif, suite_sinistre: suiteSinistre, documents_restitues: restitues, commentaire })}>
    {avertissement && <Explication titre="Un seul choix possible à la remise en vigueur">{avertissement}</Explication>}
    <div className="agency-native-grid">
      <label className="agency-field" htmlFor="suspension-debut"><span>Début de la suspension <span aria-hidden="true">*</span></span>
        <ChampDate id="suspension-debut" required value={debut} onChange={setDebut} min={aujourdhui} max={echeance} aria-describedby="suspension-aide" />
        <small id="suspension-aide">12 mois au maximum : au-delà, la police est résiliée.</small>
      </label>
      <label className="agency-field" htmlFor="suspension-motif"><span>Motif <span aria-hidden="true">*</span></span>
        <select id="suspension-motif" className="agency-select" value={motif} onChange={event => setMotif(event.target.value as keyof typeof MOTIFS)}>
          {Object.entries(MOTIFS).map(([valeur, libelle]) => <option key={valeur} value={valeur}>{libelle}</option>)}
        </select>
      </label>
    </div>
    <fieldset className="souscripteur-choix">
      <legend>La suspension suit-elle un sinistre couvert ? *</legend>
      <label><input type="radio" name="suite-sinistre" required checked={suiteSinistre === false} onChange={() => setSuiteSinistre(false)} />
        <span><strong>Non</strong><small>Au-delà de 4 semaines, report de l’échéance ou remboursement des 3/4.</small></span></label>
      <label><input type="radio" name="suite-sinistre" required checked={suiteSinistre === true} onChange={() => setSuiteSinistre(true)} />
        <span><strong>Oui</strong><small>Ni report, ni remboursement à la remise en vigueur.</small></span></label>
    </fieldset>
    <label className="souscripteur-case"><input type="checkbox" checked={restitues} onChange={event => setRestitues(event.target.checked)} />
      <span>Le souscripteur a rendu l’attestation et la carte CEMAC</span></label>
    <Commentaire valeur={commentaire} onChange={setCommentaire} />
  </CadreAvenant>;
}

export function AvenantReprise({ contratId, numeroPolice, debut, limite, onFermer, onEnregistre }: Props & { debut: string; limite: string }) {
  const aujourdhui = dateCouranteCameroun();
  const plusTot = debut > aujourdhui ? debut : aujourdhui;
  const [reprise, setReprise] = useState(plusTot);
  const [etat, setEtat] = useState<{ date: string; calcul?: CalculReprise; erreur?: string } | null>(null);
  const [choisi, setChoisi] = useState<Avantage | null>(null);
  const [commentaire, setCommentaire] = useState("");
  const { envoi, erreur, envoyer } = useEnvoi(onEnregistre);
  useEffect(() => {
    if (!dateComplete(reprise)) return;
    let actif = true;
    appelerAgence<CalculReprise>(chemin(contratId, `remise-en-vigueur?date_reprise=${reprise}`))
      .then(calcul => { if (actif) setEtat({ date: reprise, calcul }); })
      .catch(cause => { if (actif) setEtat({ date: reprise, erreur: cause instanceof Error ? cause.message : "Calcul impossible." }); });
    return () => { actif = false; };
  }, [contratId, reprise]);
  const courant = etat?.date === reprise ? etat : null;
  const calcul = courant?.calcul;
  const choix = calcul ? choixReprise(calcul) : [];
  // Un seul choix : il est pris d'office. Deux choix : le gestionnaire décide avec le souscripteur.
  const avantage = choix.length === 1 ? choix[0].valeur : choix.some(c => c.valeur === choisi) ? choisi : null;
  return <CadreAvenant titre="Avenant — remise en vigueur" formulaire="form-avenant-reprise" envoi={envoi} erreur={erreur || courant?.erreur || ""} bloque={!avantage} onFermer={onFermer}
    description={`Police ${numeroPolice}, suspendue depuis le ${dateFr(debut)}. La garantie reprend à la date choisie, jamais avant aujourd’hui.`}
    onValider={() => void envoyer(chemin(contratId, "avenants/remise-en-vigueur"), { date_reprise: reprise, avantage, commentaire })}>
    <div className="agency-native-grid">
      <label className="agency-field" htmlFor="reprise-date"><span>Reprise de la garantie <span aria-hidden="true">*</span></span>
        <ChampDate id="reprise-date" required value={reprise} onChange={setReprise} min={plusTot} max={limite} aria-describedby="reprise-aide" />
        <small id="reprise-aide">{calcul ? `${calcul.jours} jours de suspension.` : `Au plus tard le ${dateFr(limite)}.`}</small>
      </label>
    </div>
    {calcul && choix.length === 0 && <p role="alert" className="souscripteur-modifier-erreur">La police a pris fin pendant la suspension : elle ne peut plus reprendre.</p>}
    {calcul?.sans_report && <Explication titre="Pourquoi un seul choix ?">{calcul.sans_report}</Explication>}
    {choix.length > 0 && <fieldset className="souscripteur-choix">
      <legend>{choix.length > 1 ? "Choix du souscripteur *" : "Compensation"}</legend>
      {choix.map(({ valeur, titre, detail }) => <label key={valeur}>
        <input type="radio" name="avantage" required checked={avantage === valeur} onChange={() => setChoisi(valeur)} />
        <span><strong>{titre}</strong><small>{detail}</small></span>
      </label>)}
    </fieldset>}
    <Commentaire valeur={commentaire} onChange={setCommentaire} />
  </CadreAvenant>;
}
