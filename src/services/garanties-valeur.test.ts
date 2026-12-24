import {describe, expect, it} from "vitest";
import {basculerGarantie, categorieSansTarif, garantiesSansPrix, precisionsGarantieValeur, reductionDommagesPossible, reductionValide, resumeFranchise, valeursDemandees, valeursNecessaires} from "./garanties-valeur";

describe("garanties chiffrées sur la valeur du véhicule", () => {
  it("demande seulement les valeurs utiles au prix", () => {
    expect(valeursNecessaires(["responsabilite_civile", "ipt"], "cat1_tourisme")).toEqual({neuve: false, venale: false});
    expect(valeursNecessaires(["vol_total"], "cat1_tourisme")).toEqual({neuve: false, venale: true});
    expect(valeursNecessaires(["tierce_collision", "incendie"], "cat2_transport_produits")).toEqual({neuve: true, venale: true});
    expect(valeursNecessaires(["vol_total"], "cat4a_taxi_ville")).toEqual({neuve: false, venale: false});
    expect(valeursDemandees(["vol_total"])).toEqual({neuve: false, venale: true});
    expect(valeursDemandees(["responsabilite_civile", "defense_et_recours", "ipt"])).toEqual({neuve: false, venale: false});
  });
  it("ajoute le bris de glaces inclus avec les dommages tous accidents", () => {
    const avec = basculerGarantie(["responsabilite_civile", "bris_glaces_hors_tous_risques"], "dommages_tous_accidents", true);
    expect(avec).toEqual(["responsabilite_civile", "dommages_tous_accidents", "bris_glaces_tous_risques"]);
    expect(basculerGarantie(avec, "dommages_tous_accidents", false)).toEqual(["responsabilite_civile"]);
    expect(basculerGarantie(["incendie"], "vol_total", true)).toEqual(["incendie", "vol_total"]);
  });
  it("borne la réduction à 20 % sur les seules garanties dommages", () => {
    expect(reductionDommagesPossible(["avance_sur_recours"], "cat1_tourisme")).toBe(false);
    expect(reductionDommagesPossible(["incendie"], "cat1_tourisme")).toBe(true);
    expect([reductionValide(""), reductionValide("20"), reductionValide("12,5"), reductionValide("21"), reductionValide("-1")]).toEqual([true, true, true, false, false]);
  });
  it("résume la franchise et explique le prix", () => {
    expect(resumeFranchise(0, [{franchise: null}])).toBe("Aucune");
    expect(resumeFranchise(0, [{franchise: "20 000 FCFA HT"}])).toBe("Selon la garantie");
    expect(precisionsGarantieValeur({assiette: "valeur_venale", assiette_xaf: 6_000_000, taux_pourcent: "0.7", part_duree_pourcent: 60, reduction_xaf: 2_520, franchise: "10 % du dommage"}).map(l => l.replace(/[\u202f\u00a0]/g, " ")))
      .toEqual(["0,7 % de la valeur vénale (6 000 000 FCFA) × 60 % (durée)", "Réduction : − 2 520 FCFA", "Franchise : 10 % du dommage"]);
    expect(precisionsGarantieValeur({libelle: "Responsabilité civile", franchise: null})).toEqual([]);
  });
});

describe("garanties sans prix (contrôlé avec les tarifs de production le 24/12/2026)", () => {
  const base = ["responsabilite_civile", "defense_et_recours"];
  it("signale seulement ce qui empêche une offre", () => {
    expect(garantiesSansPrix([...base, "ipt", "vol_total", "avance_sur_recours"], "cat1_tourisme")).toEqual([]);
    expect(garantiesSansPrix([...base, "vol_total", "assistance_reparation"], "cat2_transport_produits")).toEqual(["assistance_reparation"]);
    expect(garantiesSansPrix([...base, "vol_total", "avance_sur_recours"], "cat3_transport_marchandises_tiers")).toEqual(["avance_sur_recours"]);
    expect(garantiesSansPrix([...base, "ipt", "vol_total"], "cat4a_taxi_ville")).toEqual(["ipt", "vol_total"]);
    expect(garantiesSansPrix(base, "cat4a_taxi_ville")).toEqual([]);
  });
  it("reconnaît les catégories sans tarif", () => {
    expect(["cat1_tourisme", "cat4a_taxi_ville", "cat7_enseignement_conduite", "cat8_location", "cat10a_vehicules_speciaux"].filter(categorieSansTarif))
      .toEqual(["cat7_enseignement_conduite", "cat8_location", "cat10a_vehicules_speciaux"]);
  });
});
