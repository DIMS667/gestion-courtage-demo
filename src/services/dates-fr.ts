// Dates saisies et affichées en jour/mois/année, quelle que soit la langue du navigateur.
// Les valeurs échangées avec le serveur restent au format AAAA-MM-JJ.

/** « 07102027 » ou « 07/10/2027 » pendant la frappe → « 07/10/2027 » (les « / » s'ajoutent seuls). */
export function masquerDate(saisie: string): string {
  const chiffres = saisie.replace(/\D/g, "").slice(0, 8);
  const parties = [chiffres.slice(0, 2), chiffres.slice(2, 4), chiffres.slice(4)].filter(Boolean);
  return parties.join("/");
}

/** « 2027-10-07 » → « 07/10/2027 » ; vide si la valeur n'est pas une date. */
export function isoVersTexte(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : "";
}

/** « 07/10/2027 » → « 2027-10-07 » ; vide si la date est incomplète ou n'existe pas (ex. 31/02). */
export function texteVersIso(texte: string): string {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(texte);
  if (!m) return "";
  const [jour, mois, annee] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(annee, mois - 1, jour));
  if (annee < 1900 || date.getUTCFullYear() !== annee || date.getUTCMonth() !== mois - 1 || date.getUTCDate() !== jour) return "";
  return `${m[3]}-${m[2]}-${m[1]}`;
}

/** Message de validation du champ, ou "" si la saisie est correcte. */
export function erreurDate(texte: string, bornes: {min?: string; max?: string} = {}): string {
  if (!texte) return "";
  const iso = texteVersIso(texte);
  if (!iso) return "date incomplète ou inexistante (format JJ/MM/AAAA)";
  if (bornes.min && iso < bornes.min) return `la date doit être le ${isoVersTexte(bornes.min)} ou après`;
  if (bornes.max && iso > bornes.max) return `la date doit être le ${isoVersTexte(bornes.max)} ou avant`;
  return "";
}
