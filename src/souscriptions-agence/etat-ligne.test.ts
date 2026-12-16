import {describe, expect, it} from "vitest";
import {etatContrat} from "./etat-ligne";

const contrat = (date_effet: string, date_expiration: string, statut: "actif" | "expire" | "en_preparation" = "actif") =>
  ({statut, date_effet, date_expiration});

describe("statut du contrat dans le tableau agence", () => {
  it("en cours entre la date d'effet et l'échéance", () => {
    expect(etatContrat(contrat("2026-01-01", "2026-12-31"), "2026-06-01").libelle).toBe("En cours");
  });
  it("signale l'échéance proche", () => {
    const etat = etatContrat(contrat("2026-01-01", "2026-12-31"), "2026-12-21");
    expect(etat).toMatchObject({libelle: "Expire bientôt", detail: "Encore 10 jours"});
    expect(etatContrat(contrat("2026-01-01", "2026-12-31"), "2026-12-31").detail).toBe("Dernier jour aujourd’hui");
  });
  it("terminé le lendemain de l'échéance", () => {
    expect(etatContrat(contrat("2026-01-01", "2026-12-31"), "2027-01-01").libelle).toBe("Terminé");
    expect(etatContrat(contrat("2026-01-01", "2026-12-31", "expire"), "2026-06-01").libelle).toBe("Terminé");
  });
  it("à venir avant la date d'effet", () => {
    expect(etatContrat(contrat("2027-01-01", "2027-12-31"), "2026-12-16")).toMatchObject({libelle: "À venir", detail: "Commence dans 16 jours"});
  });
  it("police à établir tant que le contrat est en préparation", () => {
    expect(etatContrat(contrat("2027-01-01", "2027-12-31", "en_preparation"), "2026-12-16").libelle).toBe("Police à établir");
  });
});
