import {describe, expect, it} from "vitest";
import type {OffreAssuranceBackoffice} from "../services/api-backoffice";
import {garantiesComparees, offreComplete, trierOffres} from "./comparateur-offres-agence";

const offre = (id: string, prime: number, garanties: string[], complete = true) =>
  ({id, prime_xaf: prime, garanties, detail_calcul: complete ? {} : {calcul_complet: false}}) as unknown as OffreAssuranceBackoffice;

describe("comparatif des offres en agence", () => {
  it("classe les offres complètes de la moins chère à la plus chère, les incomplètes à la fin", () => {
    const triees = trierOffres([offre("a", 74500, []), offre("b", 30000, [], false), offre("c", 58000, []), offre("d", 0, [])]);
    expect(triees.slice(0, 2).map(o => o.id)).toEqual(["c", "a"]);
    expect(triees.slice(2).every(o => !offreComplete(o))).toBe(true);
  });

  it("réunit les garanties de toutes les offres sans doublon", () => {
    expect(garantiesComparees([offre("a", 1, ["RC", "DR"]), offre("b", 1, ["RC", "Vol"])])).toEqual(["RC", "DR", "Vol"]);
  });
});
