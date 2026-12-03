import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { lienWhatsAppClient, messageWhatsAppClient, type MotifWhatsApp } from "../services/whatsapp-client";

type Props = {
  reference: string;
  client: { nom_complet: string; numero_telephone: string };
  gestionnaire: string;
  peutPrevenir: boolean;
  propositionsDisponibles: boolean;
  policeDisponible: boolean;
};

function WhatsAppIcon() {
  return <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.52 3.48A11.91 11.91 0 0 0 12.04 0C5.45 0 .09 5.36.09 11.95c0 2.11.55 4.17 1.6 5.99L0 24l6.22-1.63a11.97 11.97 0 0 0 5.82 1.48h.01c6.59 0 11.95-5.36 11.95-11.95 0-3.19-1.24-6.19-3.48-8.42ZM12.05 21.83h-.01a9.9 9.9 0 0 1-5.04-1.38l-.36-.21-3.69.97.98-3.6-.23-.37a9.9 9.9 0 0 1-1.52-5.29c0-5.48 4.45-9.93 9.94-9.93a9.87 9.87 0 0 1 7.02 2.91 9.87 9.87 0 0 1 2.91 7.02c0 5.48-4.46 9.88-10 9.88Zm5.45-7.43c-.3-.15-1.77-.87-2.04-.97-.28-.1-.48-.15-.68.15-.2.3-.77.97-.95 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.67-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.38-.03-.53-.07-.15-.67-1.62-.92-2.22-.24-.58-.48-.5-.68-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.49s1.07 2.89 1.22 3.09c.15.2 2.11 3.22 5.11 4.51.71.3 1.27.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.77-.73 2.02-1.44.25-.7.25-1.3.17-1.43-.07-.12-.27-.2-.57-.35Z"/></svg>;
}

export function PrevenirClientWhatsApp({ reference, client, gestionnaire, peutPrevenir, propositionsDisponibles, policeDisponible }: Props) {
  const [choix, setChoix] = useState<MotifWhatsApp | "">("");
  const motifs: { code: MotifWhatsApp; libelle: string }[] = [
    ...(policeDisponible ? [{ code: "police" as const, libelle: "Police disponible" }] : []),
    ...(propositionsDisponibles ? [{ code: "propositions" as const, libelle: "Propositions disponibles" }] : []),
    { code: "suivi", libelle: "Suivi du dossier" },
  ];
  const motif = motifs.find((item) => item.code === choix)?.code ?? motifs[0].code;
  const message = messageWhatsAppClient({
    nomClient: client.nom_complet,
    nomGestionnaire: gestionnaire,
    reference,
    motif,
    urlPortail: import.meta.env.VITE_PORTAIL_CLIENT_URL?.trim() || "https://followupassurance.com/portail-client",
  });
  const lien = lienWhatsAppClient(client.numero_telephone, message);
  const identifiant = `motif-whatsapp-${reference}`;

  return <Card className="request-page-panel min-w-0">
    <CardContent className="space-y-4 p-0">
      <div><p className="eyebrow">Contact client</p><h2 className="text-lg font-semibold">Prévenir sur WhatsApp</h2><p className="mt-1 text-sm text-muted-foreground">Un message préparé pour {client.nom_complet}.</p></div>
      <div className="grid min-w-0 gap-2">
        <Label htmlFor={identifiant}>Objet du message</Label>
        <select id={identifiant} value={motif} onChange={(event) => setChoix(event.target.value as MotifWhatsApp)} className="h-10 w-full min-w-0 rounded-lg border bg-background px-3 text-sm" disabled={!peutPrevenir}>
          {motifs.map((item) => <option key={item.code} value={item.code}>{item.libelle}</option>)}
        </select>
      </div>
      <p className="whitespace-pre-wrap break-words rounded-xl border bg-slate-50 p-3 text-sm leading-6 [overflow-wrap:anywhere]" aria-label="Aperçu du message WhatsApp">{message}</p>
      {peutPrevenir && lien ? <Button asChild className="h-auto min-h-10 w-full whitespace-normal bg-emerald-700 text-white hover:bg-emerald-800">
        <a href={lien} target="_blank" rel="noopener noreferrer"><WhatsAppIcon/>Prévenir le client sur WhatsApp</a>
      </Button> : <Button disabled className="h-auto min-h-10 w-full whitespace-normal"><WhatsAppIcon/>Prévenir le client sur WhatsApp</Button>}
      {!peutPrevenir ? <p className="text-sm text-muted-foreground">Prenez ce dossier en charge pour contacter le client.</p> : !lien ? <p role="status" className="text-sm text-amber-900">Le numéro de téléphone du compte client est absent ou invalide. Faites-le compléter dans son profil.</p> : <p className="text-xs text-muted-foreground">Destinataire : {client.numero_telephone}. WhatsApp s’ouvrira ; vérifiez le message et appuyez sur « Envoyer ».</p>}
    </CardContent>
  </Card>;
}
