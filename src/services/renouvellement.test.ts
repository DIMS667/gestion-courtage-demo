import { describe, expect, it } from "vitest";
import { anneePolice, debutRenouvellement, motifRenouvellementImpossible } from "./renouvellement";

const police = (echeance: string, numero = "CTR-2026-00012") => ({ numero_police: numero, reference: numero, date_effet: "2026-01-01", date_expiration: echeance });

describe("règles de renouvellement", () => {
  it("fenêtre de 7 jours avant et après l'échéance", () => {
    expect(motifRenouvellementImpossible(police("2026-08-31"), "2026-08-23")).toMatch("24/08/2026");
    expect(motifRenouvellementImpossible(police("2026-08-31"), "2026-08-24")).toBeNull();
    expect(motifRenouvellementImpossible(police("2026-08-31"), "2026-09-07")).toBeNull();
    expect(motifRenouvellementImpossible(police("2026-08-31"), "2026-09-08")).toMatch("dépassé");
  });
  it("la nouvelle période doit rester dans l'année de la police", () => {
    expect(anneePolice(police("2026-12-31"))).toBe(2026);
    expect(motifRenouvellementImpossible(police("2026-12-31"), "2026-12-28")).toMatch("2027");
    expect(motifRenouvellementImpossible(police("2026-12-17"), "2026-12-17")).toBeNull();
  });
  it("début au lendemain de l'échéance, jamais dans le passé", () => {
    expect(debutRenouvellement("2026-08-31", "2026-08-25")).toBe("2026-09-01");
    expect(debutRenouvellement("2026-08-31", "2026-09-04")).toBe("2026-09-04");
  });
});
