import { describe, expect, it } from "vitest";
import { choixReprise, type CalculReprise } from "./avenant-suspension";

const calcul: CalculReprise = {
  jours: 59, avantage_ouvert: true, raison_sans_avantage: null, jours_report: 44, nouvelle_echeance: "2027-08-13",
  remboursement_xaf: 11409, avantages_possibles: ["report", "remboursement"], echeance: "2027-06-30",
};

describe("choix à la remise en vigueur", () => {
  it("propose le report et le remboursement des 3/4", () => {
    const [report, remboursement] = choixReprise(calcul);
    expect(report.titre).toContain("13/08/2027");
    expect(report.detail).toContain("44 jours");
    expect(remboursement.titre.replace(/\s/g, " ")).toBe("Rembourser 11 409 FCFA");
    expect(remboursement.detail).toContain("30/06/2027");
  });
  it("explique pourquoi il n'y a pas de compensation", () => {
    const raison = "La suspension ne dépasse pas 4 semaines (10 jours).";
    expect(choixReprise({ ...calcul, avantages_possibles: ["aucun"], raison_sans_avantage: raison })[0].detail).toBe(raison);
  });
});
