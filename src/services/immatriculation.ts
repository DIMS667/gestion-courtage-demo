/**
 * Met l'immatriculation en forme pendant la saisie : majuscules et un espace entre lettres et chiffres.
 * « lt123ab » → « LT 123 AB » ; « CEMT551EA » → « CEMT 551 EA ».
 */
export function formaterImmatriculation(saisie: string): string {
  const brut = saisie.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return (brut.match(/[A-Z]+|[0-9]+/g) ?? []).join(" ");
}
