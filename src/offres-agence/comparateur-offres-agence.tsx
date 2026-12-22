// Écran « Offre » de la souscription en agence : comparer les propositions avec le client
// présent, en retenir une, puis passer au règlement.
import {useEffect, useMemo, useState, type ReactNode} from "react";
import {Check, ChevronDown, LoaderCircle, Minus, Plus, TriangleAlert} from "lucide-react";
import {Button} from "@/components/ui/button";
import {DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger} from "@/components/ui/dropdown-menu";
import {apiBackoffice, type OffreAssuranceBackoffice} from "../services/api-backoffice";
import {resumeFranchise} from "../services/garanties-valeur";
import {dateEcheanceAssurance} from "../services/durees-assurance";
import "./comparateur-offres-agence.css";

export type ActionOffreAgence = {cle: string; libelle: string; icone: ReactNode; onClick: () => void; chargement?: boolean};

const fcfa = (montant: number) => `${Math.round(montant).toLocaleString("fr-FR")} FCFA`;
const dateLongue = (valeur: string) => {
  if (!/^\d{4}-\d{2}-\d{2}/.test(valeur)) return "";
  return new Date(`${valeur.slice(0, 10)}T12:00:00`).toLocaleDateString("fr-FR", {day: "numeric", month: "long", year: "numeric"});
};
const objet = (valeur: unknown): Record<string, unknown> => typeof valeur === "object" && valeur !== null && !Array.isArray(valeur) ? valeur as Record<string, unknown> : {};
const detailGaranties = (offre: OffreAssuranceBackoffice) => {
  const lignes = offre.detail_calcul.garanties_detail;
  return Array.isArray(lignes) ? lignes.map(objet) : [];
};
const texte = (valeur: unknown) => typeof valeur === "string" ? valeur.trim() : "";

export const offreComplete = (offre: OffreAssuranceBackoffice) => offre.detail_calcul.calcul_complet !== false && offre.prime_xaf > 0;

/** Offres complètes de la moins chère à la plus chère, puis celles dont le calcul reste à compléter. */
export function trierOffres(offres: OffreAssuranceBackoffice[]): OffreAssuranceBackoffice[] {
  return [...offres].sort((a, b) => Number(offreComplete(b)) - Number(offreComplete(a)) || a.prime_xaf - b.prime_xaf);
}

/** Toutes les garanties proposées par au moins une offre, dans leur ordre d'apparition. */
export function garantiesComparees(offres: OffreAssuranceBackoffice[]): string[] {
  return [...new Set(offres.flatMap(o => o.garanties))];
}

type LogoCompagnie = {nom: string; sigle: string; logo_url: string | null};

/** Logo de la compagnie, ou ses initiales tant qu'aucun logo n'est enregistré. */
function LogoAssureur({nom, compagnie}: {nom: string; compagnie?: LogoCompagnie}) {
  const [echec, setEchec] = useState(false);
  if (compagnie?.logo_url && !echec) {
    // URL signée du stockage privé R2, fournie par l’API (application Vite, pas Next).
    // eslint-disable-next-line @next/next/no-img-element
    return <span className="offre-agence-logo"><img src={compagnie.logo_url} alt="" onError={() => setEchec(true)}/></span>;
  }
  const initiales = (compagnie?.sigle || nom.split(/\s+/).filter(m => m.length > 2).slice(0, 2).map(m => m[0]).join("") || nom.slice(0, 2)).slice(0, 3).toUpperCase();
  return <span className="offre-agence-logo offre-agence-logo--initiales" aria-hidden="true">{initiales}</span>;
}

function decrireObjet(donnees: Record<string, unknown>): string {
  const vehicule = objet(donnees.vehicule);
  const nom = [texte(vehicule.marque), texte(vehicule.modele)].filter(Boolean).join(" ");
  return [nom, texte(vehicule.immatriculation)].filter(Boolean).join(" · ");
}

