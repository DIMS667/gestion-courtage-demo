export type MotifWhatsApp = "propositions" | "police" | "suivi";

export function numeroWhatsApp(numero: string): string | null {
  if (!/^\+?[\d\s().-]+$/.test(numero.trim())) return null;
  let chiffres = numero.replace(/\D/g, "");
  if (chiffres.startsWith("00")) chiffres = chiffres.slice(2);
  if (/^6\d{8}$/.test(chiffres)) chiffres = `237${chiffres}`;
  return /^[1-9]\d{7,14}$/.test(chiffres) ? chiffres : null;
}

export function messageWhatsAppClient({
  nomClient, nomGestionnaire, reference, motif, urlPortail,
}: {
  nomClient: string;
  nomGestionnaire: string;
  reference: string;
  motif: MotifWhatsApp;
  urlPortail: string;
}): string {
  const lienDossier = `${urlPortail.replace(/\/+$/, "")}/espace/demandes/${encodeURIComponent(reference)}`;
  const annonces: Record<MotifWhatsApp, string> = {
    propositions: "Vos propositions d’assurance sont disponibles dans votre espace client.",
    police: "Votre police d’assurance est disponible dans votre espace client.",
    suivi: "Je vous contacte au sujet du suivi de votre dossier d’assurance.",
  };
  return `Bonjour ${nomClient},\n\n${annonces[motif]}\nDossier : ${reference}\n${lienDossier}\n\n${nomGestionnaire}\nGestionnaire — FOLLOW-UP INSURANCE`;
}

export function lienWhatsAppClient(numero: string, message: string): string | null {
  const destination = numeroWhatsApp(numero);
  return destination ? `https://wa.me/${destination}?text=${encodeURIComponent(message)}` : null;
}
