import {Table,TableHeader,TableRow,TableHead,TableBody,TableCell} from "@/components/ui/table";
import type {DetailCompagniePartenaire} from "./services/api-backoffice";

const money=new Intl.NumberFormat("fr-FR",{style:"currency",currency:"XAF",maximumFractionDigits:0});

export function TarifsMoto({tarifs}:{tarifs:DetailCompagniePartenaire["tarifs_automobile_lecture_directe"]}){
 return <><p className="border-b bg-blue-50 p-4 text-sm text-slate-700">La RC est reprise du document source. Les prix de l’Incendie et de l’Individuelle accidents du conducteur restent à confirmer avant de calculer une offre moto.</p>
  <Table><TableHeader><TableRow><TableHead>Source</TableHead><TableHead>Zone</TableHead><TableHead>Énergie</TableHead><TableHead>Puissance (source)</TableHead><TableHead>Durée</TableHead><TableHead>Responsabilité civile / Recours des tiers incendie</TableHead><TableHead>Incendie</TableHead><TableHead>Individuelle accidents — conducteur uniquement</TableHead></TableRow></TableHeader>
  <TableBody>{tarifs.map(t=><TableRow key={t.id}><TableCell>{t.source_feuille} · L{t.source_ligne}</TableCell><TableCell>{t.zone??"—"}</TableCell><TableCell>{t.energie??"—"}</TableCell><TableCell>{t.puissance_min??"—"} – {t.puissance_max??"—"}</TableCell><TableCell>{t.duree_mois} mois</TableCell><TableCell>{money.format(Number(t.prime_rc_rti_xaf))}</TableCell><TableCell>À confirmer</TableCell><TableCell>À confirmer</TableCell></TableRow>)}</TableBody></Table>
 </>;
}
