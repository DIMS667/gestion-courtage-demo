import {describe, expect, it} from "vitest";
import type {OffreAssuranceBackoffice, SuiviFractionnement} from "../services/api-backoffice";
import {calculerReglement, erreurFormulaire, integralAutorise, periodeInitiale} from "./reglement";

const offre = {id: "o1", prime_xaf: 120000} as unknown as OffreAssuranceBackoffice;
const suivi = (modif: Partial<SuiviFractionnement> = {}) => ({
  offre_id: "o1", mois_regles: 0, total_encaisse_xaf: 0, termine: false,
  fractions: [
    {duree_mois: 3, mois_debut: 0, debut: "2026-12-18", fin: "2027-03-17", montant_tarif_xaf: 33000, montant_xaf: 33000, ajustement_plafond_xaf: 0},
    {duree_mois: 12, mois_debut: 0, debut: "2026-12-18", fin: "2027-12-17", montant_tarif_xaf: 120000, montant_xaf: 120000, ajustement_plafond_xaf: 0},
  ],
  ...modif,
}) as SuiviFractionnement;

describe("règlement en agence", () => {
  it("encaisse toute la prime quand rien n'a été versé", () => {
    expect(calculerReglement(offre, null, "integral")).toMatchObject({valide: true, montant: 120000});
    expect(periodeInitiale(suivi())).toBe("integral");
  });

  it("propose la fraction suivante quand un versement existe déjà", () => {
    const enCours = suivi({mois_regles: 3, total_encaisse_xaf: 33000});
    expect(integralAutorise(enCours)).toBe(false);
    expect(periodeInitiale(enCours)).toBe("3");
    expect(calculerReglement(offre, enCours, "integral").valide).toBe(false);
    expect(calculerReglement(offre, enCours, "3")).toMatchObject({valide: true, montant: 33000});
  });

  it("refuse une année déjà réglée", () => {
    expect(calculerReglement(offre, suivi({termine: true, mois_regles: 12}), "3").valide).toBe(false);
  });

  it("contrôle le moyen, la date et la référence", () => {
    const base = {mode: "especes" as const, reference: "REÇU-1", date: "2026-12-16"};
    expect(erreurFormulaire({...base, mode: ""}, "2026-12-16")).toMatch(/moyen de paiement/);
    expect(erreurFormulaire({...base, date: "2026-12-17"}, "2026-12-16")).toMatch(/date/);
    expect(erreurFormulaire({...base, reference: "  "}, "2026-12-16")).toMatch(/référence/);
    expect(erreurFormulaire(base, "2026-12-16")).toBeNull();
  });
});
