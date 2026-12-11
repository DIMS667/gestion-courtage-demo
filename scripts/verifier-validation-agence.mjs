import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import ts from "typescript";

const source = await readFile(new URL("../src/services/erreurs-validation-api.ts", import.meta.url), "utf8");
const js = ts.transpileModule(source, {compilerOptions: {target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext}}).outputText;
const {lireDetailsValidationApi, messageValidationAgence} = await import(`data:text/javascript,${encodeURIComponent(js)}`);

const reponse = [
  {emplacement: ["body", "client", "adresse_email"], message: "value is not a valid email address", type: "value_error", input: "NE_PAS_AFFICHER"},
  {emplacement: ["body", "conducteur", "telephone"], message: "Value error, Le numero de telephone doit contenir entre 8 et 15 chiffres.", type: "value_error"},
  {emplacement: ["body", "client"], message: "Value error, La validité du permis doit suivre sa délivrance.", type: "value_error"},
];
const details = lireDetailsValidationApi(reponse);
const message = messageValidationAgence(details);
assert(message.includes("Souscripteur — Adresse e-mail : Saisissez une adresse e-mail valide."));
assert(message.includes("Chauffeur — Téléphone : Le numero de telephone doit contenir entre 8 et 15 chiffres."));
assert(message.includes("Souscripteur : La validité du permis doit suivre sa délivrance."));
assert(!message.includes("NE_PAS_AFFICHER"));
assert(!message.includes("Value error,"));
assert(!("input" in details[0]));
assert.equal(messageValidationAgence([...details, ...details]), message);
assert.deepEqual(lireDetailsValidationApi(null), []);
assert.deepEqual(lireDetailsValidationApi([null, 4, {}, {message: "incorrect"}]), []);
assert.equal(messageValidationAgence(lireDetailsValidationApi([{loc: ["body", "client", "nui"], msg: "Field required", type: "missing"}])), "Souscripteur — NIU : Ce champ est obligatoire.");
assert.equal(messageValidationAgence(lireDetailsValidationApi([{emplacement: ["body", "donnees", "vehicule", "puissance_fiscale"], message: "Input should be less than or equal to 99", type: "less_than_equal"}])), "Véhicule — Puissance fiscale : Saisissez un nombre inférieur ou égal à 99.");
console.log("Validation agence : détails conservés, champs identifiés, messages compréhensibles, données saisies non exposées.");
