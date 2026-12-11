export type DetailValidationApi = {
  emplacement: (string | number)[];
  message: string;
  type: string;
};

export function lireDetailsValidationApi(valeur: unknown): DetailValidationApi[] {
  if (!Array.isArray(valeur)) return [];
  return valeur.flatMap((element): DetailValidationApi[] => {
    if (!element || typeof element !== "object") return [];
    const detail = element as Record<string, unknown>;
    const emplacement = detail.emplacement ?? detail.loc;
    const message = detail.message ?? detail.msg;
    if (!Array.isArray(emplacement) || typeof message !== "string") return [];
    return [{emplacement: emplacement.filter((e): e is string | number => typeof e === "string" || typeof e === "number"), message, type: typeof detail.type === "string" ? detail.type : ""}];
  });
}

const CHAMPS: Record<string, string> = {
  prenom: "Prénoms", prenoms: "Prénoms", nom: "Nom", date_naissance: "Date de naissance",
  telephone: "Téléphone", adresse_email: "Adresse e-mail", adresse: "Adresse", ville: "Ville",
  profession: "Profession", nui: "NIU", numero_contribuable: "NIU", numero_cni: "Numéro de CNI",
  cni_delivree_le: "Date de délivrance de la CNI", cni_valide_jusqu_au: "Validité de la CNI",
  cni_delivree_a: "Lieu de délivrance de la CNI", numero_permis: "Numéro du permis",
  categorie_permis: "Catégorie du permis", permis_delivre_le: "Date d’obtention du permis",
  permis_valide_jusqu_au: "Validité du permis", apporteur_nom: "Nom de l’apporteur",
  carrosserie: "Carrosserie", cylindree_cm3: "Cylindrée", charge_utile_kg: "Charge utile",
  poids_vide_kg: "Poids à vide", puissance_fiscale: "Puissance fiscale", nombre_places: "Nombre de places",
  usage: "Catégorie du véhicule", date_effet_souhaitee: "Date d’effet", duree_mois: "Durée",
};
const GROUPES: Record<string, string> = {client: "Souscripteur", assure: "Assuré", conducteur: "Chauffeur", vehicule: "Véhicule", couverture: "Couverture"};

function expliquerValidation(detail: DetailValidationApi, champ: string): string {
  if (detail.type === "missing") return "Ce champ est obligatoire.";
  if (champ === "adresse_email") return "Saisissez une adresse e-mail valide.";
  if (detail.type.startsWith("date_") || detail.type === "datetime_parsing") return "Saisissez une date valide.";
  if (["int_parsing", "int_type", "int_from_float"].includes(detail.type)) return "Saisissez un nombre entier.";
  if (["enum", "literal_error"].includes(detail.type)) return "Choisissez une valeur proposée dans la liste.";
  if (detail.type === "string_too_short") return "Renseignez une valeur suffisamment longue.";
  if (detail.type === "string_too_long") {
    const limite = detail.message.match(/at most (\d+) characters/);
    return limite ? `Saisissez au maximum ${limite[1]} caractères.` : "La valeur saisie est trop longue.";
  }
  if (["greater_than", "greater_than_equal", "less_than", "less_than_equal"].includes(detail.type)) {
    const limite = detail.message.match(/(?:to|than) (-?\d+(?:\.\d+)?)$/)?.[1];
    if (limite) {
      const relations: Record<string, string> = {greater_than: "supérieur à", greater_than_equal: "supérieur ou égal à", less_than: "inférieur à", less_than_equal: "inférieur ou égal à"};
      const relation = relations[detail.type];
      return `Saisissez un nombre ${relation} ${limite}.`;
    }
  }
  return detail.message.replace(/^Value error,\s*/i, "");
}

export function messageValidationAgence(details: DetailValidationApi[]): string {
  return [...new Set(details.map(detail => {
    const chemin = detail.emplacement.filter(e => e !== "body");
    const champ = String(chemin.at(-1) ?? "");
    const groupe = chemin.find(e => typeof e === "string" && GROUPES[e]);
    const libelle = [typeof groupe === "string" ? GROUPES[groupe] : "", CHAMPS[champ] ?? (GROUPES[champ] ? "" : champ.replaceAll("_", " "))].filter(Boolean).join(" — ") || "Formulaire";
    return `${libelle} : ${expliquerValidation(detail, champ)}`;
  }))].join("\n");
}
