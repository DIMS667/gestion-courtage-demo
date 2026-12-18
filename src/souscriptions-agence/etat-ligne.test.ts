import {describe, expect, it} from "vitest";
import {etatContrat, referencePolice} from "./etat-ligne";

const contrat = (date_effet: string, date_expiration: string, statut: "actif" | "expire" | "en_preparation" | "suspendu" | "resilie" = "actif") =>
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
  it("alerte 45 jours avant l'échéance (Code CIMA, art. 14)", () => {
    expect(etatContrat(contrat("2026-01-01", "2026-12-31"), "2026-11-16").libelle).toBe("Expire bientôt");
    expect(etatContrat(contrat("2026-01-01", "2026-12-31"), "2026-11-15").libelle).toBe("En cours");
  });
  it("affiche l'avenant de renouvellement avec le numéro de police", () => {
    expect(referencePolice({numero_police: "POL-1", reference: "CTR-2", informations_police: {numero_avenant: "R1"}})).toBe("POL-1 · R1");
    expect(referencePolice({numero_police: null, reference: "CTR-2", informations_police: {}})).toBe("CTR-2");
  });
  it("terminé le lendemain de l'échéance", () => {
    expect(etatContrat(contrat("2026-01-01", "2026-12-31"), "2027-01-01").libelle).toBe("Terminé");
    expect(etatContrat(contrat("2026-01-01", "2026-12-31", "expire"), "2026-06-01").libelle).toBe("Terminé");
  });
  it("suspendu ou résilié, même avant l'échéance", () => {
    expect(etatContrat(contrat("2026-01-01", "2026-12-31", "suspendu"), "2026-06-01").libelle).toBe("Suspendu");
    expect(etatContrat(contrat("2026-01-01", "2026-12-31", "resilie"), "2027-06-01").libelle).toBe("Résilié");
  });
  it("à venir avant la date d'effet", () => {
    expect(etatContrat(contrat("2027-01-01", "2027-12-31"), "2026-12-16")).toMatchObject({libelle: "À venir", detail: "Commence dans 16 jours"});
  });
  it("police à établir tant que le contrat est en préparation", () => {
    expect(etatContrat(contrat("2027-01-01", "2027-12-31", "en_preparation"), "2026-12-16").libelle).toBe("Police à établir");
  });
});
