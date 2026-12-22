import { describe, expect, it } from "vitest";

import { afficherFranchise, afficherPrime, afficherTaux, cleCategorie, libelleCategorie } from "./tarif-garanties-annexes-format";

const simple = (texte: string) => texte.replace(/\s/g, " ");

describe("tarif des garanties annexes", () => {
  it("sépare les sous-catégories et les règles communes", () => {
    expect(cleCategorie({ categorie: 4, sous_categorie: "A" })).toBe("4A");
    expect(cleCategorie({ categorie: 1, sous_categorie: "" })).toBe("1");
    expect(libelleCategorie(cleCategorie({ categorie: null, sous_categorie: "" }))).toContain("Toutes catégories");
  });

  it("distingue une franchise nulle d'une franchise non imprimée", () => {
    const franchise = (taux: string | null, min: number | null, max: number | null) =>
      simple(afficherFranchise({ franchise_taux_pourcent: taux, franchise_min_xaf: min, franchise_max_xaf: max }));
    expect(franchise("0.0000", null, null)).toBe("Aucune");
    expect(franchise(null, null, null)).toBe("—");
    expect(franchise("20.0000", 100000, 500000)).toBe("20 %, minimum 100 000 FCFA, maximum 500 000 FCFA");
  });

  it("garde les petits taux et distingue prime fixe et prime minimum", () => {
    expect(simple(afficherTaux("0.0160"))).toBe("0,016 %");
    expect(simple(afficherPrime({ montant_min_xaf: 6600, montant_max_xaf: 6600 }))).toBe("6 600 FCFA");
    expect(simple(afficherPrime({ montant_min_xaf: 3000, montant_max_xaf: null }))).toBe("Minimum 3 000 FCFA");
  });
});
