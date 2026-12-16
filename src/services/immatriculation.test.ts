import {describe, expect, it} from "vitest";
import {formaterImmatriculation} from "./immatriculation";

describe("formaterImmatriculation", () => {
  it("ajoute les espaces d'une voiture et d'une moto", () => {
    expect(formaterImmatriculation("LT123AB")).toBe("LT 123 AB");
    expect(formaterImmatriculation("lt123ab")).toBe("LT 123 AB");
    expect(formaterImmatriculation("CEMT551EA")).toBe("CEMT 551 EA");
  });
  it("garde une saisie déjà correcte et nettoie les séparateurs", () => {
    expect(formaterImmatriculation("LT 123 AB")).toBe("LT 123 AB");
    expect(formaterImmatriculation("LT-123-AB")).toBe("LT 123 AB");
    expect(formaterImmatriculation(" lt  123ab ")).toBe("LT 123 AB");
  });
  it("met en forme au fil de la saisie", () => {
    expect(formaterImmatriculation("LT")).toBe("LT");
    expect(formaterImmatriculation("LT1")).toBe("LT 1");
    expect(formaterImmatriculation("LT 12")).toBe("LT 12");
  });
});