export function ComparateurOffresAgence({offres, donnees, chargement, peutCreer, actions, renduDetail, onCompleter, onRetenir}: {
  offres: OffreAssuranceBackoffice[];
  donnees: Record<string, unknown>;
  chargement: boolean;
  peutCreer: boolean;
  actions: ActionOffreAgence[];
  renduDetail: (offre: OffreAssuranceBackoffice) => ReactNode;
  onCompleter: (offre: OffreAssuranceBackoffice) => void;
  onRetenir: (offre: OffreAssuranceBackoffice) => Promise<void>;
}) {
  const triees = useMemo(() => trierOffres(offres), [offres]);
  const garanties = useMemo(() => garantiesComparees(offres), [offres]);
  const completes = triees.filter(offreComplete);
  const moinsChere = completes.length > 1 ? completes[0] : undefined;
  const [choix, setChoix] = useState<string>(() => offres.find(o => o.selectionnee)?.id ?? "");
  const [confirme, setConfirme] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");
  const [logos, setLogos] = useState<Record<string, LogoCompagnie>>({});
  useEffect(() => {
    let vivant = true;
    // Les logos sont un plus : sans eux, les initiales de la compagnie s'affichent.
    apiBackoffice.listerPartenaires()
      .then(compagnies => { if (vivant) setLogos(Object.fromEntries(compagnies.map(c => [c.id, c]))); })
      .catch(() => undefined);
    return () => { vivant = false; };
  }, []);
  const retenue = triees.find(o => o.id === choix && offreComplete(o));
  const dejaRetenue = offres.find(o => o.selectionnee);

  const objetAssure = decrireObjet(donnees);
  const reference = completes[0] ?? triees[0];
  const resume = [
    `${offres.length} offre${offres.length > 1 ? "s" : ""}${objetAssure ? ` pour ${objetAssure}` : ""}`,
    reference ? `${reference.duree_mois} mois à partir du ${dateLongue(reference.date_effet)}` : "",
    completes.length > 1 ? `de ${fcfa(completes[0].prime_xaf)} à ${fcfa(completes[completes.length - 1].prime_xaf)}` : "",
  ].filter(Boolean).join(" · ");

  const choisir = (offre: OffreAssuranceBackoffice) => {
    if (envoi) return;
    setChoix(offre.id);
    setConfirme(false);
    setErreur("");
  };

  const retenir = async () => {
    if (!retenue || !confirme || envoi) return;
    setEnvoi(true);
    setErreur("");
    try {
      await onRetenir(retenue);
    } catch (cause) {
      setErreur(cause instanceof Error ? cause.message : "Le choix n’a pas pu être enregistré.");
    } finally {
      setEnvoi(false);
    }
  };

  const enCours = actions.find(a => a.chargement);
  const boutonAjout = actions.length === 0 ? null
    : actions.length === 1
      ? <Button variant="outline" disabled={!!enCours} onClick={actions[0].onClick}>{enCours ? <LoaderCircle className="animate-spin"/> : actions[0].icone}{actions[0].libelle}</Button>
      : <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" disabled={!!enCours}>{enCours ? <LoaderCircle className="animate-spin"/> : <Plus/>}Ajouter une offre<ChevronDown/></Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {actions.map(a => <DropdownMenuItem key={a.cle} onSelect={a.onClick}>{a.icone}{a.libelle}</DropdownMenuItem>)}
        </DropdownMenuContent>
      </DropdownMenu>;

  return <section className="offres-agence" aria-labelledby="offres-agence-titre">
    <header className="offres-agence-entete">
      <div>
        <h2 id="offres-agence-titre" tabIndex={-1}>Choisir l’offre avec le client</h2>
        {!chargement && offres.length > 0 && <p>{resume}</p>}
      </div>
      {peutCreer && boutonAjout}
    </header>

    {chargement
      ? <div className="offres-agence-chargement" aria-label="Chargement des offres"><LoaderCircle className="animate-spin"/>Chargement des offres…</div>
      : offres.length === 0
        ? <div className="offres-agence-vide">
          <strong>Aucune offre pour le moment</strong>
          <p>Calculez une proposition avec le tarifaire d’une compagnie : elle apparaîtra ici pour être comparée.</p>
          {peutCreer && boutonAjout}
        </div>
        : <>
          <div className="offres-agence-cartes" role="radiogroup" aria-label="Offres proposées">
            {triees.map(offre => {
              const complete = offreComplete(offre);
              const choisie = offre.id === choix;
              return <article key={offre.id} className={`offre-agence${choisie ? " est-choisie" : ""}${complete ? "" : " est-incomplete"}`}>
                <label className="offre-agence-carte">
                  <input type="radio" className="sr-only" name="offre-agence" value={offre.id} checked={choisie} disabled={!complete || envoi} onChange={() => choisir(offre)}/>
                  <span className="offre-agence-haut">
                    <span className="offre-agence-etiquettes">
                      {offre.selectionnee && <span className="etiquette etiquette--retenue">Retenue</span>}
                      {moinsChere?.id === offre.id && <span className="etiquette etiquette--prix">Moins chère</span>}
                      {!complete && <span className="etiquette etiquette--alerte">Calcul à compléter</span>}
                    </span>
                    <span className="offre-agence-radio" aria-hidden="true">{choisie && <span/>}</span>
                  </span>
                  <span className="offre-agence-compagnie">
                    <LogoAssureur nom={offre.assureur} compagnie={offre.compagnie_id ? logos[offre.compagnie_id] : undefined}/>
                    <strong>{offre.assureur}</strong>
                  </span>
                  <span className="offre-agence-prix">
                    <strong>{fcfa(offre.prime_xaf)}</strong>
                    <small>{complete ? "TTC" : "Prime provisoire"} · {offre.duree_mois} mois · franchise {resumeFranchise(offre.franchise_xaf, detailGaranties(offre)).toLowerCase()}</small>
                    {moinsChere && complete && offre.id !== moinsChere.id && <small className="offre-agence-ecart">+{fcfa(offre.prime_xaf - moinsChere.prime_xaf)} par rapport à la moins chère</small>}
                  </span>
                </label>
                {!complete && peutCreer && <div className="offre-agence-incomplete">
                  <TriangleAlert size={16} aria-hidden="true"/>
                  <span>Il manque des montants pour finaliser ce prix.</span>
                  <Button type="button" size="sm" variant="outline" onClick={() => onCompleter(offre)}>Compléter le calcul</Button>
                </div>}
              </article>;
            })}
          </div>

          {garanties.length > 0 && <section className="offres-agence-section" aria-labelledby="offres-agence-garanties">
            <h3 id="offres-agence-garanties">Comparer les garanties</h3>
            <div className="offres-agence-tableau">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Garantie</th>
                    {triees.map(o => <th scope="col" key={o.id} className={o.id === choix ? "est-choisie" : undefined}>
                      {o.assureur}{o.id === choix && <span className="sr-only"> (offre choisie)</span>}
                    </th>)}
                  </tr>
                </thead>
                <tbody>
                  {garanties.map(g => <tr key={g}>
                    <th scope="row">{g}</th>
                    {triees.map(o => {
                      const incluse = o.garanties.includes(g);
                      const franchise = detailGaranties(o).find(ligne => ligne.libelle === g)?.franchise;
                      return <td key={o.id} className={o.id === choix ? "est-choisie" : undefined}>
                        <span className={incluse ? "est-incluse" : "est-absente"}>
                          {incluse ? <Check size={16} aria-hidden="true"/> : <Minus size={16} aria-hidden="true"/>}{incluse ? "Incluse" : "Non incluse"}
                        </span>
                        {incluse && typeof franchise === "string" && <small className="offre-agence-franchise">Franchise : {franchise}</small>}
                      </td>;
                    })}
                  </tr>)}
                  <tr>
                    <th scope="row">Franchise</th>
                    {triees.map(o => <td key={o.id} className={o.id === choix ? "est-choisie" : undefined}>{resumeFranchise(o.franchise_xaf, detailGaranties(o))}</td>)}
                  </tr>
                </tbody>
              </table>
            </div>
          </section>}

          {retenue && (() => {
            const detail = renduDetail(retenue);
            const conditions = retenue.options.length > 0 || retenue.exclusions.length > 0 || retenue.documents_requis.length > 0 || !!retenue.conseil;
            return <section className="offres-agence-section offre-agence-detail" aria-labelledby="offres-agence-detail">
              <h3 id="offres-agence-detail">Offre {retenue.assureur}</h3>
              <dl className="offre-agence-periode">
                <div><dt>Durée</dt><dd>{retenue.duree_mois} mois</dd></div>
                <div><dt>Du</dt><dd>{dateLongue(retenue.date_effet)}</dd></div>
                <div><dt>Au</dt><dd>{dateLongue(dateEcheanceAssurance(retenue.date_effet.slice(0, 10), retenue.duree_mois))}</dd></div>
                <div><dt>Référence</dt><dd>{retenue.reference}</dd></div>
              </dl>
              {detail && <details className="offre-agence-depliant">
                <summary>Voir le détail du prix</summary>
                {detail}
              </details>}
              {conditions && <details className="offre-agence-depliant">
                <summary>Voir les conditions de l’offre</summary>
                <div className="offre-agence-conditions">
                  {retenue.options.length > 0 && <div><strong>Options</strong><ul>{retenue.options.map(o => <li key={o}>{o}</li>)}</ul></div>}
                  {retenue.exclusions.length > 0 && <div><strong>Exclusions</strong><ul>{retenue.exclusions.map(e => <li key={e}>{e}</li>)}</ul></div>}
                  {retenue.documents_requis.length > 0 && <div><strong>Documents requis</strong><ul>{retenue.documents_requis.map(d => <li key={d}>{d}</li>)}</ul></div>}
                  {retenue.conseil && <div><strong>Conseil au client</strong><p>{retenue.conseil}</p></div>}
                </div>
              </details>}
            </section>;
          })()}
        </>}

    {!chargement && offres.length > 0 && peutCreer && <div className="offres-agence-barre">
      {retenue
        ? <>
          <p className="offres-agence-choix">
            <small>{dejaRetenue?.id === retenue.id ? "Offre retenue" : "Offre choisie"}</small>
            <strong>{retenue.assureur} — {fcfa(retenue.prime_xaf)}</strong>
          </p>
          <label className="offres-agence-confirmation">
            <input type="checkbox" checked={confirme} disabled={envoi} onChange={e => setConfirme(e.target.checked)}/>
            <span>Le client a vérifié les garanties et confirme ce choix.</span>
          </label>
          <Button type="button" disabled={!confirme || envoi} onClick={() => void retenir()}>
            {envoi ? <LoaderCircle className="animate-spin"/> : <Check/>}Retenir cette offre et passer au règlement
          </Button>
        </>
        : <p className="offres-agence-choix offres-agence-choix--vide">Sélectionnez l’offre choisie par le client.</p>}
      {erreur && <p role="alert" className="offres-agence-erreur">{erreur}</p>}
    </div>}
  </section>;
}
