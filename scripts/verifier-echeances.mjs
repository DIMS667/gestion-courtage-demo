import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import ts from "typescript";

const source = await readFile(new URL("../src/services/durees-assurance.ts", import.meta.url), "utf8");
const js = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
const { dateEcheanceAssurance, lendemain } = await import(`data:text/javascript,${encodeURIComponent(js)}`);
const echeances = ["2027-01-30", "2027-03-01", "2027-03-31", "2027-04-30", "2027-05-30", "2027-06-29", "2027-07-29", "2027-08-28", "2027-09-27", "2027-10-27", "2027-11-26", "2027-12-31"];

for (const fuseau of ["Africa/Douala", "America/New_York", "Pacific/Kiritimati"]) {
  process.env.TZ = fuseau;
  echeances.forEach((fin, index) => assert.equal(dateEcheanceAssurance("2027-01-01", index + 1), fin));
  assert.equal(dateEcheanceAssurance("2027-01-31", 1), "2027-03-01");
  assert.equal(dateEcheanceAssurance("2028-01-31", 1), "2028-02-29");
  assert.equal(dateEcheanceAssurance("2028-01-01", 12), "2028-12-30");
  assert.equal(dateEcheanceAssurance("2028-02-29", 12), "2029-02-27");
  assert.equal(dateEcheanceAssurance("2026-12-31", 2), "2027-02-28");
  assert.equal(lendemain("2027-12-31"), "2028-01-01");
  assert.equal(lendemain("2028-02-28"), "2028-02-29");
}
for (const date of ["", "2027-02-29", "2027-04-31", "2027-1-1", "invalide"]) {
  assert.equal(dateEcheanceAssurance(date, 12), "");
  assert.equal(lendemain(date), "");
}
for (const duree of [null, 0, -1, 1.5, 121, NaN, Infinity]) {
  assert.equal(dateEcheanceAssurance("2027-01-01", duree), "");
}
assert.equal(dateEcheanceAssurance("2027-01-01", 24), "2028-12-30");
console.log("Échéances vérifiées : 12 durées, fins de mois, années bissextiles, renouvellement, saisies incomplètes et fuseaux horaires.");
