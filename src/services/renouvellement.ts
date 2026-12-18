// Règles de renouvellement (mêmes que le serveur, partage/souscriptions/renouvellement.py) :
// - quand on veut, avant ou après l'échéance ; la nouvelle période commence après l'échéance ;
// - même durée que la souscription d'origine ;
// - la nouvelle période doit commencer dans l'année portée par le numéro de police.
type ContratRenouvelable = { numero_police: string | null; reference: string; date_effet: string; date_expiration: string };

const decaler = (iso: string, jours: number) => {
  const [a, m, j] = iso.slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(a, m - 1, j + jours)).toISOString().slice(0, 10);
};

export function anneePolice(contrat: Omit<ContratRenouvelable, "date_expiration">): number {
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
  const debut = debutRenouvellement(contrat.date_expiration, aujourdhui);
  const annee = anneePolice(contrat);
  if (Number(debut.slice(0, 4)) !== annee) return `La nouvelle période commencerait en ${debut.slice(0, 4)} (police de ${annee}) : faites une nouvelle souscription.`;
  return null;
}
