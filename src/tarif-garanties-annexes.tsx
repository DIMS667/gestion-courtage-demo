"use client";

import { useState } from "react";
import { TriangleAlert } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { DetailCompagniePartenaire } from "@/src/services/api-backoffice";
import {
  afficherFranchise,
  afficherMontant,
  afficherPrime,
  afficherTaux,
  cleCategorie,
  libelleAssiette,
  libelleCategorie,
} from "@/src/tarif-garanties-annexes-format";

function AConfirmer() {
  return <Badge variant="outline" className="border-amber-300 bg-amber-50 text-amber-900">À confirmer</Badge>;
}

export function TarifGarantiesAnnexes({ compagnie }: { compagnie: DetailCompagniePartenaire }) {
  const garanties = compagnie.garanties_tarifaires;
  const options = compagnie.options_ipt ?? [];
  const reductions = compagnie.reductions_franchise ?? [];
  const categories = Array.from(new Set(garanties.map(cleCategorie)));
  const [choix, setChoix] = useState(categories[0] ?? "");
  const lignes = garanties.filter((regle) => cleCategorie(regle) === choix);
  const nombreAConfirmer = [...garanties, ...options].filter((ligne) => ligne.a_confirmer).length;
  const avecFlotte = lignes.some((regle) => regle.taux_flotte_pourcent !== null);
  const notes = compagnie.baremes.filter((bareme) => bareme.statut === "incomplet");

  return (
    <div className="space-y-4">
      {notes.map((bareme) => (
        <div key={bareme.id} className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <div className="space-y-1">
            <p className="font-semibold">Aucune offre n’est possible avec cette compagnie pour le moment.</p>
            <p>{bareme.raison_suspension}{nombreAConfirmer > 0 && ` ${nombreAConfirmer} lignes du document sont à faire confirmer par la compagnie.`}</p>
            {bareme.notes && <p className="text-xs">{bareme.notes}</p>}
          </div>
        </div>
      ))}

      {garanties.length > 0 && (
        <Card className="overflow-hidden border-slate-200 shadow-sm"><CardContent className="p-0">
          <div className="flex flex-col gap-4 border-b p-5 md:flex-row md:items-end md:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-[#10294b]">Prix des garanties automobiles</h2>
              <p className="mt-1 text-sm text-slate-500">Chiffres du document de la compagnie. Rien n’a été corrigé.</p>
            </div>
            <label className="text-sm font-medium text-slate-700">Catégorie
              <select className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 md:min-w-80" value={choix} onChange={(event) => setChoix(event.target.value)}>
                {categories.map((categorie) => <option key={categorie} value={categorie}>{libelleCategorie(categorie)}</option>)}
              </select>
            </label>
          </div>
          <div className="overflow-x-auto"><Table>
            <TableHeader><TableRow>
              <TableHead>Garantie</TableHead><TableHead>{avecFlotte ? "Taux, un véhicule" : "Taux"}</TableHead>{avecFlotte && <TableHead>Taux flotte</TableHead>}
              <TableHead>Calculé sur</TableHead><TableHead>Prime</TableHead><TableHead>Franchise</TableHead><TableHead>Précision</TableHead><TableHead>Page</TableHead>
            </TableRow></TableHeader>
            <TableBody>{lignes.map((regle) => (
              <TableRow key={regle.garantie_code} className={regle.a_confirmer ? "bg-amber-50/60" : undefined}>
                <TableCell className="min-w-52 whitespace-normal font-medium">{regle.garantie_libelle}{regle.a_confirmer && <span className="mt-1 block"><AConfirmer /></span>}</TableCell>
                <TableCell className="whitespace-nowrap font-semibold">{afficherTaux(regle.taux_pourcent)}</TableCell>
                {avecFlotte && <TableCell className="whitespace-nowrap font-semibold">{afficherTaux(regle.taux_flotte_pourcent)}</TableCell>}
                <TableCell className="whitespace-normal">{libelleAssiette(regle.assiette)}</TableCell>
                <TableCell className="whitespace-nowrap">{afficherPrime(regle)}</TableCell>
                <TableCell className="min-w-40 whitespace-normal">{afficherFranchise(regle)}</TableCell>
                <TableCell className="min-w-64 whitespace-normal text-xs text-slate-600">{regle.note || "—"}</TableCell>
                <TableCell>{regle.page_source}</TableCell>
              </TableRow>
            ))}</TableBody>
          </Table></div>
        </CardContent></Card>
      )}

      {options.length > 0 && (
        <Card className="overflow-hidden border-slate-200 shadow-sm"><CardContent className="p-0">
          <div className="border-b p-5">
            <h2 className="text-lg font-semibold text-[#10294b]">Personnes transportées (IPT)</h2>
            <p className="mt-1 text-sm text-slate-500">Montants en FCFA, imprimés par la compagnie.</p>
          </div>
          <div className="max-h-[38rem] overflow-auto"><Table>
            <TableHeader><TableRow>
              <TableHead>Catégorie</TableHead><TableHead>Option</TableHead><TableHead>Capital décès</TableHead><TableHead>Capital IPT</TableHead><TableHead>Frais de traitement</TableHead>
              <TableHead>Prime nette</TableHead><TableHead>Accessoires</TableHead><TableHead>Taxes</TableHead><TableHead>Prime TTC</TableHead><TableHead>Précision</TableHead>
            </TableRow></TableHeader>
            <TableBody>{options.map((option) => (
              <TableRow key={`${option.groupe}-${option.code}`} className={option.a_confirmer ? "bg-amber-50/60" : undefined}>
                <TableCell>{option.groupe === "categorie_1" ? "1" : "2 et 3"}</TableCell>
                <TableCell className="font-medium">{option.code}</TableCell>
                <TableCell>{afficherMontant(option.capital_deces_xaf)}</TableCell>
                <TableCell>{afficherMontant(option.capital_ipt_xaf)}</TableCell>
                <TableCell>{afficherMontant(option.frais_traitement_xaf)}</TableCell>
                <TableCell>{afficherMontant(option.prime_nette_xaf)}</TableCell>
                <TableCell>{afficherMontant(option.accessoires_xaf)}</TableCell>
                <TableCell>{afficherMontant(option.taxes_xaf)}</TableCell>
                <TableCell className="font-semibold">{afficherMontant(option.prime_ttc_xaf)}</TableCell>
                <TableCell className="min-w-64 whitespace-normal text-xs text-slate-600">{option.a_confirmer && <AConfirmer />} {option.note || "—"}</TableCell>
              </TableRow>
            ))}</TableBody>
          </Table></div>
        </CardContent></Card>
      )}

      {reductions.length > 0 && (
        <Card className="overflow-hidden border-slate-200 shadow-sm"><CardContent className="p-0">
          <div className="border-b p-5">
            <h2 className="text-lg font-semibold text-[#10294b]">Flotte : réduction contre une franchise plus élevée</h2>
            <p className="mt-1 text-sm text-slate-500">Pour une entreprise d’au moins 10 véhicules assurés.</p>
          </div>
          <div className="overflow-x-auto"><Table>
            <TableHeader><TableRow><TableHead>Véhicules</TableHead><TableHead>Franchise</TableHead><TableHead>Minimum</TableHead><TableHead>Maximum</TableHead><TableHead>Réduction de prime</TableHead></TableRow></TableHeader>
            <TableBody>{reductions.map((reduction) => (
              <TableRow key={`${reduction.type_portefeuille}-${reduction.franchise_taux_pourcent}`}>
                <TableCell>{reduction.type_portefeuille.endsWith("categorie_1") ? "Catégorie 1" : "Autres catégories"}</TableCell>
                <TableCell>{afficherTaux(reduction.franchise_taux_pourcent)} du dommage</TableCell>
                <TableCell>{afficherMontant(reduction.franchise_min_xaf)}</TableCell>
                <TableCell>{afficherMontant(reduction.franchise_max_xaf)}</TableCell>
                <TableCell className="font-semibold">{afficherTaux(reduction.taux_max_pourcent)}</TableCell>
              </TableRow>
            ))}</TableBody>
          </Table></div>
        </CardContent></Card>
      )}
    </div>
  );
}
