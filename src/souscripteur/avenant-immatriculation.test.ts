import { describe, expect, it } from "vitest";
import { dateEffetMinimale } from "./avenant-immatriculation";

describe("date du changement d'immatriculation", () => {
  it("au plus tôt 15 jours avant aujourd'hui, ou le début de la période", () => {
    expect(dateEffetMinimale("2026-07-01", "2026-12-17")).toBe("2026-12-02");
    expect(dateEffetMinimale("2026-12-10", "2026-12-17")).toBe("2026-12-10");
  });
});
