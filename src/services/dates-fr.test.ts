import {describe, expect, it} from "vitest";
import {erreurDate, isoVersTexte, masquerDate, texteVersIso} from "./dates-fr";

describe("dates jour/mois/année", () => {
  it("ajoute les barres pendant la frappe", () => {
    expect(masquerDate("07")).toBe("07");
    expect(masquerDate("0710")).toBe("07/10");
    expect(masquerDate("07102027")).toBe("07/10/2027");
    expect(masquerDate("07/10/2027")).toBe("07/10/2027");
    expect(masquerDate("07-10-20279")).toBe("07/10/2027");
  });
  it("convertit dans les deux sens", () => {
    expect(isoVersTexte("2027-04-14")).toBe("14/04/2027");
    expect(texteVersIso("14/04/2027")).toBe("2027-04-14");
    expect(isoVersTexte("")).toBe("");
  });
  it("refuse une date inexistante ou incomplète", () => {
    expect(texteVersIso("31/02/2027")).toBe("");
    expect(texteVersIso("14/04/27")).toBe("");
    expect(erreurDate("14/04")).toContain("JJ/MM/AAAA");
  });
  it("contrôle les bornes", () => {
    expect(erreurDate("01/01/2020", {min: "2026-12-17"})).toBe("la date doit être le 17/12/2026 ou après");
    expect(erreurDate("01/01/2030", {max: "2026-12-17"})).toBe("la date doit être le 17/12/2026 ou avant");
    expect(erreurDate("17/12/2026", {min: "2026-12-17", max: "2026-12-17"})).toBe("");
  });
});
