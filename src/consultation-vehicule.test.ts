import { describe, expect, it } from "vitest";
import { champsVehicule } from "./consultation-vehicule";

describe("fiche du véhicule assuré", () => {
  it("affiche toutes les informations saisies, avec leurs unités", () => {
    const champs = Object.fromEntries(champsVehicule({
      type_vehicule: "voiture", marque: "Lexus", modele: "NX", immatriculation: "OP 456 MN", numero_chassis: "JTJBARBZ0F2000001",
      date_premiere_mise_circulation: "2019-03-15", annee: 2019, energie: "essence", puissance_fiscale: 11, carrosserie: "Tourisme",
      charge_utile_kg: 0, poids_vide_kg: 1800, poids_total_kg: 1800, valeur_estimee: 15000000, usage: "cat1", nombre_places: 5,
      zone_circulation_principale: "A", possede_licence_transport: null, possede_remorque: false, transporte_matieres_inflammables: false,
    }, { cat1: "CAT1 — Affaires" }));
    expect(champs["Première mise en circulation"]).toBe("15/03/2019");
    expect(champs["Puissance fiscale"]).toBe("11 CV");
    expect(champs["Valeur vénale"]?.replace(/\s/g, " ")).toBe("15 000 000 FCFA");
    expect(champs["Catégorie / usage"]).toBe("CAT1 — Affaires");
    expect(champs["Zone de circulation"]).toBe("Zone A");
    expect(champs["Charge utile"]).toBe("0 kg");
    expect(champs.Remorque).toBe("Non");
    expect(champs.Année).toBeUndefined();
    expect(champs["Licence de transport (LT)"]).toBeUndefined();
  });
  it("moto : cylindrée et catégorie moto", () => {
    const champs = Object.fromEntries(champsVehicule({ type_vehicule: "moto_deux_trois_roues", cylindree_cm3: 125, usage: "cat5" }));
    expect(champs.Type).toBe("Moto, scooter ou tricycle");
    expect(champs.Cylindrée).toBe("125 cm³");
    expect(champs["Catégorie / usage"]).toBe("CAT5A — Usage privé");
  });
});
