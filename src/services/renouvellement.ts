// Règles de renouvellement (mêmes que le serveur, partage/souscriptions/renouvellement.py) :
// - de 7 jours avant à 7 jours après l'échéance ;
// - même durée que la souscription d'origine ;
// - la nouvelle période doit commencer dans l'année portée par le numéro de police.
export const FENETRE_RENOUVELLEMENT_JOURS = 7;

type ContratRenouvelable = { numero_police: string | null; reference: string; date_effet: string; date_expiration: string };

const decaler = (iso: string, jours: number) => {
  const [a, m, j] = iso.slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(a, m - 1, j + jours)).toISOString().slice(0, 10);
};
const dateFr = (iso: string) => iso.slice(0, 10).split("-").reverse().join("/");

export function anneePolice(contrat: ContratRenouvelable): number {
  const trouvee = /(?<!\d)(20\d{2})(?!\d)/.exec(contrat.numero_police || contrat.reference || "");
  return trouvee ? Number(trouvee[1]) : Number(contrat.date_effet.slice(0, 4));
}

/** Lendemain de l'échéance, jamais dans le passé. */
export function debutRenouvellement(dateExpiration: string, aujourdhui: string): string {
  const lendemain = decaler(dateExpiration, 1);
  return lendemain > aujourdhui ? lendemain : aujourdhui;
}

/** null si le contrat peut être renouvelé aujourd'hui, sinon la raison. */
export function motifRenouvellementImpossible(contrat: ContratRenouvelable, aujourdhui: string): string | null {
  const ouverture = decaler(contrat.date_expiration, -FENETRE_RENOUVELLEMENT_JOURS);
  const limite = decaler(contrat.date_expiration, FENETRE_RENOUVELLEMENT_JOURS);
  if (aujourdhui < ouverture) return `Renouvellement possible à partir du ${dateFr(ouverture)} (7 jours avant l’échéance).`;
  if (aujourdhui > limite) return `Délai de renouvellement dépassé depuis le ${dateFr(limite)} : faites une nouvelle souscription.`;
  const debut = debutRenouvellement(contrat.date_expiration, aujourdhui);
  const annee = anneePolice(contrat);
  if (Number(debut.slice(0, 4)) !== annee) return `La nouvelle période commencerait en ${debut.slice(0, 4)} (police de ${annee}) : faites une nouvelle souscription.`;
  return null;
}
