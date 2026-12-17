import { describe, expect, it } from "vitest";
import { personneAgenceVide } from "../services/agence";
import { corpsModification } from "./modifier-souscripteur";

describe("modification de la fiche souscripteur", () => {
  it("n'envoie pas le permis et met les dates vides à null", () => {
    const corps = corpsModification({ ...personneAgenceVide(), nom: "Exemple", telephone: " 677000000 ", numero_permis: "P-1" });
    expect(corps.telephone).toBe("677000000");
    expect(corps.date_naissance).toBeNull();
    expect(corps.adresse_email).toBeNull();
    expect("numero_permis" in corps).toBe(false);
  });
});
