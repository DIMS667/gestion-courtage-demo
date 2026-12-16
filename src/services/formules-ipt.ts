// Formules de l'IPT (Individuelle personnes transportées) proposées au client.
// Une seule formule existe pour l'instant ; les capitaux sont ceux du tarif en vigueur côté serveur.

export type FormuleIpt = {code: string; libelle: string; capitaux: string};

export const FORMULES_IPT: FormuleIpt[] = [
  {
    code: "standard",
    libelle: "Formule standard",
    capitaux: "Décès : 1 000 000 FCFA · Invalidité : 1 000 000 FCFA · Frais de traitement : 100 000 FCFA",
  },
];

export const formuleIpt = (code: string) => FORMULES_IPT.find(f => f.code === code);
