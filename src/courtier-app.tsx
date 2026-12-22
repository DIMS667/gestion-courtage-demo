import { dateEcheanceAssurance } from "./services/durees-assurance";
import { ChampDate } from "./components/champ-date";
import {garantiesMoto} from "./services/garanties-moto";
import {calculerPoidsTotal} from "./services/vehicule-poids";
import {dateCouranteCameroun,dateEffetAutorisee} from "./services/dates";
import {ComparateurOffresAgence} from "./offres-agence/comparateur-offres-agence";
import { SouscriptionsAgenceView } from "./souscriptions-agence-view";
import { ChoixOffreAgence } from "./choix-offre-agence";
import { AjouterDocumentDossier } from "./ajouter-document-dossier";
"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Bell,
  BriefcaseBusiness,
  ChartNoAxesCombined,
  Check,
  ChevronRight,
  ClipboardCheck,
  Download,
  FileText,
  Files,
  Gauge,
  Inbox,
  LoaderCircle,
  LogOut,
  LockKeyhole,
  MessageCircle,
  Plus,
  RefreshCcw,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Eye,
  Trash2,
  TriangleAlert,
  Upload,
  UserCog,
  Users,
  WalletCards,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip as ChartTooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger, useSidebar } from "@/components/ui/sidebar";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Toaster } from "@/components/ui/sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import "./preparation-police.css";
import { Claim, DemoData, Opportunity, Policy, Proposal, companies, products, users } from "@/src/demo-data";
import { UnassignedRequests } from "./unassigned-requests";
import { concerneLicenceTransport, montantDta, explicationDta } from "./services/automobile-dta";
import { MetierSelect } from "./components/metier-select";
import { ChoixOuiNon } from "./components/choix-oui-non";
import { PrevenirClientWhatsApp } from "./components/prevenir-client-whatsapp";
import { metierDuProfil, trouverMetier } from "./services/metiers";
import { BRIS_GLACES_TOUS_RISQUES, REDUCTION_DOMMAGES_MAXIMALE, VALEUR_VEHICULE_MAXIMALE, basculerGarantie, brisGlacesVerrouille, reductionDommagesPossible, precisionsGarantieValeur, reductionValide, resumeFranchise, valeursNecessaires } from "./services/garanties-valeur";
import { formulaireOffreAssisteeVide, preremplirOffreAssistee, typeVehiculeOffre, type FormulaireOffreAssistee } from "./services/prefill-assisted-offer";
import { PartenairesView } from "@/src/partenaires-view";
import { apiBackoffice, CatalogueOffreAssistee, CLE_SYNCHRONISATION_SESSION_BACKOFFICE, ClientBackoffice, CompagniePartenaireResume, ContratAssuranceBackoffice, DetailDemandeClient, DetailSinistre, enregistrerSession, EVENEMENT_SESSION_BACKOFFICE_MODIFIEE, IntervenantDemande, LigneGarantiePolice, LigneTarificationOffre, MessageConversationBackoffice, MotifCorrectionDocument, OffreAssuranceBackoffice, OffreAssisteeCreation, oublierSession, PaiementBackoffice, RapportActiviteBackoffice, ReponseAuthentification, ResumeDemandeClient, ResumeSinistre, RoleBackoffice, sessionBackofficeDoitEtreSynchronisee, StatutBackoffice, StatutDemande, StatutSinistre, SuiviFractionnement, TableauDeBordBackoffice, UtilisateurBackoffice } from "@/src/services/api-backoffice";
import { initialiserAlerteSonore, jouerAlerteSonore } from "@/src/services/notification-sound";

const money = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "XAF", maximumFractionDigits: 0 });
const shortMoney = (value: number) => value >= 1_000_000 ? `${(value / 1_000_000).toFixed(1).replace(".0", "")} M FCFA` : money.format(value).replace("XAF", "FCFA");
const displayDate = (value: string | null | undefined) => {
  if (!value) return "—";
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T12:00:00` : value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
};

type NotificationBackoffice = {
  id: string;
  type: "demande" | "sinistre";
  titre: string;
  message: string;
  date: string;
  reference: string;
  lue: boolean;
};

const CLE_NOTIFICATIONS_LUES = "gestion-courtage-notifications-lues-v1";
const cleNotificationsLues = (utilisateurId: string) => `${CLE_NOTIFICATIONS_LUES}:${utilisateurId}`;
const lireNotificationsLues = (utilisateurId: string) => {
  if (typeof window === "undefined") return new Set<string>();
  try {
    const valeur = JSON.parse(localStorage.getItem(cleNotificationsLues(utilisateurId)) ?? "[]");
    return new Set<string>(Array.isArray(valeur) ? valeur.filter((id): id is string => typeof id === "string") : []);
  } catch {
    return new Set<string>();
  }
};
const sauvegarderNotificationsLues = (utilisateurId: string, ids: Iterable<string>) => {
  localStorage.setItem(cleNotificationsLues(utilisateurId), JSON.stringify([...new Set(ids)]));
};
const notificationDemande = (demande: ResumeDemandeClient, lues: Set<string>): NotificationBackoffice => ({
  id: `demande:${demande.reference}`,
  type: "demande",
  titre: "Nouvelle demande client",
  message: `${demande.client.nom_complet} a transmis une demande ${demande.libelle_produit.toLowerCase()}.`,
  date: demande.cree_le,
  reference: demande.reference,
  lue: lues.has(`demande:${demande.reference}`),
});
const notificationSinistre = (sinistre: ResumeSinistre, lues: Set<string>): NotificationBackoffice => ({
  id: `sinistre:${sinistre.reference}`,
  type: "sinistre",
  titre: "Nouveau sinistre déclaré",
  message: `${sinistre.client.nom_complet} a déclaré un sinistre ${sinistre.libelle_produit.toLowerCase()}.`,
  date: sinistre.cree_le,
  reference: sinistre.reference,
  lue: lues.has(`sinistre:${sinistre.reference}`),
});
const fusionnerNotifications = (courantes: NotificationBackoffice[], ajouts: NotificationBackoffice[]) => {
  const uniques = new Map(courantes.map((notification) => [notification.id, notification]));
  ajouts.forEach((notification) => uniques.set(notification.id, notification));
  return [...uniques.values()].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
};
const libelleProduitDemande = (demande: ResumeDemandeClient) => demande.produit === "automobile"
  ? `Automobile · ${demande.sous_type === "moto_deux_trois_roues" ? "Moto" : "Voiture"}`
  : demande.libelle_produit;
const dateNotification = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "À l’instant";
  return new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }).format(date);
};

const lireReferenceDemandeUrl = () => {
  if (typeof window === "undefined") return null;
  return new URLSearchParams(window.location.search).get("demande");
};
const estVueDemandesUrl = () => typeof window !== "undefined" && (Boolean(lireReferenceDemandeUrl()) || new URLSearchParams(window.location.search).get("vue") === "demandes");
const lireReferenceSouscriptionUrl = () => typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("souscription");
const lireReferenceDossierUrl = () => lireReferenceSouscriptionUrl() || lireReferenceDemandeUrl();
const estVueAgenceUrl = () => typeof window !== "undefined" && (Boolean(lireReferenceSouscriptionUrl()) || new URLSearchParams(window.location.search).get("vue") === "souscriptions-agence");
const lireReferenceSinistreUrl = () => typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("sinistre");
const estVueSinistresUrl = () => typeof window !== "undefined" && (Boolean(lireReferenceSinistreUrl()) || new URLSearchParams(window.location.search).get("vue") === "sinistres");

type ModuleId = "agency" | "dashboard" | "notifications" | "requests" | "clients" | "opportunities" | "activities" | "proposals" | "policies" | "transactions" | "products" | "companies" | "transmissions" | "invoices" | "payments" | "commissions" | "documents" | "renewals" | "claims" | "reports" | "users" | "roles" | "settings";

const navGroups: Array<{ label: string; items: Array<{ id: ModuleId; label: string; icon: typeof Gauge }> }> = [
  { label: "", items: [{ id: "dashboard", label: "Tableau de bord", icon: Gauge }] },
  { label: "Communication", items: [{ id: "notifications", label: "Notifications", icon: Bell }] },
  { label: "CRM", items: [{ id: "requests", label: "Demandes clients", icon: Inbox }, { id: "clients", label: "Clients", icon: Users }] },
  { label: "Production", items: [{ id: "agency", label: "Souscription en agence", icon: FileText }, { id: "policies", label: "Contrats", icon: ShieldCheck }] },
  { label: "Gestion", items: [{ id: "claims", label: "Sinistres", icon: TriangleAlert }] },
  { label: "Partenaires", items: [{ id: "companies", label: "Compagnies", icon: BriefcaseBusiness }] },
  { label: "Pilotage", items: [{ id: "reports", label: "Rapports", icon: ChartNoAxesCombined }] },
  { label: "Administration", items: [{ id: "users", label: "Utilisateurs", icon: UserCog }] },
];

const moduleLabels = Object.fromEntries(navGroups.flatMap((group) => group.items.map((item) => [item.id, item.label]))) as Record<ModuleId, string>;
const claimStatusList: Claim["status"][] = ["Déclaré", "Documents en attente", "Transmis", "Expertise", "En traitement", "Indemnisé", "Clôturé"];
const companyName = (id: string) => companies.find((company) => company.id === id)?.name ?? id;

function StatusBadge({ value }: { value: string }) {
  const key = value.toLowerCase();
  const tone = /actif|active|payée|validé|reçue|acceptée|gagné|traité|indemnisé/.test(key)
    ? "success"
    : /impayée|rejeté|refusée|perdu|résiliée|expirée/.test(key)
      ? "danger"
      : /attente|préparation|partielle|proche|expertise|étude|négociation/.test(key)
        ? "warning"
        : "info";
  return <span className={`status status--${tone}`}>{value}</span>;
}

function PageHeading({ eyebrow, title, subtitle, action }: { eyebrow: string; title: string; subtitle: string; action?: React.ReactNode }) {
  return <div className="module-heading"><div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p>{subtitle}</p></div>{action}</div>;
}

function TableCard({ children }: { children: React.ReactNode }) {
  return <Card className="table-card"><CardContent className="p-0">{children}</CardContent></Card>;
}

function NavItem({ item, current, onSelect, notification }: { item: { id: ModuleId; label: string; icon: typeof Gauge }; current: ModuleId; onSelect: (id: ModuleId) => void; notification?: number }) {
  const { isMobile, setOpenMobile } = useSidebar();
  return <SidebarMenuItem><SidebarMenuButton onClick={() => { onSelect(item.id); if (isMobile) setOpenMobile(false); }} isActive={current===item.id} tooltip={item.label} className="h-9 text-blue-100 hover:bg-white/10 hover:text-white data-[active=true]:bg-white data-[active=true]:text-[#15385f]"><item.icon/><span>{item.label}</span>{Boolean(notification)&&<span className="nav-notification">{notification!>99?"99+":notification}</span>}</SidebarMenuButton></SidebarMenuItem>;
}

function NotificationsBackofficePopover({ notifications, onOpen, onShowAll }: { notifications: NotificationBackoffice[]; onOpen: (notification: NotificationBackoffice) => void; onShowAll: () => void }) {
  const [ouvert, setOuvert] = useState(false);
  const conteneurRef = useRef<HTMLDivElement>(null);
  const nonLues = notifications.filter((notification) => !notification.lue);
  const recentes = nonLues.slice(0, 5);

  useEffect(() => {
    if (!ouvert) return;
    const fermerExterieur = (event: PointerEvent) => {
      if (!conteneurRef.current?.contains(event.target as Node)) setOuvert(false);
    };
    const fermerClavier = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOuvert(false);
    };
    document.addEventListener("pointerdown", fermerExterieur);
    document.addEventListener("keydown", fermerClavier);
    return () => {
      document.removeEventListener("pointerdown", fermerExterieur);
      document.removeEventListener("keydown", fermerClavier);
    };
  }, [ouvert]);

  return <div ref={conteneurRef} className="relative">
    <Button className="notification-button" size="icon" variant="ghost" aria-label="Notifications" aria-expanded={ouvert} aria-controls="notifications-backoffice-popover" onClick={() => setOuvert((valeur) => !valeur)}>
      <Bell/>{nonLues.length>0&&<span>{nonLues.length>99?"99+":nonLues.length}</span>}
    </Button>
    {ouvert&&<div id="notifications-backoffice-popover" role="dialog" aria-label="Nouvelles notifications" className="absolute right-0 top-[calc(100%+0.7rem)] z-50 w-[min(25rem,calc(100vw-1.5rem))] overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl">
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
        <div><p className="text-sm font-semibold">Nouvelles notifications</p><p className="text-xs text-slate-500">{nonLues.length ? `${nonLues.length} non lue${nonLues.length>1?"s":""}` : "Vous êtes à jour"}</p></div>
        <Bell className="size-5 text-[#d71920]"/>
      </div>
      <div className="max-h-[22rem] overflow-y-auto">
        {recentes.length ? recentes.map((notification) => <button key={notification.id} type="button" className="flex w-full items-start gap-3 border-b border-slate-100 px-4 py-3 text-left transition hover:bg-slate-50 focus-visible:bg-slate-50 focus-visible:outline-none" onClick={() => { setOuvert(false); onOpen(notification); }}>
          <span className={`mt-0.5 grid size-9 shrink-0 place-items-center rounded-full ${notification.type==="sinistre"?"bg-amber-50 text-amber-700":"bg-red-50 text-[#d71920]"}`}>{notification.type==="sinistre"?<TriangleAlert className="size-4"/>:<Inbox className="size-4"/>}</span>
          <span className="min-w-0 flex-1"><strong className="block text-sm font-semibold">{notification.titre}</strong><span className="mt-0.5 block text-xs leading-5 text-slate-600">{notification.message}</span><span className="mt-1 block text-[0.7rem] font-medium text-slate-400">{dateNotification(notification.date)} · {notification.reference}</span></span>
          <span className="mt-2 size-2 shrink-0 rounded-full bg-[#d71920]" aria-label="Non lue"/>
        </button>) : <div className="grid min-h-44 place-items-center px-6 py-8 text-center"><div><Bell className="mx-auto mb-3 size-7 text-slate-400"/><p className="text-sm font-medium">Aucune nouvelle notification</p><p className="mt-1 text-xs text-slate-500">Les nouvelles demandes et déclarations apparaîtront ici.</p></div></div>}
      </div>
      <button type="button" className="w-full border-t border-slate-100 px-4 py-3 text-sm font-semibold text-[#15385f] transition hover:bg-slate-50" onClick={() => { setOuvert(false); onShowAll(); }}>Afficher toutes les notifications</button>
    </div>}
  </div>;
}

function NotificationsBackofficeView({ notifications, onOpen, onMarkAllRead }: { notifications: NotificationBackoffice[]; onOpen: (notification: NotificationBackoffice) => void; onMarkAllRead: () => void }) {
  const nonLues = notifications.filter((notification) => !notification.lue).length;
  return <section>
    <PageHeading eyebrow="Communication" title="Notifications" subtitle="Retrouvez les nouvelles demandes et les déclarations de sinistre reçues en temps réel." action={nonLues?<Button variant="outline" onClick={onMarkAllRead}><Check/>Tout marquer comme lu</Button>:undefined}/>
    <Card className="mt-6 overflow-hidden"><CardContent className="p-0">
      {notifications.length ? notifications.map((notification) => <button key={notification.id} type="button" className={`flex w-full items-start gap-4 border-b border-slate-100 px-5 py-4 text-left transition last:border-b-0 hover:bg-slate-50 ${notification.lue?"bg-white":"bg-red-50/40"}`} onClick={() => onOpen(notification)}>
        <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${notification.type==="sinistre"?"bg-amber-50 text-amber-700":"bg-red-50 text-[#d71920]"}`}>{notification.type==="sinistre"?<TriangleAlert className="size-5"/>:<Inbox className="size-5"/>}</span>
        <span className="min-w-0 flex-1"><span className="flex flex-wrap items-center gap-2"><strong className="text-sm font-semibold text-slate-900">{notification.titre}</strong>{!notification.lue&&<Badge className="bg-[#d71920] text-white">Nouvelle</Badge>}</span><span className="mt-1 block text-sm text-slate-600">{notification.message}</span><span className="mt-2 block text-xs text-slate-400">{dateNotification(notification.date)} · {notification.reference}</span></span>
        <ChevronRight className="mt-3 size-5 shrink-0 text-slate-400"/>
      </button>) : <div className="grid min-h-72 place-items-center px-6 text-center"><div><Bell className="mx-auto mb-4 size-9 text-slate-400"/><h2 className="font-semibold text-slate-900">Aucune notification</h2><p className="mt-1 text-sm text-slate-500">Les prochaines activités clients apparaîtront ici.</p></div></div>}
    </CardContent></Card>
  </section>;
}

function Login({ onConnect }: { onConnect: (utilisateur: UtilisateurBackoffice) => void }) {
  const [adresseEmail, setAdresseEmail] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [nouveauMotDePasse, setNouveauMotDePasse] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [code, setCode] = useState("");
  const [etape, setEtape] = useState<"connexion" | "mot_de_passe" | "mfa" | "configuration_mfa">("connexion");
  const [defi, setDefi] = useState("");
  const [secretTotp, setSecretTotp] = useState("");
  const [erreur, setErreur] = useState("");
  const [chargement, setChargement] = useState(false);

  const traiter = (reponse: ReponseAuthentification) => {
    if (reponse.statut === "connecte") {
      enregistrerSession(reponse);
      onConnect(reponse.utilisateur);
      return;
    }
    setDefi(reponse.defi);
    if (reponse.statut === "mot_de_passe_a_changer") setEtape("mot_de_passe");
    if (reponse.statut === "mfa_requis") setEtape("mfa");
    if (reponse.statut === "configuration_mfa_requise") {
      setSecretTotp(reponse.secret_totp);
      setEtape("configuration_mfa");
    }
  };

  const executer = async (action: () => Promise<ReponseAuthentification>) => {
    setErreur("");
    setChargement(true);
    try {
      traiter(await action());
    } catch (cause) {
      setErreur(cause instanceof Error ? cause.message : "La connexion a échoué.");
    } finally {
      setChargement(false);
    }
  };

  const soumettreConnexion = (event: React.FormEvent) => {
    event.preventDefault();
    void executer(() => apiBackoffice.connecter(adresseEmail, motDePasse));
  };

  const soumettreMotDePasse = (event: React.FormEvent) => {
    event.preventDefault();
    if (nouveauMotDePasse !== confirmation) {
      setErreur("Les mots de passe ne correspondent pas.");
      return;
    }
    void executer(() => apiBackoffice.changerMotDePasse(defi, nouveauMotDePasse));
  };

  const soumettreMfa = (event: React.FormEvent) => {
    event.preventDefault();
    void executer(() => apiBackoffice.verifierMfa(defi, code, etape === "configuration_mfa"));
  };

  return <main className="login-shell">
    <section className="login-story">
      <div className="brand-mark brand-mark--light">GC</div>
      <div className="login-story__copy"><p className="eyebrow eyebrow--light">Espace interne de gestion</p><h1>Une vision claire de toute l’activité de courtage.</h1><p>Clients, production, finance et sinistres réunis dans un même espace de travail.</p></div>
    </section>
    <section className="login-panel"><div className="login-card">
      <div className="brand-mobile"><div className="brand-mark">GC</div><span>Gestion du courtage</span></div>
      <p className="eyebrow">Accès sécurisé</p><h2>{etape === "connexion" ? "Bienvenue" : etape === "mot_de_passe" ? "Nouveau mot de passe" : "Vérification en deux étapes"}</h2>
      {etape === "connexion" && <form onSubmit={soumettreConnexion}>
        <p className="login-card__intro">Connectez-vous avec votre compte interne Follow-Up.</p>
        <Label>Adresse e-mail</Label><Input className="mb-4 mt-2 h-11" value={adresseEmail} onChange={(event)=>setAdresseEmail(event.target.value)} autoComplete="username" required type="email" />
        <Label>Mot de passe</Label><Input className="mb-5 mt-2 h-11" value={motDePasse} onChange={(event)=>setMotDePasse(event.target.value)} autoComplete="current-password" required type="password" />
        {erreur && <p className="auth-error">{erreur}</p>}
        <Button className="h-11 w-full" disabled={chargement} type="submit">{chargement ? <LoaderCircle className="animate-spin"/> : <LockKeyhole/>}Se connecter</Button>
      </form>}
      {etape === "mot_de_passe" && <form onSubmit={soumettreMotDePasse}>
        <p className="login-card__intro">Votre mot de passe temporaire doit être remplacé avant le premier accès.</p>
        <Label>Nouveau mot de passe</Label><Input className="mb-4 mt-2 h-11" minLength={10} value={nouveauMotDePasse} onChange={(event)=>setNouveauMotDePasse(event.target.value)} autoComplete="new-password" required type="password" />
        <Label>Confirmer le mot de passe</Label><Input className="mb-5 mt-2 h-11" minLength={10} value={confirmation} onChange={(event)=>setConfirmation(event.target.value)} autoComplete="new-password" required type="password" />
        {erreur && <p className="auth-error">{erreur}</p>}
        <Button className="h-11 w-full" disabled={chargement} type="submit">Continuer</Button>
      </form>}
      {(etape === "mfa" || etape === "configuration_mfa") && <form onSubmit={soumettreMfa}>
        <p className="login-card__intro">{etape === "configuration_mfa" ? "Ajoutez d’abord cette clé dans Google Authenticator, Microsoft Authenticator ou toute application TOTP, puis saisissez le code généré." : "Saisissez le code à 6 chiffres de votre application d’authentification."}</p>
        {etape === "configuration_mfa" && <div className="totp-secret"><span>Clé de configuration</span><strong>{secretTotp}</strong></div>}
        <Label>Code de sécurité</Label><Input className="mb-5 mt-2 h-11" inputMode="numeric" maxLength={6} pattern="[0-9]{6}" value={code} onChange={(event)=>setCode(event.target.value.replace(/\D/g,""))} autoComplete="one-time-code" required />
        {erreur && <p className="auth-error">{erreur}</p>}
        <Button className="h-11 w-full" disabled={chargement} type="submit">Vérifier et continuer</Button>
      </form>}
      <p className="demo-note">Accès réservé aux collaborateurs autorisés.</p>
    </div></section>
  </main>;
}

const libellesRoles: Record<RoleBackoffice, string> = { gestionnaire: "Gestionnaire", admin: "Administrateur", super_admin: "Super-administrateur" };

function UsersView({ utilisateurCourantId }: { utilisateurCourantId: string }) {
  const [utilisateurs, setUtilisateurs] = useState<UtilisateurBackoffice[]>([]);
  const [chargement, setChargement] = useState(true);
  const [dialogueCreation, setDialogueCreation] = useState(false);
  const [selection, setSelection] = useState<UtilisateurBackoffice | null>(null);
  const [nom, setNom] = useState(""); const [email, setEmail] = useState(""); const [telephone, setTelephone] = useState("");
  const [role, setRole] = useState<RoleBackoffice>("gestionnaire"); const [statutCompte, setStatutCompte] = useState<StatutBackoffice>("actif"); const [motDePasse, setMotDePasse] = useState("");

  const charger = async () => {
    setChargement(true);
    try { setUtilisateurs(await apiBackoffice.listerUtilisateurs()); }
    catch (cause) { toast.error(cause instanceof Error ? cause.message : "Impossible de charger les utilisateurs."); }
    finally { setChargement(false); }
  };
  useEffect(()=>{let actif=true;apiBackoffice.listerUtilisateurs().then((liste)=>{if(actif)setUtilisateurs(liste);}).catch((cause)=>{if(actif)toast.error(cause instanceof Error ? cause.message : "Impossible de charger les utilisateurs.");}).finally(()=>{if(actif)setChargement(false);});return()=>{actif=false};},[]);

  const ouvrirCreation = () => { setNom("");setEmail("");setTelephone("");setRole("gestionnaire");setStatutCompte("actif");setMotDePasse("");setDialogueCreation(true); };
  const ouvrirModification = (utilisateur: UtilisateurBackoffice) => { setSelection(utilisateur);setNom(utilisateur.nom_complet);setTelephone(utilisateur.numero_telephone);setRole(utilisateur.role);setStatutCompte(utilisateur.statut);setMotDePasse(""); };
  const creer = async () => { try { await apiBackoffice.creerUtilisateur({nom_complet:nom,adresse_email:email,numero_telephone:telephone,role,mot_de_passe_temporaire:motDePasse});setDialogueCreation(false);toast.success("Compte créé avec un mot de passe temporaire.");await charger(); } catch(cause){toast.error(cause instanceof Error?cause.message:"Création impossible.");} };
  const modifier = async () => { if(!selection)return;try{await apiBackoffice.modifierUtilisateur(selection.id,{nom_complet:nom,numero_telephone:telephone,role,statut:statutCompte});setSelection(null);toast.success("Compte mis à jour.");await charger();}catch(cause){toast.error(cause instanceof Error?cause.message:"Modification impossible.");} };
  const reinitialiser = async () => { if(!selection||motDePasse.length<10)return;try{await apiBackoffice.reinitialiserMotDePasse(selection.id,motDePasse);setSelection(null);toast.success("Mot de passe temporaire enregistré. Les sessions actives ont été révoquées.");await charger();}catch(cause){toast.error(cause instanceof Error?cause.message:"Réinitialisation impossible.");} };

  const afficheMotDePasseTemporaire=dialogueCreation||selection?.id!==utilisateurCourantId;
  const formulaire = <div className="user-form"><Label>Nom complet</Label><Input value={nom} onChange={(e)=>setNom(e.target.value)}/>{dialogueCreation&&<><Label>Adresse e-mail</Label><Input type="email" value={email} onChange={(e)=>setEmail(e.target.value)}/></>}<Label>Numéro de téléphone</Label><Input value={telephone} onChange={(e)=>setTelephone(e.target.value)}/><Label>Rôle</Label><Select value={role} onValueChange={(valeur)=>setRole(valeur as RoleBackoffice)}><SelectTrigger className="w-full"><SelectValue/></SelectTrigger><SelectContent>{Object.entries(libellesRoles).map(([valeur,libelle])=><SelectItem key={valeur} value={valeur}>{libelle}</SelectItem>)}</SelectContent></Select>{!dialogueCreation&&<><Label>Statut</Label><Select value={statutCompte} onValueChange={(valeur)=>setStatutCompte(valeur as StatutBackoffice)}><SelectTrigger className="w-full"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="actif">Actif</SelectItem><SelectItem value="bloque">Bloqué</SelectItem></SelectContent></Select></>}{afficheMotDePasseTemporaire&&<><Label>{dialogueCreation?"Mot de passe temporaire":"Réinitialiser avec un mot de passe temporaire (facultatif)"}</Label><Input type="password" minLength={10} value={motDePasse} onChange={(e)=>setMotDePasse(e.target.value)} placeholder="10 caractères minimum"/></>}</div>;

  return <><PageHeading eyebrow="Administration" title="Utilisateurs du Backoffice" subtitle="Créez les accès internes et attribuez les rôles autorisés." action={<Button onClick={ouvrirCreation}><Plus/>Ajouter un utilisateur</Button>}/>{chargement?<div className="dashboard-skeleton" aria-label="Chargement des utilisateurs"><div className="skeleton skeleton--heading"/><div className="skeleton skeleton--panel"/></div>:<div className="user-grid">{utilisateurs.map((utilisateur)=><button type="button" className="user-card user-card--button" key={utilisateur.id} onClick={()=>ouvrirModification(utilisateur)}><div className="user-avatar">{utilisateur.nom_complet.split(" ").map((n)=>n[0]).join("").slice(0,2)}</div><div><strong>{utilisateur.nom_complet}</strong><span>{utilisateur.adresse_email}</span><Badge variant="secondary">{libellesRoles[utilisateur.role]}</Badge>{utilisateur.mfa_active&&<small>MFA actif</small>}</div><StatusBadge value={utilisateur.statut}/></button>)}</div>}
    <Dialog open={dialogueCreation} onOpenChange={setDialogueCreation}><DialogContent><DialogHeader><DialogTitle>Créer un accès Backoffice</DialogTitle><DialogDescription>L’utilisateur changera ce mot de passe lors de sa première connexion.</DialogDescription></DialogHeader>{formulaire}<DialogFooter><Button variant="outline" onClick={()=>setDialogueCreation(false)}>Annuler</Button><Button disabled={!nom||!email||motDePasse.length<10} onClick={()=>void creer()}>Créer le compte</Button></DialogFooter></DialogContent></Dialog>
    <Dialog open={Boolean(selection)} onOpenChange={(ouvert)=>!ouvert&&setSelection(null)}><DialogContent><DialogHeader><DialogTitle>Modifier l’utilisateur</DialogTitle><DialogDescription>{selection?.adresse_email}</DialogDescription></DialogHeader>{formulaire}<DialogFooter className="user-dialog-actions">{selection?.id!==utilisateurCourantId&&<Button variant="outline" disabled={motDePasse.length<10} onClick={()=>void reinitialiser()}>Attribuer le mot de passe temporaire</Button>}<Button onClick={()=>void modifier()}>Enregistrer</Button></DialogFooter></DialogContent></Dialog>
  </>;
}

const chaineStatutsDemandes: Array<{statut:StatutDemande;libelle:string;description:string}>=[
  {statut:"nouvelle",libelle:"À traiter",description:"La demande attend sa prise en charge."},
  {statut:"en_analyse",libelle:"Analyse du dossier",description:"Le responsable étudie les informations du client."},
  {statut:"documents_requis",libelle:"Informations à compléter",description:"Des informations ou documents du client sont attendus."},
  {statut:"propositions_disponibles",libelle:"Proposition disponible",description:"Une proposition a été transmise au client."},
  {statut:"offre_selectionnee",libelle:"Souscription en cours",description:"Le client a retenu une proposition."},
  {statut:"paiement_en_attente",libelle:"Échange avec le client",description:"Les prochaines étapes sont convenues directement avec le client."},
  {statut:"contrat_en_preparation",libelle:"Contrat en préparation",description:"La compagnie prépare les documents contractuels."},
  {statut:"police_disponible",libelle:"Police disponible",description:"La police d’assurance est à la disposition du client."},
  {statut:"finalisee",libelle:"Terminée",description:"Le parcours de souscription est achevé."},
];
const libellesStatutsDemandes=Object.fromEntries(chaineStatutsDemandes.map((etape)=>[etape.statut,etape.libelle])) as Record<StatutDemande,string>;
const chaineStatutsSinistres:Array<{statut:StatutSinistre;libelle:string;description:string}>=[
  {statut:"declare",libelle:"Déclaré",description:"La déclaration a été reçue."},
  {statut:"en_analyse",libelle:"En analyse",description:"Le responsable analyse les circonstances."},
  {statut:"documents_en_attente",libelle:"Documents en attente",description:"Des justificatifs complémentaires sont attendus."},
  {statut:"documents_verifies",libelle:"Documents vérifiés",description:"Les pièces du dossier ont été contrôlées."},
  {statut:"transmis_assureur",libelle:"Transmis à l’assureur",description:"Le dossier est entre les mains de la compagnie."},
  {statut:"expertise",libelle:"Expertise",description:"L’évaluation du sinistre est en cours."},
  {statut:"decision",libelle:"Décision",description:"La décision de l’assureur est attendue ou reçue."},
  {statut:"indemnisation_en_cours",libelle:"Indemnisation en cours",description:"Le règlement est en préparation."},
  {statut:"indemnise",libelle:"Indemnisé",description:"L’indemnisation a été effectuée."},
  {statut:"cloture",libelle:"Clôturé",description:"Le dossier est terminé."},
];
const libellesStatutsSinistres=Object.fromEntries(chaineStatutsSinistres.map((etape)=>[etape.statut,etape.libelle])) as Record<StatutSinistre,string>;
const libellesChamps:Record<string,string>={
  carrosserie:"Carrosserie",charge_utile_kg:"Charge utile (kg)",poids_vide_kg:"Poids à vide (kg)",poids_total_kg:"Poids total calculé (kg)",
  pour_autrui:"Assurance pour une autre personne",profil_confirme:"Profil vérifié",prenom:"Prénom",prenoms:"Prénoms",nom:"Nom",telephone:"Téléphone",adresse_email:"Adresse e-mail",adresse:"Adresse",ville:"Ville",est_souscripteur:"Même personne que le souscripteur",date_naissance:"Date de naissance",profession:"Profession",numero_permis:"Numéro de permis",categorie_permis:"Catégorie du permis",permis_delivre_le:"Permis délivré le",permis_valide_jusqu_au:"Permis valide jusqu’au",marque:"Marque",modele:"Modèle",annee:"Année",date_premiere_mise_circulation:"Date de première mise en circulation",immatriculation:"Immatriculation",nombre_places:"Nombre de places",numero_chassis:"Numéro de châssis",energie:"Énergie",puissance_fiscale:"Puissance fiscale",cylindree_cm3:"Cylindrée",usage:"Usage",valeur_estimee:"Valeur vénale",valeur_neuve:"Valeur neuve",reduction_dommages_pourcent:"Réduction sur les garanties dommages (%)",transporte_matieres_inflammables:"Transport de matières inflammables",possede_remorque:"Remorque",duree_mois:"Durée de couverture",date_effet_souhaitee:"Date d’effet souhaitée",date_effet_inconnue:"Date d’effet inconnue",garanties:"Garanties",type_besoin:"Nature du besoin",precision_autre_besoin:"Précision",message_delegation:"Message confié au courtier",possede_dta:"Le souscripteur a une vignette",possede_vignette:"Vignette en cours de validité",
  point_of_sale:"Point de vente",policy_effective_date:"Prise d’effet du contrat",policy_expiry_date:"Échéance du contrat",accident_time:"Heure de l’accident",insured:"Assuré",insured_driver:"Conducteur du véhicule assuré",adverse_party_involved:"Tiers impliqué",adversary:"Tiers",adversary_driver:"Conducteur du véhicule adverse",insured_vehicle:"Véhicule assuré",adverse_vehicle:"Véhicule adverse",circumstances:"Circonstances",impact_point_a:"Point de choc du véhicule A",impact_point_b:"Point de choc du véhicule B",damage_description_a:"Dommages du véhicule A",damage_description_b:"Dommages du véhicule B",narrative:"Récit de l’accident",injuries_in_vehicle:"Blessés dans le véhicule assuré",other_injuries:"Autres personnes blessées",witnesses:"Témoins",attested_at:"Déclaration certifiée le",
  last_name:"Nom",first_names:"Prénoms",phone:"Téléphone",email:"Adresse e-mail",age:"Âge",relationship:"Lien avec l’assuré",licence_number:"Numéro de permis",licence_category:"Catégorie du permis",licence_issued_on:"Permis délivré le",licence_issued_at:"Lieu de délivrance du permis",licence_valid_until:"Permis valide jusqu’au",capacity_certificate_number:"Numéro du certificat de capacité",capacity_certificate_issued_on:"Certificat délivré le",capacity_certificate_issued_at:"Lieu de délivrance du certificat",capacity_certificate_valid_until:"Certificat valide jusqu’au",type:"Type",brand:"Marque",registration:"Immatriculation",first_registration_date:"Première mise en circulation",technical_inspection_valid_until:"Visite technique valide jusqu’au",insurer:"Assureur",broker:"Courtier ou agence",policy_number:"Numéro de police",code:"Numéro",label:"Situation",vehicle_a:"Véhicule A",vehicle_b:"Véhicule B",name:"Nom et prénoms",injuries:"Blessures",hospital:"Établissement de soins",admission_date:"Date d’admission"
};
const libellesValeurs:Record<string,string>={nouveau_vehicule:"Nouveau véhicule",renouvellement:"Renouvellement",autre:"Autre besoin",essence:"Essence",diesel:"Diesel",electrique:"Électrique",recu:"Reçu",en_verification:"En vérification",valide:"Validé",correction_requise:"À remplacer",cat1_professionnel:"CAT1 · Usage professionnel",cat2_transport_produits:"CAT2 · Transport de produits",cat3_transport_marchandises_tiers:"CAT3 · Transport de marchandises appartenant à des tiers",cat4b_transport_urbain:"CAT4 B · Transport urbain payant de voyageurs",cat4c_transport_personnel_eleves:"CAT4 C · Transport du personnel et des élèves",cat7_enseignement_conduite:"CAT7 · Enseignement de la conduite",cat8_location:"CAT8 · Location avec ou sans chauffeur",cat9_engins_chantier:"CAT9 · Engins mobiles de chantier",cat10a_vehicules_speciaux:"CAT10 A · Véhicules spéciaux",cat10b_collectivites_publiques:"CAT10 B · Véhicules des collectivités publiques",cat10c_tracteurs_agricoles_forestiers:"CAT10 C · Tracteurs agricoles ou forestiers",cat5:"CAT5 · Véhicule motorisé à deux ou trois roues",cat5_bis:"CAT5 BIS · Transport payant de passagers",responsabilite_civile:"Responsabilité civile",defense_et_recours:"Défense et recours",ipt:"IPT",bris_glaces_tous_risques:"Bris de glaces en tous risques",bris_glaces_hors_tous_risques:"Bris de glaces hors tous risques",bris_glaces_blocs_feux:"Bris de glaces et blocs-feux",tierce_collision:"Tierce collision",dommages_tous_accidents:"Dommages tous accidents",incendie:"Incendie",incendie_risques_electriques:"Incendie et risques électriques",vol_braquage:"Vol et braquage",vol_total:"Vol total",vol_total_partiel:"Vol total ou partiel",assistance_reparation:"Assistance à réparation",avance_sur_recours:"Avance sur recours",individuelle_accidents_conducteur:"Individuelle accidents — conducteur uniquement"};
const normaliserChamp=(champ:string)=>champ.replace(/([a-z0-9])([A-Z])/g,"$1_$2").toLowerCase();
const libelleChamp=(champ:string)=>{const normalise=normaliserChamp(champ);return libellesChamps[normalise]??normalise.replaceAll("_"," ").replace(/^./,(lettre)=>lettre.toUpperCase());};
const objetDemande=(valeur:unknown):Record<string,unknown>=>typeof valeur==="object"&&valeur!==null&&!Array.isArray(valeur)?valeur as Record<string,unknown>:{};
const professionsConducteur:Record<string,string>={delegue_medical:"Délégué médical",delegue_inspecteur_commercial:"Délégué ou inspecteur commercial",publicite:"Publiciste, agence ou agent de publicité",agent_attache_delegue_commercial:"Agent, attaché ou délégué commercial",inspecteur_voyageur_commerce:"Inspecteur commercial ou voyageur de commerce",representant_inspecteur_ventes:"Représentant commercial ou inspecteur des ventes",photographe_reporter:"Photographe reporter",gardiennage_securite:"Société de gardiennage ou de sécurité",boulangerie:"Boulangerie",clerge:"Membre du clergé",autre:"Autre profession"};
function informationsConducteur(valeur:unknown):Record<string,unknown>{
  const donnees=objetDemande(valeur);
  const {categorie_professionnelle:categorie,...conducteur}=donnees;
  const profession=typeof conducteur.profession==="string"?conducteur.profession.trim():"";
  return {...conducteur,profession:profession||(typeof categorie==="string"?professionsConducteur[categorie]:undefined)};
}
const champsSinistreMasques=new Set(["client_number","police_report_by","gendarmerie","brigade"]);
const libellesElementsListe:Record<string,string>={witnesses:"Témoin",circumstances:"Circonstance",injuries_in_vehicle:"Personne blessée",other_injuries:"Personne blessée"};
const ordreIdentite=(champ:string)=>["nom","last_name","lastname"].includes(normaliserChamp(champ))?-2:["prenom","prenoms","first_name","first_names","firstname","firstnames"].includes(normaliserChamp(champ))?-1:0;
const champsAffichables=(valeur:Record<string,unknown>)=>Object.entries(valeur).filter(([champ,contenu])=>!champsSinistreMasques.has(normaliserChamp(champ))&&!(normaliserChamp(champ)==="annee"&&valeur.date_premiere_mise_circulation)&&contenu!==null&&contenu!==undefined&&contenu!=="").sort(([a],[b])=>ordreIdentite(a)-ordreIdentite(b));

function ValeurDemande({ valeur, champ }: { valeur: unknown; champ?:string }) {
  if(valeur===null||valeur===undefined||valeur==="")return <span className="request-empty">Non renseigné</span>;
  if(typeof valeur==="boolean")return <strong>{valeur?"Oui":"Non"}</strong>;
  if(Array.isArray(valeur)){
    if(valeur.length===0)return <span className="request-empty">Aucun</span>;
    if(valeur.every((element)=>typeof element!=="object"||element===null))return <div className="request-tags">{valeur.map((element,index)=><Badge variant="secondary" key={`${String(element)}-${index}`}>{libellesValeurs[String(element)]??String(element)}</Badge>)}</div>;
    const nomElement=libellesElementsListe[normaliserChamp(champ??"")]??"Élément";
    return <div className="request-object-list">{valeur.map((element,index)=><section className="request-object-card" key={index}><b>{nomElement} {index+1}</b><ValeurDemande valeur={element}/></section>)}</div>;
  }
  if(typeof valeur==="object")return <div className="request-fields">{champsAffichables(valeur as Record<string,unknown>).map(([sousChamp,contenu])=><div className="request-field" key={sousChamp}><span>{libelleChamp(sousChamp)}</span><ValeurDemande valeur={contenu} champ={sousChamp}/></div>)}</div>;
  if(typeof valeur==="number")return <strong>{new Intl.NumberFormat("fr-FR").format(valeur)}</strong>;
  if(typeof valeur==="string"&&/^\d{4}-\d{2}-\d{2}T/.test(valeur)){const date=new Date(valeur);if(!Number.isNaN(date.getTime()))return <strong>{date.toLocaleString("fr-FR",{dateStyle:"long",timeStyle:"short"})}</strong>;}
  if(typeof valeur==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(valeur)){const date=new Date(`${valeur}T12:00:00`);if(!Number.isNaN(date.getTime()))return <strong>{date.toLocaleDateString("fr-FR",{dateStyle:"long"})}</strong>;}
  return <strong>{libellesValeurs[String(valeur)]??String(valeur)}</strong>;
}

function GroupeInformations({ titre, donnees }: { titre:string; donnees:Record<string,unknown> }) {
  const champs=champsAffichables(donnees);
  if(champs.length===0)return null;
  return <article className="request-info-group"><h4>{titre}</h4><div className="request-info-grid">{champs.map(([champ,valeur])=><div className="request-info-item" key={champ}><span>{libelleChamp(champ)}</span><ValeurDemande valeur={valeur} champ={champ}/></div>)}</div></article>;
}

type DocumentDemandeClient = {
  id:string;
  titre:string;
  nom_fichier:string;
  type:string;
  dossier:string;
  statut:string;
  motif_correction?:string;
  commentaire_correction?:string;
  version?:number;
  date?:string;
};

const motifsCorrectionDocuments:{value:MotifCorrectionDocument;label:string}[]=[
  {value:"illisible",label:"Document illisible"},
  {value:"mauvais_document",label:"Mauvais document"},
  {value:"incomplet",label:"Document incomplet"},
  {value:"expire",label:"Document expiré"},
  {value:"informations_non_concordantes",label:"Informations non concordantes"},
  {value:"autre",label:"Autre motif"},
];

function normaliserDocumentDemande(valeur:unknown):DocumentDemandeClient|null {
  if(!valeur||typeof valeur!=="object"||Array.isArray(valeur))return null;
  const document=valeur as Record<string,unknown>;
  if(typeof document.id!=="string"||typeof document.titre!=="string")return null;
  return {
    id:document.id,
    titre:document.titre,
    nom_fichier:typeof document.nom_fichier==="string"?document.nom_fichier:"",
    type:typeof document.type==="string"?document.type:"Document",
    dossier:typeof document.dossier==="string"?document.dossier:"",
    statut:typeof document.statut==="string"?document.statut:"recu",
    motif_correction:typeof document.motif_correction==="string"?document.motif_correction:undefined,
    commentaire_correction:typeof document.commentaire_correction==="string"?document.commentaire_correction:undefined,
    version:typeof document.version==="number"?document.version:undefined,
    date:typeof document.date==="string"?document.date:undefined,
  };
}

function ListeDocumentsClient({ documents, demandeReference, peutDecider, onActualiser }: { documents:unknown[]; demandeReference:string; peutDecider:boolean; onActualiser:()=>Promise<void> }) {
  const liste=documents.map(normaliserDocumentDemande).filter((document):document is DocumentDemandeClient=>document!==null&&Boolean(document.nom_fichier));
  const [documentActif,setDocumentActif]=useState<DocumentDemandeClient|null>(null);
  const [documentACorriger,setDocumentACorriger]=useState<DocumentDemandeClient|null>(null);
  const [motifCorrection,setMotifCorrection]=useState<MotifCorrectionDocument|"">("");
  const [commentaireCorrection,setCommentaireCorrection]=useState("");
  const [decisionEnCours,setDecisionEnCours]=useState<string|null>(null);
  const [url,setUrl]=useState("");
  const [chargement,setChargement]=useState(false);

  const consulter=async(document:DocumentDemandeClient)=>{
    setDocumentActif(document);
    setUrl("");
    setChargement(true);
    try{
      const lien=await apiBackoffice.obtenirLienConsultationDocument(document.id);
      setUrl(lien.url);
    }catch(cause){
      toast.error(cause instanceof Error?cause.message:"Le document ne peut pas être consulté.");
      setDocumentActif(null);
    }finally{
      setChargement(false);
    }
  };

  const decider=async(document:DocumentDemandeClient,decision:"valider"|"demander_correction")=>{
    setDecisionEnCours(`${document.id}:${decision}`);
    try{
      await apiBackoffice.deciderDocument(document.id,{demande_reference:demandeReference,decision,...(decision==="demander_correction"&&motifCorrection?{motif:motifCorrection,commentaire:commentaireCorrection.trim()||undefined}:{})});
      await onActualiser();
      toast.success(decision==="valider"?"Le document a été validé.":"Le client a été invité à remplacer le document.");
      setDocumentACorriger(null);setMotifCorrection("");setCommentaireCorrection("");
    }catch(cause){toast.error(cause instanceof Error?cause.message:"La décision n’a pas pu être enregistrée.");}
    finally{setDecisionEnCours(null);}
  };

  if(liste.length===0)return <div className="request-documents-empty"><Files/><div><strong>Aucun document transmis</strong><span>Les documents déposés depuis le portail client apparaîtront ici dans son dossier.</span></div></div>;
  return <>
    <div className="request-document-table">{liste.map((document)=><div className="request-document-row" key={document.id}><span className="request-document-icon"><FileText/></span><div className="request-document-identity"><strong>{document.titre}</strong><span>{document.nom_fichier}{document.version&&document.version>1?` · version ${document.version}`:""}</span>{document.statut==="correction_requise"&&<small>{document.commentaire_correction||motifsCorrectionDocuments.find((motif)=>motif.value===document.motif_correction)?.label}</small>}</div><div className="request-document-meta"><Badge variant="secondary">{libellesValeurs[document.statut]??libelleChamp(document.statut)}</Badge>{document.date&&<small>{displayDate(document.date)}</small>}</div><div className="request-document-actions"><Button variant="outline" size="sm" onClick={()=>void consulter(document)}><Eye/>Voir</Button>{peutDecider&&document.statut!=="valide"&&<Button size="sm" disabled={Boolean(decisionEnCours)} onClick={()=>void decider(document,"valider")}><Check/>Valider</Button>}{peutDecider&&<Button variant="outline" size="sm" disabled={Boolean(decisionEnCours)} onClick={()=>{setDocumentACorriger(document);setMotifCorrection("");setCommentaireCorrection("");}}><RefreshCcw/>À remplacer</Button>}</div></div>)}</div>
    <Dialog open={Boolean(documentActif)} onOpenChange={(ouvert)=>{if(!ouvert){setDocumentActif(null);setUrl("");}}}>
      <DialogContent className="document-viewer-dialog"><DialogHeader><DialogTitle>{documentActif?.titre}</DialogTitle><DialogDescription>{documentActif?.nom_fichier} · lien sécurisé temporaire</DialogDescription></DialogHeader>{chargement?<div className="document-viewer-skeleton" aria-label="Chargement du document"><span/><span/><span/></div>:url?<iframe className="document-viewer-frame" src={url} title={documentActif?.titre}/>:null}{url&&<DialogFooter><Button variant="outline" onClick={()=>window.open(url,"_blank","noopener,noreferrer")}>Ouvrir dans un nouvel onglet</Button></DialogFooter>}</DialogContent>
    </Dialog>
    <Dialog open={Boolean(documentACorriger)} onOpenChange={(ouvert)=>{if(!ouvert){setDocumentACorriger(null);setMotifCorrection("");setCommentaireCorrection("");}}}>
      <DialogContent><DialogHeader><DialogTitle>Demander le remplacement du document</DialogTitle><DialogDescription>{documentACorriger?.titre} · le motif sera visible par le client.</DialogDescription></DialogHeader><div className="request-document-decision-form"><Label>Motif *</Label><Select value={motifCorrection} onValueChange={(valeur)=>setMotifCorrection(valeur as MotifCorrectionDocument)}><SelectTrigger className="w-full"><SelectValue placeholder="Choisir un motif"/></SelectTrigger><SelectContent>{motifsCorrectionDocuments.map((motif)=><SelectItem key={motif.value} value={motif.value}>{motif.label}</SelectItem>)}</SelectContent></Select><Label>Précision pour le client</Label><Textarea value={commentaireCorrection} onChange={(event)=>setCommentaireCorrection(event.target.value)} maxLength={1000} placeholder="Expliquez clairement ce qui doit être corrigé."/></div><DialogFooter><Button variant="outline" onClick={()=>setDocumentACorriger(null)}>Annuler</Button><Button disabled={!documentACorriger||!motifCorrection||(motifCorrection==="autre"&&commentaireCorrection.trim().length<3)||Boolean(decisionEnCours)} onClick={()=>documentACorriger&&void decider(documentACorriger,"demander_correction")}>{decisionEnCours&&<LoaderCircle className="animate-spin"/>}Demander le remplacement</Button></DialogFooter></DialogContent>
    </Dialog>
  </>;
}

function ParcoursDemande({ statut, enAgence=false }: { statut:StatutDemande; enAgence?:boolean }) {
  const indexActuel=chaineStatutsDemandes.findIndex((etape)=>etape.statut===statut);
  return <div className="request-progress">{chaineStatutsDemandes.map((etape,index)=><div key={etape.statut} className={`${index<indexActuel?"is-done ":""}${index===indexActuel?"is-current":""}`}><span>{index<indexActuel?<Check/>:index+1}</span><div><strong>{etape.libelle}</strong><small>{enAgence&&etape.statut==="nouvelle"?"Le dossier a été créé en agence et affecté à son gestionnaire.":etape.description}</small></div></div>)}</div>;
}

function ParcoursSinistre({ statut }: { statut:StatutSinistre }) {
  const indexActuel=chaineStatutsSinistres.findIndex((etape)=>etape.statut===statut);
  return <div className="request-progress">{chaineStatutsSinistres.map((etape,index)=><div key={etape.statut} className={`${index<indexActuel?"is-done ":""}${index===indexActuel?"is-current":""}`}><span>{index<indexActuel?<Check/>:index+1}</span><div><strong>{etape.libelle}</strong><small>{etape.description}</small></div></div>)}</div>;
}

function FicheDemandeClient({ demande, peutDeciderDocuments, onActualiser }: { demande:DetailDemandeClient; peutDeciderDocuments:boolean; onActualiser:()=>Promise<void> }) {
  const donnees=demande.donnees;
  const conducteur=informationsConducteur(donnees.conducteur);
  const vehicule=objetDemande(donnees.vehicule);
  const couverture={...objetDemande(donnees.couverture)};
  if((demande.sous_type==="moto_deux_trois_roues"||demande.produit==="moto")&&Array.isArray(couverture.garanties))couverture.garanties=couverture.garanties.map(code=>typeof code==="string"?(garantiesMoto[code]??libellesValeurs[code]??code):code);
  const documents=Array.isArray(donnees.documents)?donnees.documents:Array.isArray(donnees.pieces_jointes)?donnees.pieces_jointes:[];
  const besoin={type_besoin:donnees.type_besoin,precision_autre_besoin:donnees.precision_autre_besoin,message_delegation:donnees.message_delegation,possede_dta:donnees.possede_dta??donnees.possede_vignette};
  const champsDejaAffiches=new Set(["souscripteur","assure","conducteur","vehicule","couverture","documents","pieces_jointes","type_besoin","precision_autre_besoin","message_delegation","possede_vignette","possede_dta","beneficiaire","beneficiary","roles_personnes"]);
  const informationsComplementaires=Object.fromEntries(Object.entries(donnees).filter(([champ])=>!champsDejaAffiches.has(champ)));
  return <div className="request-dossier-content"><section className="request-client-card"><div className="request-client-avatar">{demande.client.nom_complet.split(" ").slice(0,2).map((partie)=>partie[0]).join("")}</div><div><p className="eyebrow">Client</p><h3>{demande.client.nom_complet}</h3><span>{demande.client.adresse_email} · {demande.client.numero_telephone}</span></div></section><section><p className="eyebrow">Informations du client</p><div className="request-info-stack"><GroupeInformations titre="Souscripteur" donnees={objetDemande(donnees.souscripteur)}/><GroupeInformations titre="Assuré" donnees={objetDemande(donnees.assure)}/><GroupeInformations titre="Conducteur habituel" donnees={conducteur}/><article className="request-info-group"><h4>Justificatifs de la personne assurée</h4><ListeDocumentsClient documents={documents} demandeReference={demande.reference} peutDecider={peutDeciderDocuments} onActualiser={onActualiser}/>{peutDeciderDocuments&&<AjouterDocumentDossier reference={demande.reference} produit={demande.produit} onActualiser={onActualiser}/>}</article></div></section><section><p className="eyebrow">{demande.origine==="agence"?"Informations de la souscription":"Informations de la demande"}</p><div className="request-info-stack"><GroupeInformations titre="Besoin exprimé" donnees={besoin}/><GroupeInformations titre="Véhicule" donnees={vehicule}/><GroupeInformations titre="Couverture et garanties" donnees={couverture}/><GroupeInformations titre="Informations complémentaires" donnees={informationsComplementaires}/></div></section></div>;
}

function DossiersView({ version, utilisateur, onOpen, origine }: { version: number; utilisateur: UtilisateurBackoffice; onOpen:(reference:string)=>void; origine:"portail"|"agence" }) {
  const enAgence=origine==="agence";
  const [demandes,setDemandes]=useState<ResumeDemandeClient[]>([]);
  const [chargement,setChargement]=useState(true);
  const [recherche,setRecherche]=useState("");
  const [filtre,setFiltre]=useState<"toutes"|StatutDemande>("toutes");

  useEffect(()=>{let actif=true;apiBackoffice.listerDemandes({origine,...(filtre==="toutes"?{}:{statut:filtre})}).then((liste)=>{if(actif)setDemandes(liste.filter(d=>enAgence?d.origine==="agence":d.origine!=="agence"));}).catch((cause)=>{if(actif)toast.error(cause instanceof Error?cause.message:"Impossible de charger les demandes.");}).finally(()=>{if(actif)setChargement(false);});return()=>{actif=false};},[version,filtre,origine,enAgence]);
  const lignes=demandes.filter((demande)=>`${demande.reference} ${demande.client.nom_complet} ${demande.client.adresse_email}`.toLowerCase().includes(recherche.toLowerCase()));

  return <><PageHeading eyebrow={enAgence?"Production":"CRM"} title={enAgence?"Souscription en agence":"Demandes clients"} subtitle={enAgence?"Créez et suivez les souscriptions des clients que vous servez directement en agence.":"Les demandes envoyées depuis le portail apparaissent ici automatiquement."}/>
    {!enAgence&&<div className="mb-8"><UnassignedRequests version={version} onOpen={onOpen}/></div>}
    <section aria-labelledby="all-requests-title">
    <div className="section-title-row mb-4"><h2 id="all-requests-title">{enAgence?"Souscriptions en agence":"Toutes les demandes"}</h2></div>
    <div className="toolbar"><div className="filter-search"><Search/><Input value={recherche} onChange={(event)=>setRecherche(event.target.value)} placeholder={enAgence?"Filtrer les souscriptions : référence, client…":"Référence, client ou e-mail…"}/></div><Select value={filtre} onValueChange={(valeur)=>{setChargement(true);setFiltre(valeur as "toutes"|StatutDemande);}}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent><SelectItem value="toutes">Tous les statuts</SelectItem>{chaineStatutsDemandes.map((etape)=><SelectItem key={etape.statut} value={etape.statut}>{etape.libelle}</SelectItem>)}</SelectContent></Select><span className="result-count">{lignes.length} {enAgence?"souscription(s)":"demande(s)"}</span></div>
    {chargement?<div className="dashboard-skeleton" aria-label="Chargement des demandes"><div className="skeleton skeleton--heading"/><div className="skeleton skeleton--panel"/></div>:<TableCard><Table><TableHeader><TableRow><TableHead>Référence</TableHead><TableHead>Client</TableHead><TableHead>Produit</TableHead><TableHead>Responsable</TableHead><TableHead>{enAgence?"Créée le":"Reçue le"}</TableHead><TableHead>Statut</TableHead></TableRow></TableHeader><TableBody>{lignes.map((demande)=><TableRow key={demande.id} className="clickable-row" role="button" tabIndex={0} aria-label={`Ouvrir ${enAgence?"la souscription":"la demande"} ${demande.reference}`} onClick={()=>onOpen(demande.reference)} onKeyDown={(event)=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();onOpen(demande.reference);}}}><TableCell className="ref-cell">{demande.reference}</TableCell><TableCell><strong>{demande.client.nom_complet}</strong><small>{demande.client.adresse_email} · {demande.client.numero_telephone}</small></TableCell><TableCell><Badge variant="secondary">{libelleProduitDemande(demande)}</Badge></TableCell><TableCell>{demande.responsable?<><strong>{demande.responsable.id===utilisateur.id?"Vous":demande.responsable.nom_complet}</strong><small>{demande.responsable.role==="gestionnaire"?"Gestionnaire":"Administration"}</small></>:<Badge variant="outline">File commune</Badge>}</TableCell><TableCell>{new Date(demande.cree_le).toLocaleString("fr-FR",{dateStyle:"medium",timeStyle:"short"})}</TableCell><TableCell><StatusBadge value={libellesStatutsDemandes[demande.statut]}/></TableCell></TableRow>)}</TableBody></Table>{lignes.length===0&&<div className="request-empty-state"><Inbox/><strong>{enAgence?"Aucune souscription pour ce filtre":"Aucune demande pour ce filtre"}</strong><span>{enAgence?"Les dossiers constitués en agence apparaîtront ici.":"Les nouvelles demandes du portail apparaîtront ici en temps réel."}</span></div>}</TableCard>}
    </section></>;
}

const listeOffre = (valeur: string) => valeur
  .split(/[\n,]/)
  .map((element) => element.trim())
  .filter(Boolean);

const libellesDetailCalcul: Record<string, string> = {
  base_duree_xaf: "Prime de base",
  majoration_garanties_xaf: "Garanties choisies",
  majoration_usage_xaf: "Usage du véhicule",
  majoration_puissance_xaf: "Puissance du véhicule",
  majoration_anciennete_xaf: "Ancienneté du véhicule",
  majoration_risque_xaf: "Ajustement du risque",
  prime_avant_plafond_xaf: "Prime calculée",
  prime_totale_xaf: "Prime totale",
  prime_nette_xaf: "Prime nette (garanties)",
  accessoires_xaf: "Accessoires",
  fichier_asac_xaf: "Fichier ASAC",
  base_taxe_xaf: "Base taxable",
  taxes_xaf: "Taxe (19,25 %)",
  carte_cemac_xaf: "Carte CEMAC",
  dta_xaf: "DTA",
  autres_frais_xaf: "Autres frais",
  prime_ttc_xaf: "Total TTC",
};

const libelleCode = (valeur: string | null | undefined) => {
  if (!valeur) return "Non renseignée";
  if (["royal_onyx_auto", "royal_onyx_auto_v1", "royal_auto_lecture_directe", "royal_direct_snapshot", "royal_legacy_snapshot"].includes(valeur)) return "Tarification automobile Royal Onyx";
  if (valeur === "gmc_auto_lecture_directe") return "Tarification automobile GMC";
  if (valeur === "bcare_v1") return "Tarification santé B-Care";
  return valeur.replaceAll("_", " ").replace(/\b\w/g, (lettre) => lettre.toUpperCase());
};

const lireTexteCalcul = (detail: Record<string, unknown>, cle: string) => {
  const valeur = detail[cle];
  return typeof valeur === "string" && valeur.trim() ? valeur : null;
};

const lignesDetailCalcul = (detail: Record<string, unknown>) =>
  Object.entries(libellesDetailCalcul).flatMap(([cle, libelle]) => {
    const valeur = detail[cle];
    return typeof valeur === "number" ? [{ cle, libelle, valeur }] : [];
  });

const lireListeObjetsCalcul = (detail: Record<string, unknown>, cle: string) => {
  const valeur = detail[cle];
  return Array.isArray(valeur)
    ? valeur.filter((element): element is Record<string, unknown> => Boolean(element) && typeof element === "object" && !Array.isArray(element))
    : [];
};

const lireNombreCalcul = (ligne: Record<string, unknown>, cle: string) => {
  const valeur = ligne[cle];
  return typeof valeur === "number" ? valeur : null;
};

const libellesBeneficiaires: Record<string, string> = {
  assure_principal: "Assuré principal",
  conjoint: "Conjoint",
  enfant: "Enfant",
};

const composantesBcare = [
  ["prime_maladie_xaf", "Prime maladie"],
  ["frais_funeraires_xaf", "Frais funéraires"],
  ["accessoires_xaf", "Accessoires"],
  ["responsabilite_civile_xaf", "Responsabilité civile"],
  ["assistance_xaf", "Assistance"],
  ["carte_biometrique_xaf", "Carte biométrique"],
  ["tva_xaf", "TVA du tarif"],
  ["prime_ttc_imprimee_xaf", "Prime TTC du document"],
  ["majoration_prime_nette_xaf", "Majoration liée à l’âge"],
  ["tva_majoration_xaf", "TVA sur la majoration"],
] as const;

function CapitauxPersonnesGarantie({valeur}:{valeur:unknown}) {
  const capitaux=objetDemande(valeur);
  const lignes=([['deces_xaf','Décès'],['invalidite_xaf','Invalidité'],['frais_traitement_xaf','Frais de traitement']] as const).flatMap(([cle,libelle])=>{
    const montant=capitaux[cle];
    return typeof montant==="number"&&Number.isFinite(montant)&&montant>=0?[{cle,libelle,montant}]:[];
  });
  if(!lignes.length)return null;
  return <dl className="mt-2 space-y-1 rounded-md bg-slate-50 p-2 text-xs">{lignes.map((ligne)=><div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1" key={ligne.cle}><dt className="text-muted-foreground">{ligne.libelle}</dt><dd className="font-semibold tabular-nums">{money.format(ligne.montant)}</dd></div>)}</dl>;
}

/** Détail du calcul d'une offre tarifée : correction RC, DTA, lignes, garanties et bénéficiaires. */
function DetailCalculOffre({ offre, className }: { offre: OffreAssuranceBackoffice; className?: string }) {
  const lignesCalcul = lignesDetailCalcul(offre.detail_calcul);
  const garantiesTarifees = lireListeObjetsCalcul(offre.detail_calcul, "garanties_detail");
  const beneficiairesBcare = lireListeObjetsCalcul(offre.detail_calcul, "beneficiaires");
  const correctionRc = offre.detail_calcul.correction_rc;
  return (
    <div className={className}>
    {correctionRc && (
      <section className="rounded-lg border border-blue-100 bg-blue-50/50 p-3">
        <strong className="text-sm">Responsabilité civile — profil du conducteur</strong>
        <p className="mt-1 text-xs text-muted-foreground">Situation appréciée au {displayDate(correctionRc.date_reference)}. Le montant de RC retenu est déjà compris dans la prime nette.</p>
        <dl className="mt-3 grid gap-2 text-sm">
          <div className="flex flex-wrap justify-between gap-2"><dt>RC avant correction</dt><dd className="font-semibold tabular-nums">{money.format(correctionRc.prime_initiale_xaf)}</dd></div>
          <div className="flex flex-wrap justify-between gap-2"><dt>{correctionRc.taux_pourcent > 0 ? `Majoration de ${correctionRc.taux_pourcent} %` : correctionRc.taux_pourcent < 0 ? `Réduction de ${Math.abs(correctionRc.taux_pourcent)} %` : "Tarif normal"}</dt><dd className="font-semibold tabular-nums">{correctionRc.montant_xaf > 0 ? "+" : ""}{money.format(correctionRc.montant_xaf)}</dd></div>
          <div className="flex flex-wrap justify-between gap-2 border-t border-blue-100 pt-2"><dt className="font-semibold">RC retenue</dt><dd className="font-bold tabular-nums">{money.format(correctionRc.prime_corrigee_xaf)}</dd></div>
        </dl>
        {correctionRc.motifs.length > 0 && <ul className="mt-3 list-disc space-y-1 pl-5 text-xs text-muted-foreground">{correctionRc.motifs.map((motif,index)=><li key={`${motif}-${index}`}>{motif}</li>)}</ul>}
      </section>
    )}
    {explicationDta(offre.detail_calcul.dta)&&<p className="text-sm text-muted-foreground">{explicationDta(offre.detail_calcul.dta)}</p>}
    {lignesCalcul.length > 0 && (
      <div className="grid gap-2 sm:grid-cols-2">
        {lignesCalcul.map((ligne) => (
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-md bg-slate-50 px-3 py-2 text-sm" key={ligne.cle}>
            <span className="text-muted-foreground">{ligne.libelle}</span>
            <strong className="whitespace-nowrap text-right">{money.format(ligne.valeur)}</strong>
          </div>
        ))}
      </div>
    )}

    {garantiesTarifees.length > 0 && (
      <div className="overflow-hidden rounded-lg border border-blue-100 bg-white">
        <div className="border-b border-blue-100 px-3 py-3">
          <strong className="text-sm">Prix des garanties sélectionnées</strong>
          <p className="mt-1 text-xs text-muted-foreground">Les montants ci-dessous composent la ligne « Garanties choisies ».</p>
        </div>
        <div className="divide-y">
          {garantiesTarifees.map((garantie,index) => {
            const libelle=typeof garantie.libelle==="string"?garantie.libelle:`Garantie ${index+1}`;
            const type=garantie.statut_calcul==="a_completer"?"À compléter":garantie.type==="obligatoire_incluse"?"Obligatoire · incluse":"Calculée";
            const montant=lireNombreCalcul(garantie,"prime_xaf")??lireNombreCalcul(garantie,"montant_xaf");
            const note=typeof garantie.note==="string"?garantie.note:"";
            const precisions=precisionsGarantieValeur(garantie);
            return <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-4 px-3 py-3 text-sm" key={`${String(garantie.code??libelle)}-${index}`}><div className="min-w-0"><strong className="block">{libelle}</strong><span className="text-xs text-muted-foreground">{type}{note?` · ${note}`:""}</span>{precisions.map((precision)=><span className="block text-xs text-muted-foreground" key={precision}>{precision}</span>)}<CapitauxPersonnesGarantie valeur={garantie.capitaux_personnes}/></div><strong className="whitespace-nowrap text-right">{montant===null?"À saisir":money.format(montant)}</strong></div>;
          })}
        </div>
      </div>
    )}

    {beneficiairesBcare.length > 0 && (
      <div className="space-y-3 rounded-lg border border-blue-100 bg-white p-3">
        <div>
          <strong className="text-sm">Décomposition tarifaire B‑CARE</strong>
          <p className="mt-1 text-xs text-muted-foreground">Composantes indiquées par l’assurance pour chaque bénéficiaire.</p>
        </div>
        {beneficiairesBcare.map((beneficiaire,index) => {
          const code=typeof beneficiaire.beneficiaire==="string"?beneficiaire.beneficiaire:"beneficiaire";
          const age=lireNombreCalcul(beneficiaire,"age");
          const primeFinale=lireNombreCalcul(beneficiaire,"prime_ttc_xaf");
          return <div className="overflow-hidden rounded-lg border" key={`${code}-${index}`}><div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 px-3 py-3"><div><strong className="block text-sm">{libellesBeneficiaires[code]??libelleCode(code)}</strong>{age!==null&&<span className="text-xs text-muted-foreground">{age} ans</span>}</div>{primeFinale!==null&&<div className="text-right"><span className="block text-xs text-muted-foreground">Prime finale</span><strong>{money.format(primeFinale)}</strong></div>}</div><div className="grid gap-px bg-border sm:grid-cols-2">{composantesBcare.flatMap(([cle,libelle])=>{const montant=lireNombreCalcul(beneficiaire,cle);return montant===null?[]:[<div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 bg-white px-3 py-2 text-sm" key={cle}><span className="text-muted-foreground">{libelle}</span><strong className="whitespace-nowrap">{money.format(montant)}</strong></div>];})}</div></div>;
        })}
      </div>
    )}
    </div>
  );
}

/** Vrai si l'offre porte un détail de calcul à montrer. */
const offreADetailCalcul = (offre: OffreAssuranceBackoffice) =>
  (offre.origine === "automatique" || offre.origine === "assistee") &&
  (lignesDetailCalcul(offre.detail_calcul).length > 0 || lireListeObjetsCalcul(offre.detail_calcul, "garanties_detail").length > 0 || lireListeObjetsCalcul(offre.detail_calcul, "beneficiaires").length > 0 || Boolean(offre.detail_calcul.correction_rc));

function CarteOffreDemande({ offre, peutTransmettre, selectionneePourEnvoi, onSelectionEnvoi, onCompleter, enAgence=false }: { enAgence?:boolean;offre: OffreAssuranceBackoffice; peutTransmettre:boolean; selectionneePourEnvoi: boolean; onSelectionEnvoi: (offreId:string, selectionnee:boolean)=>void; onCompleter:(offre:OffreAssuranceBackoffice)=>void }) {
  const automatique = offre.origine === "automatique";
  const assistee = offre.origine === "assistee";
  const tarifee = automatique || assistee;
  const brouillonTarife = tarifee && !offre.transmise;
  const lignesCalcul = lignesDetailCalcul(offre.detail_calcul);
  const garantiesTarifees = lireListeObjetsCalcul(offre.detail_calcul, "garanties_detail");
  const beneficiairesBcare = lireListeObjetsCalcul(offre.detail_calcul, "beneficiaires");
  const bareme = lireTexteCalcul(offre.detail_calcul, "bareme_code") ?? offre.bareme_id;
  const moteur = lireTexteCalcul(offre.detail_calcul, "moteur");
  const calculIncomplet = offre.detail_calcul.calcul_complet === false;
  const correctionRc = offre.detail_calcul.correction_rc;

  return (
    <article className={`overflow-hidden rounded-xl border ${brouillonTarife ? "border-amber-300 bg-amber-50/40" : tarifee ? "border-blue-200 bg-blue-50/30" : "bg-background"}`}>
      <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <strong className="text-base">{offre.assureur}</strong>
            <Badge className={tarifee ? "border-blue-200 bg-blue-100 text-blue-800 hover:bg-blue-100" : ""} variant={tarifee ? "outline" : "secondary"}>
              {tarifee && <Sparkles className="mr-1 size-3" />}
              {assistee ? "Préparée avec le tarifaire" : automatique ? "Générée automatiquement" : "Ajoutée manuellement"}
            </Badge>
            {offre.recommandee && !offre.selectionnee && <Badge variant="secondary">Recommandée</Badge>}
            {brouillonTarife && <Badge className="border-amber-300 bg-amber-100 text-amber-900 hover:bg-amber-100" variant="outline">Non visible par le client</Badge>}
          </div>
          <p className="text-sm text-muted-foreground">{offre.reference} · {offre.libelle_produit}</p>
          {tarifee && (
            <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
              <span><strong className="text-foreground">Formule :</strong> {libelleCode(offre.formule_tarifaire_code)}</span>
              <span><strong className="text-foreground">Barème :</strong> {bareme ?? "Barème actif"}</span>
              {moteur && <span><strong className="text-foreground">Moteur :</strong> {libelleCode(moteur)}</span>}
            </div>
          )}
        </div>
        <div className="flex flex-col items-start gap-2 sm:items-end">
          {!enAgence&&<StatusBadge value={offre.selectionnee ? "Sélectionnée" : offre.transmise ? "Envoyée au client" : "Brouillon"} />}
          {brouillonTarife && peutTransmettre && !calculIncomplet && (
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm font-medium shadow-sm">
              <input type="checkbox" checked={selectionneePourEnvoi} onChange={(event)=>onSelectionEnvoi(offre.id,event.target.checked)} />
              Sélectionner pour l’envoi
            </label>
          )}
          {brouillonTarife && peutTransmettre && calculIncomplet && <Button size="sm" onClick={()=>onCompleter(offre)}>Compléter le calcul</Button>}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-px border-y bg-border sm:grid-cols-4">
        <div className="bg-background p-3"><span className="block text-xs text-muted-foreground">{calculIncomplet?"Prime nette provisoire":"Total TTC"}</span><strong className="mt-1 block text-base">{money.format(offre.prime_xaf)}</strong></div>
        <div className="bg-background p-3"><span className="block text-xs text-muted-foreground">Durée</span><strong className="mt-1 block text-sm">{offre.duree_mois} mois</strong></div>
        <div className="bg-background p-3"><span className="block text-xs text-muted-foreground">Date d’effet</span><strong className="mt-1 block text-sm">{displayDate(offre.date_effet)}</strong></div>
        <div className="bg-background p-3"><span className="block text-xs text-muted-foreground">Franchise</span><strong className="mt-1 block text-sm">{resumeFranchise(offre.franchise_xaf, garantiesTarifees)}</strong></div>
      </div>

      <div className="space-y-4 p-4">
        {tarifee && (lignesCalcul.length > 0 || garantiesTarifees.length > 0 || beneficiairesBcare.length > 0 || correctionRc) && (
          <details className="group overflow-hidden rounded-lg border border-blue-100 bg-white">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-3 py-3">
              <span className="flex items-center gap-2">
                <ChartNoAxesCombined className="size-4 text-blue-700" />
                <strong className="text-sm">Détail du calcul automatique</strong>
              </span>
              <span className="flex items-center gap-1 text-xs font-medium text-blue-700">
                Afficher
                <ChevronRight className="size-4 transition-transform group-open:rotate-90" />
              </span>
            </summary>
            <DetailCalculOffre offre={offre} className="space-y-3 border-t border-blue-100 p-3"/>
          </details>
        )}

        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Garanties incluses ({offre.garanties.length})</p>
          <div className="flex flex-wrap gap-2">
            {offre.garanties.length ? offre.garanties.map((garantie) => <Badge variant="outline" key={garantie}>{garantie}</Badge>) : <span className="text-sm text-muted-foreground">Aucune garantie détaillée.</span>}
          </div>
        </div>

        {(offre.options.length > 0 || offre.exclusions.length > 0 || offre.documents_requis.length > 0 || offre.conseil) && (
          <details className="rounded-lg border bg-background px-3 py-2 text-sm">
            <summary className="cursor-pointer font-medium">Voir toutes les conditions de l’offre</summary>
            <div className="mt-3 grid gap-4 border-t pt-3 sm:grid-cols-2">
              {offre.options.length > 0 && <div><strong>Options</strong><ul className="mt-1 list-disc pl-5 text-muted-foreground">{offre.options.map((option) => <li key={option}>{option}</li>)}</ul></div>}
              {offre.exclusions.length > 0 && <div><strong>Exclusions</strong><ul className="mt-1 list-disc pl-5 text-muted-foreground">{offre.exclusions.map((exclusion) => <li key={exclusion}>{exclusion}</li>)}</ul></div>}
              {offre.documents_requis.length > 0 && <div><strong>Documents requis</strong><ul className="mt-1 list-disc pl-5 text-muted-foreground">{offre.documents_requis.map((document) => <li key={document}>{document}</li>)}</ul></div>}
              {offre.conseil && <div><strong>Conseil au client</strong><p className="mt-1 text-muted-foreground">{offre.conseil}</p></div>}
            </div>
          </details>
        )}
      </div>
    </article>
  );
}

const libellesCategoriesOffreAssistee: Record<string,string> = {
  cat1_tourisme:"CAT1 — Véhicule de tourisme",
  cat2_transport_produits:"CAT2 — Transport de produits",
  cat3_transport_marchandises_tiers:"CAT3 — Transport de marchandises appartenant à des tiers",
  cat4a_taxi_ville:"CAT4 A — Taxi de ville",
  cat4b_transport_interurbain:"CAT4 B — Transport interurbain",
  cat4c_transport_personnel_eleves:"CAT4 C — Transport du personnel et des élèves",
};

const placesOffreAssistee: Record<string,number[]> = {
  cat1_tourisme:[5],
  cat2_transport_produits:[5],
  cat3_transport_marchandises_tiers:[3],
  cat4a_taxi_ville:[5,6],
  cat4b_transport_interurbain:[10,11,12,13,14,15,16,17,18,19,20,30,31,32,35,52,56,59,70],
};

function dateLocaleCourante() {
  const maintenant=new Date();
  return new Date(maintenant.getTime()-maintenant.getTimezoneOffset()*60_000).toISOString().slice(0,10);
}

function dateIsoValide(valeur:string) {
  if(!/^\d{4}-\d{2}-\d{2}$/.test(valeur))return false;
  const date=new Date(`${valeur}T00:00:00Z`);
  return !Number.isNaN(date.getTime())&&date.toISOString().slice(0,10)===valeur;
}

function erreurProfilOffreAssistee(formulaire:FormulaireOffreAssistee) {
  if(!trouverMetier(formulaire.professionAutre))return "Choisissez le métier du conducteur habituel dans la liste.";
  if(!formulaire.dateNaissance||!formulaire.permisDelivreLe)return "Renseignez la date de naissance et la date d’obtention initiale du permis.";
  const aujourdhui=dateLocaleCourante();
  if(!dateIsoValide(formulaire.dateNaissance)||formulaire.dateNaissance>=aujourdhui)return "La date de naissance doit être une date passée valide.";
  if(!dateIsoValide(formulaire.permisDelivreLe)||formulaire.permisDelivreLe>aujourdhui)return "La date d’obtention initiale du permis ne peut pas être future.";
  if(formulaire.permisDelivreLe<=formulaire.dateNaissance)return "L’obtention du permis doit être postérieure à la naissance.";
  if(formulaire.dateEffet&&dateIsoValide(formulaire.dateEffet)){
    if(formulaire.dateEffet<=formulaire.dateNaissance)return "La date d’effet doit être postérieure à la naissance du conducteur.";
    if(formulaire.permisDelivreLe>formulaire.dateEffet)return "Le permis doit avoir été obtenu au plus tard à la date d’effet.";
  }
  return null;
}

const libellesModesPaiement:Record<string,string>={especes:"Espèces",virement:"Virement",mtn_momo:"MTN MoMo",orange_money:"Orange Money",mobile_money:"Mobile Money"};
type FormulairePaiementManuel={mode:""|Parameters<typeof apiBackoffice.enregistrerPaiementManuel>[0]["mode_paiement"];reference:string;date:string};

function erreurPaiementManuel(formulaire:FormulairePaiementManuel) {
  if(!formulaire.mode)return "Choisissez le moyen de paiement.";
  if(!dateIsoValide(formulaire.date)||formulaire.date>dateLocaleCourante())return "Indiquez une date de paiement valide, au plus tard aujourd’hui.";
  if(!formulaire.reference.trim())return "Renseignez la référence de transaction ou du reçu.";
  if(formulaire.reference.trim().length>120)return "La référence ne doit pas dépasser 120 caractères.";
  return null;
}

function SuiviReglementAnnuel({suivi}:{suivi:SuiviFractionnement}) {
  return <section aria-label="Suivi des règlements de l’année" className="mt-3 space-y-3 rounded-xl border border-emerald-200 bg-white/70 p-3 text-xs text-emerald-950">
    <div className="flex flex-wrap items-center justify-between gap-2"><strong>Année du {displayDate(suivi.annee_debut)} au {displayDate(suivi.annee_fin)}</strong><Badge variant="outline">{suivi.termine?"Année réglée":suivi.total_encaisse_xaf>0?"Règlement partiel":"Aucun versement"}</Badge></div>
    <dl className="grid gap-3 sm:grid-cols-2"><div><dt>Prime TTC annuelle</dt><dd className="mt-1 font-semibold">{money.format(suivi.prime_annuelle_xaf)}</dd></div><div><dt>Total versé</dt><dd className="mt-1 font-semibold">{money.format(suivi.total_encaisse_xaf)}</dd></div><div><dt>Plafond annuel de 105 %</dt><dd className="mt-1 font-semibold">{money.format(suivi.plafond_xaf)}</dd></div><div><dt>Marge disponible sous le plafond</dt><dd className="mt-1 font-semibold">{money.format(suivi.solde_plafond_xaf)}</dd></div></dl>
    {suivi.surcout_fractionnement_xaf>0&&<p>Coût du fractionnement déjà compris dans les versements : <strong>{money.format(suivi.surcout_fractionnement_xaf)}</strong>.</p>}
    <p className="text-emerald-800">Le plafond est un maximum autorisé. La marge disponible n’est pas une somme à encaisser obligatoirement.</p>
  </section>;
}

function PeriodeReglement({paiement}:{paiement:PaiementBackoffice}) {
  if(paiement.fraction_duree_mois==null)return null;
  const debut=paiement.detail_fraction?.date_debut;
  const fin=paiement.detail_fraction?.date_fin;
  return <small className="block text-xs text-muted-foreground">Fraction de {paiement.fraction_duree_mois} mois{debut&&fin?` · du ${displayDate(debut)} au ${displayDate(fin)}`:""}</small>;
}

function DialoguePaiementManuel({demandeReference,offre,suivi:suiviRecu=null,onFermer,onConfirme}:{demandeReference:string;offre:OffreAssuranceBackoffice;suivi?:SuiviFractionnement|null;onFermer:()=>void;onConfirme:(paiement:PaiementBackoffice)=>void|Promise<void>}) {
  const [formulaire,setFormulaire]=useState<FormulairePaiementManuel>({mode:"",reference:"",date:dateLocaleCourante()});
  const suivi=suiviRecu?.offre_id===offre.id?suiviRecu:null;
  const [etatInitial]=useState(()=>({mois:suivi?.mois_regles??0,total:suivi?.total_encaisse_xaf??0}));
  const [periode,setPeriode]=useState(()=>suivi&&suivi.mois_regles>0?String(suivi.fractions[0]?.duree_mois??""):"integral");
  const [enregistrement,setEnregistrement]=useState(false);
  const [erreur,setErreur]=useState("");
  const operationRef=useRef(false);
  const titrePaiementRef=useRef<HTMLHeadingElement>(null);
  const erreurValidation=erreurPaiementManuel(formulaire);
  const integralAutorise=!suivi||(suivi.mois_regles===0&&suivi.total_encaisse_xaf===0&&!suivi.termine);
  const fraction=suivi?.fractions.find((item)=>String(item.duree_mois)===periode);
  const echeancierModifie=Boolean(suivi&&(suivi.mois_regles!==etatInitial.mois||suivi.total_encaisse_xaf!==etatInitial.total));
  const periodeValide=!echeancierModifie&&(periode==="integral"?integralAutorise:Boolean(fraction&&!suivi?.termine));
  const montant=periode==="integral"?offre.prime_xaf:fraction?.montant_xaf;
  const enregistrer=async()=>{
    const mode=formulaire.mode;
    if(!mode||erreurValidation||!periodeValide||montant===undefined||operationRef.current)return;
    operationRef.current=true;
    setEnregistrement(true);
    setErreur("");
    try{
      const paiement=await apiBackoffice.enregistrerPaiementManuel({demande_reference:demandeReference,offre_id:offre.id,mode_paiement:mode,reference_transaction:formulaire.reference.trim(),date_paiement:formulaire.date,...(fraction&&periode!=="integral"?{fraction_debut_mois:fraction.mois_debut,fraction_duree_mois:fraction.duree_mois}:{})});
      toast.success(`Paiement ${paiement.reference} confirmé : ${money.format(paiement.montant_xaf)}.`);
      await onConfirme(paiement);
    }catch(cause){setErreur(cause instanceof Error?cause.message:"Le paiement n’a pas pu être enregistré.");}
    finally{operationRef.current=false;setEnregistrement(false);}
  };
  const formulairePaiement=<form className="space-y-4" onSubmit={(event)=>{event.preventDefault();void enregistrer();}}>
    {suivi&&<SuiviReglementAnnuel suivi={suivi}/>}
    {echeancierModifie&&<p role="alert" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Un autre règlement vient d’être enregistré. Fermez ce formulaire puis rouvrez-le pour vérifier la prochaine période.</p>}
    {suivi&&<div className="grid gap-2"><Label htmlFor="paiement-periode">Durée à régler *</Label><Select value={periode} disabled={enregistrement||suivi.termine} onValueChange={setPeriode}><SelectTrigger id="paiement-periode" className="w-full"><SelectValue placeholder="Choisir la période"/></SelectTrigger><SelectContent>{integralAutorise&&<SelectItem value="integral">Paiement intégral de l’année</SelectItem>}{suivi.fractions.filter((item)=>!(integralAutorise&&item.duree_mois===12)).map((item)=><SelectItem key={`${item.mois_debut}-${item.duree_mois}`} value={String(item.duree_mois)}>{item.duree_mois} mois · {money.format(item.montant_xaf)}</SelectItem>)}</SelectContent></Select>{fraction&&<p className="text-xs text-muted-foreground">Du {displayDate(fraction.debut)} au {displayDate(fraction.fin)}.</p>}{fraction&&fraction.ajustement_plafond_xaf>0&&<p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900">Montant limité au solde du plafond annuel. Ajustement : {money.format(fraction.ajustement_plafond_xaf)}.</p>}{suivi.termine&&<p role="status" className="text-sm">Cette année est réglée. Aucun versement supplémentaire n’est nécessaire.</p>}{!suivi.termine&&!integralAutorise&&suivi.fractions.length===0&&<p role="alert" className="text-sm text-destructive">Aucune durée restante ne dispose d’un tarif vérifié.</p>}</div>}
    <div className="grid gap-3 rounded-xl border bg-slate-50 p-4 sm:grid-cols-2"><div className="grid gap-2"><Label htmlFor="paiement-offre">Offre choisie</Label><Input id="paiement-offre" value={offre.reference} readOnly/></div><div className="grid gap-2"><Label htmlFor="paiement-montant">Montant TTC à enregistrer</Label><Input id="paiement-montant" value={montant===undefined?"—":money.format(montant)} readOnly className="font-semibold"/></div></div>
    <div className="grid gap-2"><Label htmlFor="paiement-mode">Moyen de paiement *</Label><Select value={formulaire.mode} disabled={enregistrement} onValueChange={(mode)=>setFormulaire((courant)=>({...courant,mode:mode as FormulairePaiementManuel["mode"]}))}><SelectTrigger id="paiement-mode" className="w-full" aria-required="true"><SelectValue placeholder="Choisir le moyen de paiement"/></SelectTrigger><SelectContent>{["especes","virement","mtn_momo","orange_money"].map((mode)=><SelectItem key={mode} value={mode}>{libellesModesPaiement[mode]}</SelectItem>)}</SelectContent></Select></div>
    <div className="grid gap-2"><Label htmlFor="paiement-date">Date du paiement *</Label><ChampDate id="paiement-date" required max={dateLocaleCourante()} value={formulaire.date} disabled={enregistrement} onChange={(valeur) => setFormulaire((courant)=>({...courant,date:valeur}))}/></div>
    <div className="grid gap-2"><Label htmlFor="paiement-reference">Référence de transaction ou du reçu *</Label><Input id="paiement-reference" required maxLength={120} value={formulaire.reference} disabled={enregistrement} onChange={(event)=>setFormulaire((courant)=>({...courant,reference:event.target.value}))}/></div>
    {formulaire.mode&&erreurValidation&&<p className="text-sm text-muted-foreground" role="status">{erreurValidation}</p>}
    {erreur&&<p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive" role="alert">{erreur}</p>}
    <DialogFooter><Button type="button" variant="outline" disabled={enregistrement} onClick={onFermer}>Annuler</Button><Button type="submit" disabled={Boolean(erreurValidation)||!periodeValide||enregistrement}>{enregistrement&&<LoaderCircle className="animate-spin"/>}Confirmer le paiement</Button></DialogFooter>
  </form>;
  return <Dialog open onOpenChange={(ouvert)=>{if(!ouvert&&!enregistrement)onFermer();}}><DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg" onOpenAutoFocus={(event)=>{event.preventDefault();titrePaiementRef.current?.focus({preventScroll:true});}}><DialogHeader><DialogTitle ref={titrePaiementRef} tabIndex={-1} className="outline-none">Enregistrer le paiement</DialogTitle><DialogDescription>Confirmez le règlement reçu pour l’offre choisie par le client.</DialogDescription></DialogHeader>{formulairePaiement}</DialogContent></Dialog>;
}

function OffresDemandePanel({ reference, client, gestionnaire, statutDemande, modePreparation, produit, sousType, conducteur, donnees = {}, peutCreer, version, onActualiserDemande, saisieAgence = false, choixAgence }: { reference:string; client:ResumeDemandeClient["client"]; gestionnaire:string; statutDemande:StatutDemande; modePreparation:"saisie_directe"|"delegation_courtier"; produit:string; sousType:"voiture"|"moto_deux_trois_roues"|null; conducteur:Record<string,unknown>; donnees?:Record<string,unknown>; peutCreer:boolean; version:number; onActualiserDemande:()=>Promise<void>; saisieAgence?:boolean;choixAgence?:(offre:OffreAssuranceBackoffice)=>Promise<void> }) {
  const [offres,setOffres]=useState<OffreAssuranceBackoffice[]>([]);
  const [compagnies,setCompagnies]=useState<CompagniePartenaireResume[]>([]);
  const [chargement,setChargement]=useState(true);
  const [ouvert,setOuvert]=useState(false);
  const [enregistrement,setEnregistrement]=useState(false);
  const [selectionEnvoi,setSelectionEnvoi]=useState<string[]>([]);
  const [transmission,setTransmission]=useState(false);
  const [preparationContrat,setPreparationContrat]=useState(false);
  const [offrePaiement,setOffrePaiement]=useState<OffreAssuranceBackoffice|null>(null);
  const [paiementsDemande,setPaiementsDemande]=useState<PaiementBackoffice[]>([]);
  const [versionPaiements,setVersionPaiements]=useState<number|null>(null);
  const [erreurPaiements,setErreurPaiements]=useState("");
  const [echeancier,setEcheancier]=useState<SuiviFractionnement|null>(null);
  const [operationEcheancier,setChargementEcheancier]=useState(false);
  const [cleEcheancierChargee,setCleEcheancierChargee]=useState("");
  const [erreurEcheancierStockee,setErreurEcheancier]=useState("");
  const [generation,setGeneration]=useState(false);
  const [offreACompleter,setOffreACompleter]=useState<OffreAssuranceBackoffice|null>(null);
  const [lignesTarification,setLignesTarification]=useState<LigneTarificationOffre[]>([]);
  const [fraisTarification,setFraisTarification]=useState({accessoires:"0",asac:"0",cemac:"0",dta:"0",autres:"0"});
  const [finalisation,setFinalisation]=useState(false);
  const [formulaire,setFormulaire]=useState({compagnieId:"",prime:"",duree:"12",dateEffet:"",franchise:"0",garanties:"",accessoires:"0",asac:"0",cemac:"0",dta:"0",autres:"0",options:"",exclusions:"",documents:"",recommandee:true,conseil:""});
  const [offreAssisteeOuverte,setOffreAssisteeOuverte]=useState(false);
  const [catalogueAssiste,setCatalogueAssiste]=useState<CatalogueOffreAssistee[]>([]);
  const [chargementCatalogue,setChargementCatalogue]=useState(false);
  const [creationAssistee,setCreationAssistee]=useState(false);
  const [formulaireAssiste,setFormulaireAssiste]=useState<FormulaireOffreAssistee>(formulaireOffreAssisteeVide);
  const formulaireAssisteInitialise=useRef(false);
  const demandeAutomobile=produit==="automobile"||produit==="moto";
  const typeVehiculeDossier=produit==="moto"?"moto_deux_trois_roues":typeVehiculeOffre(donnees,sousType);
  const [typeVehiculeChoisi,setTypeVehiculeChoisi]=useState<""|"voiture"|"moto_deux_trois_roues">("");
  const typeVehiculeAssiste=typeVehiculeDossier||typeVehiculeChoisi;
  const demandeAutomobileVoiture=demandeAutomobile&&sousType==="voiture";
  const [erreurCatalogueAssiste,setErreurCatalogueAssiste]=useState("");
  const demandeDelegueeAutomobile=modePreparation==="delegation_courtier"&&demandeAutomobileVoiture;

  const charger=async()=>{try{setOffres(await apiBackoffice.listerOffresDemande(reference));setSelectionEnvoi([]);}catch(cause){toast.error(cause instanceof Error?cause.message:"Impossible de charger les offres.");}finally{setChargement(false);}};
  useEffect(()=>{let actif=true;apiBackoffice.listerOffresDemande(reference).then((liste)=>{if(actif){setOffres(liste);setSelectionEnvoi([]);}}).catch((cause)=>{if(actif)toast.error(cause instanceof Error?cause.message:"Impossible de charger les offres.");}).finally(()=>{if(actif)setChargement(false);});return()=>{actif=false};},[reference,version]);
  useEffect(()=>{let actif=true;apiBackoffice.listerPaiementsReels().then((liste)=>{if(actif){setPaiementsDemande(liste.filter((paiement)=>paiement.demande_reference===reference));setErreurPaiements("");}}).catch((cause)=>{if(actif)setErreurPaiements(cause instanceof Error?cause.message:"Les paiements du dossier n’ont pas pu être chargés.");}).finally(()=>{if(actif)setVersionPaiements(version);});return()=>{actif=false};},[reference,version]);
  useEffect(()=>{let actif=true;apiBackoffice.listerPartenaires().then((liste)=>{if(actif)setCompagnies(liste.filter((compagnie)=>compagnie.statut==="active"));}).catch((cause)=>{if(actif)toast.error(cause instanceof Error?cause.message:"Impossible de charger les compagnies.");});return()=>{actif=false};},[]);
  const dtaAssistee=formulaireAssiste.possedeDta===true?0:formulaireAssiste.possedeDta===false&&formulaireAssiste.usage&&(!concerneLicenceTransport(formulaireAssiste.usage)||formulaireAssiste.possedeLicenceTransport!==null)?montantDta(formulaireAssiste.usage,Number(formulaireAssiste.puissanceFiscale),formulaireAssiste.possedeLicenceTransport):undefined;
  const catalogueSelectionne=catalogueAssiste.find((item)=>item.compagnie_id===formulaireAssiste.compagnieId)??null;
  const garantiesCategorie=catalogueSelectionne?.garanties_par_categorie[formulaireAssiste.usage]??catalogueSelectionne?.garanties??[];
  const dureesCategorie=catalogueSelectionne?.durees_par_categorie[formulaireAssiste.usage]??catalogueSelectionne?.durees_mois??[];
  const appliquerCatalogue=(catalogue:CatalogueOffreAssistee)=>{
    setFormulaireAssiste((courant)=>{
      const usage=courant.usage||catalogue.categories[0]||"";
      const nombresPlaces=placesOffreAssistee[usage];
      const garanties=catalogue.garanties_par_categorie[usage]??catalogue.garanties;
      const durees=catalogue.durees_par_categorie[usage]??catalogue.durees_mois;
      return {...courant, compagnieId:catalogue.compagnie_id, usage,
        nombrePlaces:courant.nombrePlaces||(nombresPlaces?.[0]?String(nombresPlaces[0]):""),
        dureeMois:courant.dureeMois||(durees[0]?String(durees[0]):""),
        garanties:[...new Set([...courant.garanties,...garanties.filter((garantie)=>garantie.obligatoire).map((garantie)=>garantie.code)])],
      };
    });
  };
  const ouvrirOffreAssistee=async()=>{
    if(!formulaireAssisteInitialise.current){
      const valeurs=preremplirOffreAssistee(donnees,conducteur);
      const metier=metierDuProfil(valeurs.professionAutre,valeurs.categorieProfession);
      if(metier){valeurs.professionAutre=metier.libelle;valeurs.categorieProfession=metier.categorie;}
      if(valeurs.categorieProfession&&!Object.hasOwn(professionsConducteur,valeurs.categorieProfession))valeurs.categorieProfession="";
      setFormulaireAssiste(valeurs);
      formulaireAssisteInitialise.current=true;
    }
    setOffreAssisteeOuverte(true);
    if(catalogueAssiste.length)return;
    setChargementCatalogue(true);setErreurCatalogueAssiste("");
    try{
      const catalogue=await apiBackoffice.listerCatalogueOffresAssistees(reference);
      setCatalogueAssiste(catalogue);
      if(catalogue[0])appliquerCatalogue(catalogue[0]);
    }catch(cause){setErreurCatalogueAssiste(cause instanceof Error?cause.message:"Le tarifaire n’a pas pu être chargé.");}
    finally{setChargementCatalogue(false);}
  };
  const modifierAssiste=<K extends keyof FormulaireOffreAssistee>(champ:K,valeur:FormulaireOffreAssistee[K])=>setFormulaireAssiste((courant)=>({...courant,[champ]:valeur}));
  const modifierUsageAssiste=(usage:string)=>{
    const nombresPlaces=placesOffreAssistee[usage];
    const garanties=catalogueSelectionne?.garanties_par_categorie[usage]??catalogueSelectionne?.garanties??[];
    const durees=catalogueSelectionne?.durees_par_categorie[usage]??catalogueSelectionne?.durees_mois??[];
    setFormulaireAssiste((courant)=>({...courant,usage,possedeLicenceTransport:concerneLicenceTransport(usage)?courant.possedeLicenceTransport:null,nombrePlaces:nombresPlaces?.[0]?String(nombresPlaces[0]):"",dureeMois:durees[0]?String(durees[0]):"",garanties:garanties.filter((garantie)=>garantie.obligatoire).map((garantie)=>garantie.code)}));
  };
  const basculerGarantieAssistee=(code:string,obligatoire:boolean)=>{
    if(obligatoire)return;
    setFormulaireAssiste((courant)=>({...courant,garanties:basculerGarantie(courant.garanties,code,!courant.garanties.includes(code))}));
  };
  const modifier=(champ:keyof typeof formulaire,valeur:string|boolean)=>setFormulaire((courant)=>({...courant,[champ]:valeur}));
  const modifierSelectionEnvoi=(offreId:string,selectionnee:boolean)=>setSelectionEnvoi((courante)=>selectionnee?[...courante,offreId]:courante.filter((id)=>id!==offreId));
  const generer=async()=>{setGeneration(true);try{const resultat=await apiBackoffice.genererOffresDemande(reference);setOffres(resultat);const calculees=resultat.filter((offre)=>offre.origine==="automatique");if(calculees.length===0){toast.error("Aucune offre n’a été générée pour cette demande.");return;}toast.success(`${calculees.length} offre${calculees.length>1?"s disponibles":" disponible"} : ${calculees.map((offre)=>offre.assureur).join(", ")}.`);}catch(cause){toast.error(cause instanceof Error?cause.message:"La génération automatique a échoué.");}finally{setGeneration(false);}};
  const ouvrirTarification=(offre:OffreAssuranceBackoffice)=>{
    if(demandeAutomobile){void ouvrirOffreAssistee();return;}
    const lignes=lireListeObjetsCalcul(offre.detail_calcul,"garanties_detail").map((ligne,index)=>({
      code:typeof ligne.code==="string"?ligne.code:null,
      libelle:typeof ligne.libelle==="string"?ligne.libelle:`Garantie ${index+1}`,
      prime_xaf:lireNombreCalcul(ligne,"prime_xaf")??0,
      annuite_xaf:lireNombreCalcul(ligne,"annuite_xaf"),
      capital_montant:typeof ligne.capital_montant==="string"?ligne.capital_montant:null,
      franchise:typeof ligne.franchise==="string"?ligne.franchise:null,
    }));
    setLignesTarification(lignes);
    setFraisTarification({accessoires:String(lireNombreCalcul(offre.detail_calcul,"accessoires_xaf")??0),asac:String(lireNombreCalcul(offre.detail_calcul,"fichier_asac_xaf")??0),cemac:String(lireNombreCalcul(offre.detail_calcul,"carte_cemac_xaf")??0),dta:String(lireNombreCalcul(offre.detail_calcul,"dta_xaf")??0),autres:String(lireNombreCalcul(offre.detail_calcul,"autres_frais_xaf")??0)});
    setOffreACompleter(offre);
  };
  const finaliserTarification=async()=>{if(!offreACompleter)return;setFinalisation(true);try{await apiBackoffice.finaliserTarificationOffre(reference,offreACompleter.id,{garanties_detail:lignesTarification,accessoires_xaf:Number(fraisTarification.accessoires||0),fichier_asac_xaf:Number(fraisTarification.asac||0),carte_cemac_xaf:Number(fraisTarification.cemac||0),dta_xaf:Number(fraisTarification.dta||0),autres_frais_xaf:Number(fraisTarification.autres||0)});toast.success("Le total TTC a été recalculé. L’offre peut maintenant être envoyée.");setOffreACompleter(null);await charger();}catch(cause){toast.error(cause instanceof Error?cause.message:"Le calcul n’a pas pu être enregistré.");}finally{setFinalisation(false);}};
  const transmettre=async()=>{
    if(!selectionEnvoi.length)return;
    setTransmission(true);
    try{
      await apiBackoffice.transmettreOffresDemande(reference,selectionEnvoi);
      toast.success(`${selectionEnvoi.length} offre${selectionEnvoi.length>1?"s ont":" a"} été envoyée${selectionEnvoi.length>1?"s":""} au client.`);
      await Promise.all([charger(),onActualiserDemande()]);
    }catch(cause){toast.error(cause instanceof Error?cause.message:"Les offres n’ont pas pu être envoyées.");}finally{setTransmission(false);}
  };
  const offreChoisie=offres.find((offre)=>offre.selectionnee);
  const offreChoisieId=offreChoisie?.id;
  const cleEcheancier=`${reference}:${version}:${offreChoisieId??""}:${peutCreer}`;
  const chargementEcheancier=operationEcheancier||Boolean(offreChoisieId&&peutCreer&&cleEcheancierChargee!==cleEcheancier);
  const erreurEcheancier=cleEcheancierChargee===cleEcheancier?erreurEcheancierStockee:"";
  const suiviAnnuel=cleEcheancierChargee===cleEcheancier&&echeancier?.offre_id===offreChoisieId?echeancier:null;
  const paiementsConfirmes=paiementsDemande.filter((paiement)=>paiement.statut==="reussi"&&paiement.offre_id===offreChoisie?.id);
  const paiementConfirme=paiementsConfirmes[0];
  const chargementPaiements=versionPaiements!==version;
  useEffect(()=>{
    let actif=true;
    if(!offreChoisieId||!peutCreer)return;
    apiBackoffice.obtenirEcheancierPaiements(reference).then((suivi)=>{
      if(actif){
        if(suivi&&suivi.offre_id!==offreChoisieId){setEcheancier(null);setErreurEcheancier("L’offre choisie a changé. Actualisez le dossier.");return;}
        setEcheancier(suivi);
        setErreurEcheancier("");
      }
    }).catch((cause)=>{if(actif){setEcheancier(null);setErreurEcheancier(cause instanceof Error?cause.message:"Le suivi annuel n’a pas pu être chargé.");}}).finally(()=>{if(actif)setCleEcheancierChargee(cleEcheancier);});
    return()=>{actif=false;};
  },[reference,version,offreChoisieId,peutCreer,cleEcheancier]);
  const rechargerEcheancier=async()=>{
    setChargementEcheancier(true);
    try{
      const suivi=await apiBackoffice.obtenirEcheancierPaiements(reference);
      if(suivi&&suivi.offre_id!==offreChoisie?.id)throw new Error("L’offre choisie a changé. Actualisez le dossier.");
      setEcheancier(suivi);setErreurEcheancier("");setCleEcheancierChargee(cleEcheancier);
    }catch(cause){setErreurEcheancier(cause instanceof Error?cause.message:"Le suivi annuel n’a pas pu être chargé.");}
    finally{setChargementEcheancier(false);}
  };
  const rechargerPaiements=async()=>{
    setVersionPaiements(null);
    try{setPaiementsDemande((await apiBackoffice.listerPaiementsReels()).filter((paiement)=>paiement.demande_reference===reference));setErreurPaiements("");}
    catch(cause){setErreurPaiements(cause instanceof Error?cause.message:"Les paiements du dossier n’ont pas pu être chargés.");}
    finally{setVersionPaiements(version);}
  };
  const confirmerPaiement=(paiement:PaiementBackoffice)=>{
    setPaiementsDemande((courants)=>[paiement,...courants.filter((item)=>item.id!==paiement.id)]);
    setVersionPaiements(version);
    setErreurPaiements("");
    setOffrePaiement(null);
    void rechargerEcheancier();
    void onActualiserDemande().catch(()=>toast.error("Le paiement est enregistré. Le dossier n’a pas pu être actualisé."));
  };
  const preparerContrat=async()=>{
    if(!offreChoisie||preparationContrat)return;
    setPreparationContrat(true);
    try{
      const contrat=await apiBackoffice.preparerContrat(reference);
      toast.success(`Le contrat ${contrat.reference} est en préparation à partir de l’offre ${contrat.offre_reference}.`);
      await Promise.all([charger(),onActualiserDemande()]);
    }catch(cause){toast.error(cause instanceof Error?cause.message:"Le contrat n’a pas pu être préparé.");}finally{setPreparationContrat(false);}
  };
  const creer=async()=>{
    setEnregistrement(true);
    try{
      const garantiesDetail=listeOffre(formulaire.garanties).map((ligne,index)=>{const [libelle,montant,capital,franchise]=ligne.split("|").map((element)=>element.trim());return {code:`manuel_${index+1}`,libelle,prime_xaf:Number(montant),capital_montant:capital||null,franchise:franchise||null};});
      await apiBackoffice.creerOffreDemande(reference,{
        compagnie_id:formulaire.compagnieId,
        prime_xaf:primeManuelleCalculee,
        duree_mois:Number(formulaire.duree),
        date_effet:formulaire.dateEffet,
        franchise_xaf:Number(formulaire.franchise||0),
        garanties:listeOffre(formulaire.garanties),
        options:listeOffre(formulaire.options),
        exclusions:listeOffre(formulaire.exclusions),
        documents_requis:listeOffre(formulaire.documents),
        recommandee:formulaire.recommandee,
        conseil:formulaire.conseil.trim(),
        tarification:{garanties_detail:garantiesDetail,accessoires_xaf:Number(formulaire.accessoires||0),fichier_asac_xaf:Number(formulaire.asac||0),carte_cemac_xaf:Number(formulaire.cemac||0),dta_xaf:Number(formulaire.dta||0),autres_frais_xaf:Number(formulaire.autres||0)},
      });
      toast.success(choixAgence?"L’offre est enregistrée pour cette souscription.":"L’offre est disponible dans l’espace client.");
      setOuvert(false);
      setFormulaire({compagnieId:"",prime:"",duree:"12",dateEffet:"",franchise:"0",garanties:"",accessoires:"0",asac:"0",cemac:"0",dta:"0",autres:"0",options:"",exclusions:"",documents:"",recommandee:true,conseil:""});
      await Promise.all([charger(),onActualiserDemande()]);
    }catch(cause){toast.error(cause instanceof Error?cause.message:"L’offre n’a pas pu être créée.");}finally{setEnregistrement(false);}
  };
  const erreurProfilAssiste=erreurProfilOffreAssistee(formulaireAssiste);
  const valeursAssiste=valeursNecessaires(formulaireAssiste.garanties,formulaireAssiste.usage);
  const reductionAssistePossible=reductionDommagesPossible(formulaireAssiste.garanties,formulaireAssiste.usage);
  const incompatibiliteCatalogue=Boolean(catalogueSelectionne&&(
    !catalogueSelectionne.categories.includes(formulaireAssiste.usage)||
    !dureesCategorie.includes(Number(formulaireAssiste.dureeMois))||
    (placesOffreAssistee[formulaireAssiste.usage]&&!placesOffreAssistee[formulaireAssiste.usage].includes(Number(formulaireAssiste.nombrePlaces)))||
    formulaireAssiste.garanties.some((code)=>!garantiesCategorie.some((garantie)=>garantie.code===code))
  ));
  const valideAssiste=Boolean(
    typeVehiculeAssiste==="voiture"&&catalogueSelectionne&&
    formulaireAssiste.possedeDta!==null&&
    catalogueSelectionne.categories.includes(formulaireAssiste.usage)&&
    dureesCategorie.includes(Number(formulaireAssiste.dureeMois))&&
    formulaireAssiste.garanties.every((code)=>garantiesCategorie.some((garantie)=>garantie.code===code))&&
    formulaireAssiste.usage&&
    (!concerneLicenceTransport(formulaireAssiste.usage)||formulaireAssiste.possedeLicenceTransport!==null)&&
    formulaireAssiste.energie&&
    Number.isInteger(Number(formulaireAssiste.puissanceFiscale))&&
    Number(formulaireAssiste.puissanceFiscale)>=1&&
    Number(formulaireAssiste.puissanceFiscale)<=99&&
    Number.isInteger(Number(formulaireAssiste.nombrePlaces))&&
    Number(formulaireAssiste.nombrePlaces)>=1&&
    (!placesOffreAssistee[formulaireAssiste.usage]||placesOffreAssistee[formulaireAssiste.usage].includes(Number(formulaireAssiste.nombrePlaces)))&&
    formulaireAssiste.zone&&
    formulaireAssiste.dureeMois&&
    dateEffetAutorisee(formulaireAssiste.dateEffet)&&
    !erreurProfilAssiste&&
    formulaireAssiste.garanties.length>=2&&
    (!valeursAssiste.neuve||Number(formulaireAssiste.valeurNeuve)>0)&&
    (!valeursAssiste.venale||Number(formulaireAssiste.valeurVenale)>0)&&
    reductionValide(formulaireAssiste.reductionDommages)
  );
  const creerAssistee=async()=>{
    if(!catalogueSelectionne||!valideAssiste||creationAssistee)return;
    const entree:OffreAssisteeCreation={
      compagnie_id:catalogueSelectionne.compagnie_id,
      sous_type_automobile:"voiture",
      possede_dta:formulaireAssiste.possedeDta===true,
      usage:formulaireAssiste.usage,
      energie:formulaireAssiste.energie as "essence"|"diesel",
      puissance_fiscale:Number(formulaireAssiste.puissanceFiscale),
      nombre_places:Number(formulaireAssiste.nombrePlaces),
      zone_circulation:formulaireAssiste.zone as "A"|"B"|"C",
      possede_remorque:formulaireAssiste.possedeRemorque,
      possede_licence_transport:concerneLicenceTransport(formulaireAssiste.usage)?formulaireAssiste.possedeLicenceTransport:null,
      duree_mois:Number(formulaireAssiste.dureeMois),
      date_effet:formulaireAssiste.dateEffet,
      conducteur:{
        categorie_professionnelle:formulaireAssiste.categorieProfession as OffreAssisteeCreation["conducteur"]["categorie_professionnelle"],
        profession:formulaireAssiste.professionAutre.trim(),
        date_naissance:formulaireAssiste.dateNaissance,
        permis_delivre_le:formulaireAssiste.permisDelivreLe,
      },
      garanties:formulaireAssiste.garanties,
      valeur_neuve:Number(formulaireAssiste.valeurNeuve)||null,
      valeur_estimee:Number(formulaireAssiste.valeurVenale)||null,
      reduction_dommages_pourcent:reductionAssistePossible?Number(formulaireAssiste.reductionDommages)||null:null,
      recommandee:formulaireAssiste.recommandee,
    };
    setCreationAssistee(true);
    try{
      const offre=await apiBackoffice.creerOffreAssistee(reference,entree);
      toast.success(`L’offre ${offre.reference} a été calculée. Vérifiez ses montants.`);
      setOffreAssisteeOuverte(false);
      setFormulaireAssiste(formulaireOffreAssisteeVide());
      formulaireAssisteInitialise.current=false;
      setCatalogueAssiste([]);
      await charger();
    }catch(cause){toast.error(cause instanceof Error?cause.message:"L’offre n’a pas pu être calculée.");}
    finally{setCreationAssistee(false);}
  };
  const lignesManuellesValides=listeOffre(formulaire.garanties).every((ligne)=>{const [libelle,montant]=ligne.split("|").map((element)=>element.trim());return Boolean(libelle)&&Number.isFinite(Number(montant))&&Number(montant)>=0;});
  const primeNetteManuelle=listeOffre(formulaire.garanties).reduce((total,ligne)=>total+Number(ligne.split("|")[1]||0),0);
  const baseTaxeManuelle=primeNetteManuelle+Number(formulaire.accessoires||0)+Number(formulaire.asac||0);
  const primeManuelleCalculee=baseTaxeManuelle+Math.round(baseTaxeManuelle*0.1925)+Number(formulaire.cemac||0)+Number(formulaire.dta||0)+Number(formulaire.autres||0);
  const valide=Boolean(formulaire.compagnieId)&&primeManuelleCalculee>=100&&dateEffetAutorisee(formulaire.dateEffet)&&listeOffre(formulaire.garanties).length>0&&lignesManuellesValides;
  const nombreAutomatiques=offres.filter((offre)=>offre.origine==="automatique").length;
  const nombreAssistees=offres.filter((offre)=>offre.origine==="assistee").length;
  const nombreManuelles=offres.length-nombreAutomatiques-nombreAssistees;

  return <>{choixAgence?<ComparateurOffresAgence offres={offres} donnees={donnees} chargement={chargement} peutCreer={peutCreer}
    actions={[
      ...(demandeAutomobileVoiture&&!demandeDelegueeAutomobile?[{cle:"generer",libelle:"Générer les offres",icone:<RefreshCcw/>,onClick:()=>void generer(),chargement:generation}]:[]),
      ...(demandeAutomobile?[{cle:"tarifaire",libelle:"Préparer avec un tarifaire",icone:<Sparkles/>,onClick:()=>void ouvrirOffreAssistee()}]:[]),
      ...(!demandeAutomobile?[{cle:"manuelle",libelle:"Ajouter manuellement",icone:<Plus/>,onClick:()=>setOuvert(true)}]:[]),
    ]}
    renduDetail={offre=>offreADetailCalcul(offre)?<DetailCalculOffre offre={offre} className="space-y-3"/>:null}
    onCompleter={ouvrirTarification} onRetenir={choixAgence}/>:<Card className="request-page-panel"><CardContent className="p-0"><div className="section-title-row"><div><p className="eyebrow">Offres calculées et manuelles</p><h2>{choixAgence?"Choisir l’offre avec le client":"Propositions au client"}</h2>{!chargement&&offres.length>0&&<p className="mt-1 text-sm text-muted-foreground">{nombreAutomatiques} automatique(s) · {nombreAssistees} assistée(s) · {nombreManuelles} manuelle(s)</p>}</div><div className="flex flex-wrap gap-2">{!choixAgence&&selectionEnvoi.length>0&&<Button size="sm" disabled={transmission} onClick={()=>void transmettre()}>{transmission?<LoaderCircle className="animate-spin"/>:<ChevronRight/>}Envoyer {selectionEnvoi.length} offre{selectionEnvoi.length>1?"s":""} au client</Button>}{peutCreer&&demandeAutomobileVoiture&&!demandeDelegueeAutomobile&&<Button size="sm" variant="outline" disabled={generation} onClick={()=>void generer()}>{generation?<LoaderCircle className="animate-spin"/>:<RefreshCcw/>}Générer les offres</Button>}{peutCreer&&demandeAutomobile&&<Button size="sm" onClick={()=>void ouvrirOffreAssistee()}><Sparkles/>Préparer avec un tarifaire</Button>}{peutCreer&&!demandeAutomobile&&<Button size="sm" variant="outline" onClick={()=>setOuvert(true)}><Plus/>Ajouter manuellement</Button>}</div></div>{!choixAgence&&offreChoisie&&<div className="m-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">Choix actuel du client</p><strong className="mt-1 block text-base">{offreChoisie.reference}</strong><span className="text-sm text-emerald-900">{money.format(offreChoisie.prime_xaf)} · {offreChoisie.assureur}</span></div>
        <div className="flex flex-wrap items-center gap-2">
          {(suiviAnnuel?.termine||(!suiviAnnuel&&paiementConfirme&&paiementConfirme.fraction_debut_mois==null))?<Badge className="bg-emerald-100 text-emerald-900"><Check className="mr-1 size-3"/>{suiviAnnuel?"Année réglée":"Paiement confirmé"}</Badge>:peutCreer&&<Button size="sm" disabled={chargementPaiements||chargementEcheancier||Boolean(erreurPaiements)||Boolean(erreurEcheancier)} onClick={()=>setOffrePaiement(offreChoisie)}>{chargementPaiements||chargementEcheancier?<LoaderCircle className="animate-spin"/>:<WalletCards/>}Enregistrer le paiement</Button>}
          {peutCreer&&statutDemande!=="police_disponible"&&statutDemande!=="finalisee"&&(statutDemande==="contrat_en_preparation"?<Badge variant="secondary">Contrat en préparation</Badge>:<Button size="sm" variant="outline" disabled={preparationContrat} onClick={()=>void preparerContrat()}>{preparationContrat&&<LoaderCircle className="animate-spin"/>}Préparer le contrat</Button>)}
        </div>
      </div>
      {suiviAnnuel&&<SuiviReglementAnnuel suivi={suiviAnnuel}/>}
      {paiementsConfirmes.length>0&&<div className="mt-3 space-y-3 border-t border-emerald-200 pt-3 text-xs text-emerald-950">{paiementsConfirmes.map((paiement)=><div key={paiement.id} className="space-y-1"><p><strong>{paiement.reference}</strong> · {money.format(paiement.montant_xaf)} · {libellesModesPaiement[paiement.mode_paiement]??paiement.operateur??"Paiement"} · {displayDate(paiement.date_paiement??paiement.confirme_le??paiement.cree_le)}</p><PeriodeReglement paiement={paiement}/>{paiement.reference_transaction&&<p>Référence du règlement : {paiement.reference_transaction}</p>}{paiement.enregistre_par_nom&&<p>Enregistré par {paiement.enregistre_par_nom}</p>}</div>)}</div>}
      {erreurEcheancier&&peutCreer&&<div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-destructive" role="alert"><span>{erreurEcheancier}</span><Button size="sm" variant="outline" disabled={chargementEcheancier} onClick={()=>void rechargerEcheancier()}>Réessayer le suivi annuel</Button></div>}
      {erreurPaiements&&peutCreer&&<div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-destructive" role="alert"><span>{erreurPaiements}</span><Button size="sm" variant="outline" disabled={chargementPaiements} onClick={()=>void rechargerPaiements()}>Réessayer</Button></div>}
    </div>}{!choixAgence&&saisieAgence&&peutCreer&&!chargement&&!chargementPaiements&&!erreurPaiements&&!paiementConfirme&&!["contrat_en_preparation","police_disponible","finalisee"].includes(statutDemande)&&<ChoixOffreAgence reference={reference} offres={offres} onSelected={async()=>{await charger();await onActualiserDemande();}}/>}{chargement?<div className="dashboard-skeleton" aria-label="Chargement des offres"><div className="skeleton skeleton--panel"/></div>:offres.length?<div className="space-y-4 p-4">{offres.map((offre)=><div key={offre.id}><CarteOffreDemande offre={offre} enAgence={Boolean(choixAgence)} peutTransmettre={peutCreer&&!choixAgence} selectionneePourEnvoi={selectionEnvoi.includes(offre.id)} onSelectionEnvoi={modifierSelectionEnvoi} onCompleter={ouvrirTarification}/></div>)}</div>:<div className="request-claim"><div><strong>Aucune offre disponible.</strong><span>{demandeAutomobileVoiture?"Générez une proposition automatique ou préparez une offre à partir du tarifaire de la compagnie.":"Ajoutez une proposition adaptée à la demande du client."}</span></div></div>}
    {offrePaiement&&<DialoguePaiementManuel key={offrePaiement.id} demandeReference={reference} offre={offrePaiement} suivi={suiviAnnuel} onFermer={()=>setOffrePaiement(null)} onConfirme={confirmerPaiement}/>}
    <Dialog open={offreAssisteeOuverte} onOpenChange={setOffreAssisteeOuverte}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Préparer une offre avec un tarifaire</DialogTitle>
          <DialogDescription>Choisissez la compagnie et les garanties. Tous les prix, frais et taxes sont imposés par le tarifaire et calculés par le serveur.</DialogDescription>
        </DialogHeader>
        {!typeVehiculeDossier&&<div className="grid gap-2"><Label htmlFor="offre-assistee-type-vehicule">Type de véhicule *</Label><select id="offre-assistee-type-vehicule" className="agency-select" required disabled={creationAssistee} value={typeVehiculeChoisi} onChange={e=>setTypeVehiculeChoisi(e.target.value as typeof typeVehiculeChoisi)}><option value="">Sélectionner le type de véhicule</option><option value="voiture">Voiture</option><option value="moto_deux_trois_roues">Moto, deux ou trois roues</option></select></div>}
        {!typeVehiculeAssiste?<p className="rounded-xl border bg-slate-50 p-4 text-sm">Précisez le type de véhicule pour afficher le tarifaire correspondant.</p>:typeVehiculeAssiste==="moto_deux_trois_roues"?<p role="status" className="rounded-xl border bg-slate-50 p-4 text-sm">Aucun tarifaire moto exploitable n’est chargé pour ce parcours. L’offre pourra être calculée dès que le tarifaire de la compagnie sera disponible.</p>:chargementCatalogue?<div className="grid min-h-40 place-items-center text-sm text-muted-foreground"><LoaderCircle className="animate-spin"/>Chargement du tarifaire…</div>:erreurCatalogueAssiste?<div role="alert" className="grid gap-3 rounded-xl border p-4 text-sm"><p>{erreurCatalogueAssiste}</p><Button variant="outline" onClick={()=>void ouvrirOffreAssistee()}>Réessayer le chargement du tarifaire</Button></div>:catalogueAssiste.length===0?<div className="rounded-xl border bg-slate-50 p-4 text-sm"><strong className="block">Aucun tarifaire automobile actif</strong><span>Activez le tarifaire d’une compagnie pour préparer cette offre.</span></div>:<div className="grid gap-4 sm:grid-cols-2">
          <label><Label>Assureur</Label><Select value={formulaireAssiste.compagnieId} onValueChange={(valeur)=>{const catalogue=catalogueAssiste.find((item)=>item.compagnie_id===valeur);if(catalogue)appliquerCatalogue(catalogue);}}><SelectTrigger className="w-full"><SelectValue placeholder="Sélectionner"/></SelectTrigger><SelectContent>{catalogueAssiste.map((catalogue)=><SelectItem key={catalogue.compagnie_id} value={catalogue.compagnie_id}>{catalogue.compagnie_nom}</SelectItem>)}</SelectContent></Select>{catalogueSelectionne&&<small className="mt-1 block text-xs text-muted-foreground">Barème utilisé : {catalogueSelectionne.bareme_code}</small>}</label>
          <label><Label>Catégorie du véhicule</Label><Select value={formulaireAssiste.usage} onValueChange={modifierUsageAssiste}><SelectTrigger className="w-full"><SelectValue placeholder="Sélectionner"/></SelectTrigger><SelectContent>{catalogueSelectionne?.categories.map((categorie)=><SelectItem key={categorie} value={categorie}>{libellesCategoriesOffreAssistee[categorie]??categorie}</SelectItem>)}</SelectContent></Select></label>
          <label><Label>Énergie</Label><Select value={formulaireAssiste.energie} onValueChange={(valeur)=>modifierAssiste("energie",valeur as "essence"|"diesel")}><SelectTrigger className="w-full"><SelectValue placeholder="Sélectionner"/></SelectTrigger><SelectContent><SelectItem value="essence">Essence</SelectItem><SelectItem value="diesel">Diesel</SelectItem></SelectContent></Select></label>
          <label><Label>Puissance fiscale (CV)</Label><Input type="number" min="1" max="99" step="1" value={formulaireAssiste.puissanceFiscale} onChange={(event)=>modifierAssiste("puissanceFiscale",event.target.value)}/></label>
          <label><Label>Nombre total de places</Label>{placesOffreAssistee[formulaireAssiste.usage]?<Select value={formulaireAssiste.nombrePlaces} onValueChange={(valeur)=>modifierAssiste("nombrePlaces",valeur)}><SelectTrigger className="w-full"><SelectValue placeholder="Sélectionner"/></SelectTrigger><SelectContent>{placesOffreAssistee[formulaireAssiste.usage].map((nombre)=><SelectItem key={nombre} value={String(nombre)}>{nombre} places, conducteur compris</SelectItem>)}</SelectContent></Select>:<Input type="number" min="1" max="100" step="1" value={formulaireAssiste.nombrePlaces} onChange={(event)=>modifierAssiste("nombrePlaces",event.target.value)}/>}</label>
          <label><Label>Zone de circulation</Label><Select value={formulaireAssiste.zone} onValueChange={(valeur)=>modifierAssiste("zone",valeur as "A"|"B"|"C")}><SelectTrigger className="w-full"><SelectValue placeholder="Sélectionner"/></SelectTrigger><SelectContent><SelectItem value="A">Zone A</SelectItem><SelectItem value="B">Zone B</SelectItem><SelectItem value="C">Zone C</SelectItem></SelectContent></Select></label>
          {concerneLicenceTransport(formulaireAssiste.usage)&&<div className="space-y-2 sm:col-span-2"><ChoixOuiNon id="offre-assistee-licence-transport" libelle="Le véhicule possède-t-il une licence de transport (LT) ?" valeur={formulaireAssiste.possedeLicenceTransport} disabled={creationAssistee} onChange={valeur=>modifierAssiste("possedeLicenceTransport",valeur)}/><p className="text-xs text-muted-foreground">Sans licence de transport, le tarif général de la DTA s’applique si elle n’est pas encore payée.</p></div>}
          <div className="sm:col-span-2"><ChoixOuiNon id="offre-assistee-dta" libelle="Le souscripteur a une vignette ?" valeur={formulaireAssiste.possedeDta} disabled={creationAssistee} onChange={valeur=>modifierAssiste("possedeDta",valeur)}/></div>
          {dtaAssistee!==undefined&&<p className="rounded-lg bg-slate-50 p-3 text-sm sm:col-span-2" role="status">DTA à ajouter : <strong>{money.format(dtaAssistee)}</strong>. {formulaireAssiste.possedeDta?"Le souscripteur a déjà sa vignette.":concerneLicenceTransport(formulaireAssiste.usage)&&formulaireAssiste.possedeLicenceTransport?"Tarif avec LT.":"Tarif général."}</p>}
          <label><Label>Remorque</Label><Select value={formulaireAssiste.possedeRemorque?"oui":"non"} onValueChange={(valeur)=>modifierAssiste("possedeRemorque",valeur==="oui")}><SelectTrigger className="w-full"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="non">Sans remorque</SelectItem><SelectItem value="oui">Avec remorque</SelectItem></SelectContent></Select></label>
          <label><Label>Durée</Label><Select value={formulaireAssiste.dureeMois} onValueChange={(valeur)=>modifierAssiste("dureeMois",valeur)}><SelectTrigger className="w-full"><SelectValue placeholder="Sélectionner"/></SelectTrigger><SelectContent>{dureesCategorie.map((duree)=><SelectItem key={duree} value={String(duree)}>{duree} mois</SelectItem>)}</SelectContent></Select></label>
          <label><Label>Date d’effet</Label><ChampDate min={dateCouranteCameroun()} value={formulaireAssiste.dateEffet} onChange={(valeur) => modifierAssiste("dateEffet",valeur)}/></label>
          <label><Label>Date d’échéance</Label><ChampDate readOnly value={dateEcheanceAssurance(formulaireAssiste.dateEffet,Number(formulaireAssiste.dureeMois))} onChange={()=>undefined}/><small className="text-xs text-muted-foreground">Calculée automatiquement, dernier jour couvert inclus.</small></label>
          {incompatibiliteCatalogue&&<p role="alert" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900 sm:col-span-2">La catégorie, la durée ou certaines garanties de cette demande ne sont pas disponibles dans ce tarifaire. Sélectionnez une compagnie compatible ou ajustez explicitement les critères de l’offre.</p>}
          <fieldset className="min-w-0 space-y-3 rounded-xl border bg-slate-50/60 p-4 sm:col-span-2">
            <legend className="px-1 text-sm font-semibold">Chauffeur</legend>
            <p id="offre-assistee-profil-aide" className="text-xs text-muted-foreground">Ces informations sont nécessaires pour appliquer les règles du tarifaire à la date d’effet. Vérifiez les données reprises du dossier.</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid min-w-0 gap-2 sm:col-span-2"><Label htmlFor="offre-assistee-profession">Métier du conducteur habituel *</Label><MetierSelect id="offre-assistee-profession" value={formulaireAssiste.professionAutre} onChange={metier => setFormulaireAssiste(courant => ({...courant,categorieProfession:metier.categorie,professionAutre:metier.libelle}))} required disabled={creationAssistee} describedBy="offre-assistee-profil-aide"/></div>
              <div className="grid gap-2"><Label htmlFor="offre-assistee-naissance">Date de naissance *</Label><ChampDate id="offre-assistee-naissance" max={dateLocaleCourante()} required value={formulaireAssiste.dateNaissance} onChange={(valeur) => modifierAssiste("dateNaissance",valeur)}/></div>
              <div className="grid gap-2"><Label htmlFor="offre-assistee-permis">Date d’obtention initiale du permis *</Label><ChampDate id="offre-assistee-permis" max={formulaireAssiste.dateEffet&&formulaireAssiste.dateEffet<dateLocaleCourante()?formulaireAssiste.dateEffet:dateLocaleCourante()} required value={formulaireAssiste.permisDelivreLe} onChange={(valeur) => modifierAssiste("permisDelivreLe",valeur)}/></div>
            </div>
            {erreurProfilAssiste&&<p className="text-xs text-amber-800" role="status">{erreurProfilAssiste}</p>}
          </fieldset>
          <fieldset className="space-y-2 sm:col-span-2"><Label>Garanties</Label><div className="grid gap-2 sm:grid-cols-2">{garantiesCategorie.map((garantie)=><label className="flex cursor-pointer items-center gap-3 rounded-lg border bg-white p-3 text-sm" key={garantie.code}><input type="checkbox" checked={formulaireAssiste.garanties.includes(garantie.code)} disabled={garantie.obligatoire||(garantie.code===BRIS_GLACES_TOUS_RISQUES&&brisGlacesVerrouille(formulaireAssiste.garanties))} onChange={()=>basculerGarantieAssistee(garantie.code,garantie.obligatoire)}/><span><strong className="block">{garantie.libelle}</strong>{garantie.obligatoire&&<small className="text-muted-foreground">Obligatoire</small>}{garantie.code===BRIS_GLACES_TOUS_RISQUES&&<small className="text-muted-foreground">Inclus avec « Dommages tous accidents »</small>}</span></label>)}</div></fieldset>
          {valeursAssiste.neuve&&<div className="grid gap-2"><Label htmlFor="offre-assistee-valeur-neuve">Valeur neuve du véhicule (FCFA) *</Label><Input id="offre-assistee-valeur-neuve" type="number" min={1} max={VALEUR_VEHICULE_MAXIMALE} required value={formulaireAssiste.valeurNeuve} onChange={(event)=>modifierAssiste("valeurNeuve",event.target.value)}/></div>}
          {valeursAssiste.venale&&<div className="grid gap-2"><Label htmlFor="offre-assistee-valeur-venale">Valeur vénale du véhicule (FCFA) *</Label><Input id="offre-assistee-valeur-venale" type="number" min={1} max={VALEUR_VEHICULE_MAXIMALE} required value={formulaireAssiste.valeurVenale} onChange={(event)=>modifierAssiste("valeurVenale",event.target.value)}/></div>}
          {reductionAssistePossible&&<div className="grid gap-2"><Label htmlFor="offre-assistee-reduction">Réduction sur les garanties dommages (%)</Label><Input id="offre-assistee-reduction" type="number" min={0} max={REDUCTION_DOMMAGES_MAXIMALE} step={0.01} placeholder="Aucune" value={formulaireAssiste.reductionDommages} onChange={(event)=>modifierAssiste("reductionDommages",event.target.value)}/><small className="text-muted-foreground">Maximum {REDUCTION_DOMMAGES_MAXIMALE} %.</small></div>}
          <label className="flex items-center gap-3 rounded-lg border p-3 sm:col-span-2"><input type="checkbox" checked={formulaireAssiste.recommandee} onChange={(event)=>modifierAssiste("recommandee",event.target.checked)}/><span>Recommander cette offre au client</span></label>
          <div className="rounded-xl border border-blue-100 bg-blue-50 p-3 text-sm text-blue-950 sm:col-span-2"><strong>Montants verrouillés :</strong> garanties, prime nette, accessoires, fichier ASAC, taxe, carte CEMAC et total TTC seront lus dans le tarifaire sélectionné. Aucun de ces montants n’est modifiable ici.</div>
        </div>}
        <DialogFooter><Button variant="outline" onClick={()=>setOffreAssisteeOuverte(false)}>Annuler</Button><Button disabled={!valideAssiste||creationAssistee||chargementCatalogue} onClick={()=>void creerAssistee()}>{creationAssistee?<LoaderCircle className="animate-spin"/>:<Sparkles/>}Calculer l’offre</Button></DialogFooter>
      </DialogContent>
    </Dialog>
    <Dialog open={ouvert&&!demandeAutomobile} onOpenChange={setOuvert}><DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl"><DialogHeader><DialogTitle>Ajouter une offre réelle</DialogTitle><DialogDescription>Renseignez chaque garantie et sa prime. Le serveur calcule automatiquement la taxe de 19,25 % et le total TTC.</DialogDescription></DialogHeader><div className="grid gap-4 sm:grid-cols-2"><label><Label>Assureur</Label><Select value={formulaire.compagnieId} onValueChange={(valeur)=>modifier("compagnieId",valeur)}><SelectTrigger className="w-full"><SelectValue placeholder="Choisir un assureur"/></SelectTrigger><SelectContent>{compagnies.map((compagnie)=><SelectItem key={compagnie.id} value={compagnie.id}>{compagnie.nom}</SelectItem>)}</SelectContent></Select></label><label><Label>Durée (mois)</Label><Input type="number" min="1" max="120" value={formulaire.duree} onChange={(event)=>modifier("duree",event.target.value)}/></label><label><Label>Date d’effet</Label><ChampDate min={dateCouranteCameroun()} value={formulaire.dateEffet} onChange={(valeur) => modifier("dateEffet",valeur)}/></label><label><Label>Date d’échéance</Label><ChampDate readOnly value={dateEcheanceAssurance(formulaire.dateEffet,Number(formulaire.duree))} onChange={()=>undefined}/><small className="text-xs text-muted-foreground">Calculée automatiquement, dernier jour couvert inclus.</small></label><label className="flex items-center gap-3 self-end rounded-lg border p-3"><input type="checkbox" checked={formulaire.recommandee} onChange={(event)=>modifier("recommandee",event.target.checked)}/><span>Recommander cette offre au client</span></label><label className="sm:col-span-2"><Label>Garanties — libellé | prime | capital | franchise</Label><Textarea rows={5} value={formulaire.garanties} onChange={(event)=>modifier("garanties",event.target.value)} placeholder={"Responsabilité civile | 85000 | Illimité | Néant\nDéfense et recours | 2000 | 5 000 000 FCFA | Néant"}/><small className="mt-1 block text-xs text-muted-foreground">Une garantie par ligne. Le montant après le premier « | » compose la prime nette.</small></label><label><Label>Accessoires (FCFA)</Label><Input type="number" min="0" value={formulaire.accessoires} onChange={(event)=>modifier("accessoires",event.target.value)}/></label><label><Label>Fichier ASAC (FCFA)</Label><Input type="number" min="0" value={formulaire.asac} onChange={(event)=>modifier("asac",event.target.value)}/></label><label><Label>Carte CEMAC (FCFA)</Label><Input type="number" min="0" value={formulaire.cemac} onChange={(event)=>modifier("cemac",event.target.value)}/></label><label><Label>DTA (FCFA)</Label><Input type="number" min="0" value={formulaire.dta} onChange={(event)=>modifier("dta",event.target.value)}/></label><label><Label>Autres frais (FCFA)</Label><Input type="number" min="0" value={formulaire.autres} onChange={(event)=>modifier("autres",event.target.value)}/></label><div className="rounded-lg border bg-slate-50 p-3"><span className="block text-xs text-muted-foreground">Total TTC calculé</span><strong className="text-lg">{money.format(primeManuelleCalculee)}</strong></div><label><Label>Options</Label><Textarea rows={3} value={formulaire.options} onChange={(event)=>modifier("options",event.target.value)}/></label><label><Label>Exclusions principales</Label><Textarea rows={3} value={formulaire.exclusions} onChange={(event)=>modifier("exclusions",event.target.value)}/></label><label className="sm:col-span-2"><Label>Documents requis</Label><Textarea rows={2} value={formulaire.documents} onChange={(event)=>modifier("documents",event.target.value)} placeholder="Une pièce par ligne"/></label><label className="sm:col-span-2"><Label>Conseil au client</Label><Textarea rows={3} value={formulaire.conseil} onChange={(event)=>modifier("conseil",event.target.value)}/></label></div><DialogFooter><Button variant="outline" onClick={()=>setOuvert(false)}>Annuler</Button><Button disabled={!valide||enregistrement} onClick={()=>void creer()}>{enregistrement&&<LoaderCircle className="animate-spin"/>}Publier l’offre</Button></DialogFooter></DialogContent></Dialog>
    <Dialog open={Boolean(offreACompleter)} onOpenChange={(ouvertCalcul)=>{if(!ouvertCalcul)setOffreACompleter(null);}}><DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-4xl"><DialogHeader><DialogTitle>Compléter la tarification {offreACompleter?.reference}</DialogTitle><DialogDescription>Contrôlez les montants proposés par le barème Royal Onyx et complétez les lignes manquantes. Le total TTC est recalculé côté serveur.</DialogDescription></DialogHeader><div className="space-y-3">{lignesTarification.map((ligne,index)=><div className="grid gap-3 rounded-xl border p-3 sm:grid-cols-[minmax(0,1.6fr)_minmax(120px,.7fr)_minmax(0,1fr)_minmax(0,1fr)]" key={`${ligne.code??ligne.libelle}-${index}`}><label><Label>Garantie</Label><Input value={ligne.libelle} onChange={(event)=>setLignesTarification((courantes)=>courantes.map((item,position)=>position===index?{...item,libelle:event.target.value}:item))}/></label><label><Label>Prime (FCFA)</Label><Input type="number" min="0" value={ligne.prime_xaf} onChange={(event)=>setLignesTarification((courantes)=>courantes.map((item,position)=>position===index?{...item,prime_xaf:Number(event.target.value||0)}:item))}/></label><label><Label>Capital</Label><Input value={ligne.capital_montant??""} onChange={(event)=>setLignesTarification((courantes)=>courantes.map((item,position)=>position===index?{...item,capital_montant:event.target.value||null}:item))}/></label><label><Label>Franchise</Label><Input value={ligne.franchise??""} onChange={(event)=>setLignesTarification((courantes)=>courantes.map((item,position)=>position===index?{...item,franchise:event.target.value||null}:item))}/></label></div>)}</div><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">{([['accessoires','Accessoires'],['asac','Fichier ASAC'],['cemac','Carte CEMAC'],['dta','DTA'],['autres','Autres frais']] as const).map(([cle,libelle])=><label key={cle}><Label>{libelle}</Label><Input type="number" min="0" value={fraisTarification[cle]} onChange={(event)=>setFraisTarification((courants)=>({...courants,[cle]:event.target.value}))}/></label>)}</div><div className="rounded-xl border bg-slate-50 p-4 text-sm"><strong>Règle appliquée :</strong> prime nette = somme des garanties; base taxable = prime nette + accessoires + fichier ASAC; taxe = 19,25 % de cette base; total TTC = base + taxe + carte CEMAC + DTA + autres frais.</div><DialogFooter><Button variant="outline" onClick={()=>setOffreACompleter(null)}>Annuler</Button><Button disabled={finalisation||lignesTarification.length===0||lignesTarification.some((ligne)=>!ligne.libelle.trim()||ligne.prime_xaf<0)} onClick={()=>void finaliserTarification()}>{finalisation&&<LoaderCircle className="animate-spin"/>}Enregistrer le calcul</Button></DialogFooter></DialogContent></Dialog>
  </CardContent></Card>}{!choixAgence&&<PrevenirClientWhatsApp reference={reference} client={client} gestionnaire={gestionnaire} peutPrevenir={peutCreer} propositionsDisponibles={offres.some((offre)=>offre.transmise)} policeDisponible={statutDemande==="police_disponible"||statutDemande==="finalisee"}/>}</>;
}

function DiscussionDemandePanel({ reference, peutRepondre }: { reference:string; peutRepondre:boolean }) {
  const [messages,setMessages]=useState<MessageConversationBackoffice[]>([]);
  const [contenu,setContenu]=useState("");
  const [chargement,setChargement]=useState(true);
  const [envoi,setEnvoi]=useState(false);
  const [erreur,setErreur]=useState("");
  const finRef=useRef<HTMLDivElement>(null);
  useEffect(()=>{let actif=true;apiBackoffice.listerMessagesDemande(reference).then((liste)=>{if(actif){setMessages(liste);setErreur("");}}).catch((cause)=>{if(actif)setErreur(cause instanceof Error?cause.message:"La discussion n’a pas pu être chargée.");}).finally(()=>{if(actif)setChargement(false);});const flux=apiBackoffice.creerFluxMessages();const recevoir=(evenement:Event)=>{try{const donnees=JSON.parse((evenement as MessageEvent<string>).data) as {demande_reference?:string};if(donnees.demande_reference===reference)void apiBackoffice.listerMessagesDemande(reference).then((liste)=>{if(actif){setMessages(liste);setErreur("");}}).catch(()=>undefined);}catch{}};flux.addEventListener("message",recevoir);return()=>{actif=false;flux.removeEventListener("message",recevoir);flux.close();};},[reference]);
  useEffect(()=>{finRef.current?.scrollIntoView({behavior:"smooth",block:"end"});},[messages]);
  const envoyer=async()=>{const texte=contenu.trim();if(!texte||envoi)return;setEnvoi(true);setErreur("");try{const message=await apiBackoffice.envoyerMessageDemande(reference,texte);setMessages((courants)=>courants.some((item)=>item.id===message.id)?courants:[...courants,message]);setContenu("");}catch(cause){setErreur(cause instanceof Error?cause.message:"Le message n’a pas pu être envoyé.");}finally{setEnvoi(false);}};
  return <Card className="request-page-panel"><CardContent className="p-0"><div className="section-title-row"><div><p className="eyebrow">Échange en temps réel</p><h2>Discussion avec le client</h2></div><span className="grid size-10 place-items-center rounded-xl bg-blue-50 text-blue-700"><MessageCircle/></span></div><div className="mx-4 mb-3 h-[360px] overflow-y-auto rounded-xl border bg-slate-50 p-3">{chargement?<div className="grid h-full place-items-center text-sm text-muted-foreground"><LoaderCircle className="animate-spin"/>Chargement…</div>:messages.length?<div className="grid gap-3">{messages.map((message)=>{const courtier=message.type_auteur==="courtier";return <div className={`flex ${courtier?"justify-end":"justify-start"}`} key={message.id}><div className={`max-w-[82%] rounded-2xl px-3 py-2 text-sm shadow-sm ${courtier?"rounded-br-md bg-primary text-primary-foreground":"rounded-bl-md border bg-white"}`}><strong className="block text-[11px] opacity-75">{courtier?"Vous":message.auteur_nom}</strong><p className="mt-1 whitespace-pre-wrap leading-5">{message.contenu}</p><small className="mt-1 block text-right text-[10px] opacity-60">{new Date(message.cree_le).toLocaleString("fr-FR",{day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit"})}</small></div></div>;})}<div ref={finRef}/></div>:<div className="grid h-full place-items-center text-center text-sm text-muted-foreground"><div><MessageCircle className="mx-auto mb-2"/><strong className="block text-foreground">Aucun message</strong><span>La conversation commencera ici.</span></div></div>}</div>{erreur&&<p className="mx-4 mb-3 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{erreur}</p>}{peutRepondre?<div className="flex items-end gap-2 px-4 pb-4"><Textarea className="min-h-11 max-h-28 flex-1 resize-y" rows={1} maxLength={4000} value={contenu} onChange={(event)=>setContenu(event.target.value)} onKeyDown={(event)=>{if(event.key==="Enter"&&!event.shiftKey){event.preventDefault();void envoyer();}}} placeholder="Répondre au client…"/><Button size="icon" className="size-11 shrink-0" disabled={!contenu.trim()||envoi} onClick={()=>void envoyer()} aria-label="Envoyer le message">{envoi?<LoaderCircle className="animate-spin"/>:<Send/>}</Button></div>:<p className="px-4 pb-4 text-sm text-muted-foreground">Prenez cette demande en charge pour répondre au client.</p>}</CardContent></Card>;
}

function RequestDetailView({ reference, version, utilisateur, onBack, enAgence=false }: { reference:string; version:number; utilisateur:UtilisateurBackoffice; onBack:()=>void; enAgence?:boolean }) {
  const [detail,setDetail]=useState<DetailDemandeClient|null>(null);
  const [chargement,setChargement]=useState(true);
  const [erreur,setErreur]=useState("");
  const [actionEnCours,setActionEnCours]=useState<string|null>(null);
  const [intervenants,setIntervenants]=useState<IntervenantDemande[]>([]);
  const [responsableCible,setResponsableCible]=useState("");
  const [motifReaffectation,setMotifReaffectation]=useState("");
  const estGestionnaire=utilisateur.role==="admin"||utilisateur.role==="super_admin";
  const estResponsable=detail?.responsable?.id===utilisateur.id;
  const peutTraiter=Boolean(estResponsable);

  useEffect(()=>{let actif=true;apiBackoffice.obtenirDemande(reference).then((demande)=>{if(!actif)return;setErreur("");setDetail(demande);setResponsableCible(demande.responsable?.id??"");}).catch((cause)=>{if(!actif)return;const message=cause instanceof Error?cause.message:"Impossible d’ouvrir la demande.";setErreur(message);toast.error(message);}).finally(()=>{if(actif)setChargement(false);});return()=>{actif=false};},[reference,version]);
  useEffect(()=>{if(!estGestionnaire)return;let actif=true;apiBackoffice.listerIntervenantsDemandes().then((liste)=>{if(actif)setIntervenants(liste);}).catch(()=>undefined);return()=>{actif=false};},[estGestionnaire]);

  const appliquer=(demande:DetailDemandeClient)=>{setDetail(demande);setResponsableCible(demande.responsable?.id??"");setMotifReaffectation("");};
  const executer=async(action:string,operation:()=>Promise<DetailDemandeClient>,message:string)=>{setActionEnCours(action);try{appliquer(await operation());toast.success(message);}catch(cause){toast.error(cause instanceof Error?cause.message:"Opération impossible.");try{appliquer(await apiBackoffice.obtenirDemande(reference));}catch{}}finally{setActionEnCours(null);}};
  const prendreEnCharge=()=>executer("prise",()=>apiBackoffice.prendreEnChargeDemande(reference),"La demande vous est maintenant affectée.");
  const liberer=()=>executer("liberation",()=>apiBackoffice.libererDemande(reference),"La demande est retournée dans la file commune.");
  const reaffecter=()=>responsableCible?executer("reaffectation",()=>apiBackoffice.reaffecterDemande(reference,responsableCible,motifReaffectation),"La demande a été réaffectée."):Promise.resolve();

  return <div className="request-page">
    <button type="button" className="request-page-back" onClick={onBack}><ArrowLeft/>{enAgence?"Retour aux souscriptions en agence":"Retour aux demandes"}</button>
    {chargement&&!detail?<div className="loading-state request-page-loading"><LoaderCircle className="animate-spin"/>Chargement du dossier…</div>:erreur&&!detail?<div className="request-page-error"><TriangleAlert/><div><strong>Le dossier n’a pas pu être chargé</strong><span>{erreur}</span></div><Button variant="outline" onClick={onBack}>Revenir à la liste</Button></div>:detail&&<>
      {detail.saisie_backoffice&&<p className="rounded-xl border bg-blue-50 p-3 text-sm">Origine : backoffice · Apporteur : {String(detail.saisie_backoffice.apporteur_libelle??"Affaire directe")}</p>}
      <header className="request-page-header"><div><p className="eyebrow">{enAgence?"Dossier de souscription en agence":"Dossier client"}</p><h1>{detail.reference}</h1><p>{detail.client.nom_complet} · {enAgence?"créé le":"reçu le"} {new Date(detail.cree_le).toLocaleString("fr-FR",{dateStyle:"long",timeStyle:"short"})}</p></div><div className="request-page-badges"><Badge variant="secondary">{libelleProduitDemande(detail)}</Badge><StatusBadge value={libellesStatutsDemandes[detail.statut]}/></div></header>
      {!peutTraiter&&<div className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950"><LockKeyhole className="shrink-0"/><span>{detail.responsable?`Seul ${detail.responsable.nom_complet}, responsable de ce dossier, peut le traiter.`:"Vous devez prendre cette demande en charge avant de valider ses documents, préparer des offres ou répondre au client."}</span></div>}
      <div className="request-page-grid"><main className="request-page-main"><FicheDemandeClient demande={detail} peutDeciderDocuments={peutTraiter} onActualiser={async()=>appliquer(await apiBackoffice.obtenirDemande(reference))}/><DiscussionDemandePanel reference={reference} peutRepondre={peutTraiter}/></main><aside className="request-page-aside">
        <Card className="request-page-panel"><CardContent className="p-0"><p className="eyebrow">Prise en charge</p>{detail.responsable?<><div className="request-owner"><div><span>Responsable actuel</span><strong>{estResponsable?"Vous":detail.responsable.nom_complet}</strong><small>{detail.prise_en_charge_le&&`Depuis le ${new Date(detail.prise_en_charge_le).toLocaleString("fr-FR",{dateStyle:"medium",timeStyle:"short"})}`}</small></div>{estGestionnaire&&<Button variant="outline" disabled={Boolean(actionEnCours)} onClick={()=>void liberer()}>{actionEnCours==="liberation"&&<LoaderCircle className="animate-spin"/>}Libérer</Button>}</div>{estResponsable&&!estGestionnaire&&<p className="request-lock-note"><LockKeyhole/>Cette prise en charge est définitive. Seul un administrateur peut libérer ou réaffecter la demande.</p>}</>:<div className="request-claim"><div><strong>Cette demande est dans la file commune.</strong><span>Le premier utilisateur qui la prend devient définitivement son responsable.</span></div><Button disabled={Boolean(actionEnCours)} onClick={()=>void prendreEnCharge()}>{actionEnCours==="prise"&&<LoaderCircle className="animate-spin"/>}Prendre en charge</Button></div>}{detail.responsable&&estGestionnaire&&<div className="request-reassign"><Label>Réaffectation exceptionnelle</Label><Select value={responsableCible} onValueChange={setResponsableCible}><SelectTrigger className="w-full"><SelectValue placeholder="Choisir un responsable"/></SelectTrigger><SelectContent>{intervenants.map((intervenant)=><SelectItem key={intervenant.id} value={intervenant.id}>{intervenant.nom_complet} · {libellesRoles[intervenant.role]}</SelectItem>)}</SelectContent></Select><Textarea value={motifReaffectation} onChange={(event)=>setMotifReaffectation(event.target.value)} placeholder="Motif obligatoire de la réaffectation"/><Button disabled={!responsableCible||responsableCible===detail.responsable.id||motifReaffectation.trim().length<3||Boolean(actionEnCours)} onClick={()=>void reaffecter()}>{actionEnCours==="reaffectation"&&<LoaderCircle className="animate-spin"/>}Réaffecter</Button></div>}</CardContent></Card>
        <OffresDemandePanel key={reference} saisieAgence={detail.saisie_backoffice?.origine==="backoffice"} reference={reference} client={detail.client} gestionnaire={utilisateur.nom_complet} statutDemande={detail.statut} modePreparation={detail.mode_preparation} produit={detail.produit} sousType={detail.sous_type} conducteur={objetDemande(detail.donnees.conducteur)} donnees={detail.donnees} version={version} peutCreer={peutTraiter} onActualiserDemande={async()=>appliquer(await apiBackoffice.obtenirDemande(reference))}/>
        <Card className="request-page-panel"><CardContent className="p-0"><p className="eyebrow">Avancement automatique</p><ParcoursDemande statut={detail.statut} enAgence={enAgence}/></CardContent></Card>
      </aside></div>
    </>}
  </div>;
}

function DashboardView({ utilisateur, version, goTo, onOpenRequest }: { utilisateur: UtilisateurBackoffice; version: number; goTo: (id: ModuleId) => void; onOpenRequest: (reference: string) => void }) {
  const [donnees,setDonnees]=useState<TableauDeBordBackoffice|null>(null);
  const [erreur,setErreur]=useState("");
  useEffect(()=>{let actif=true;apiBackoffice.obtenirTableauDeBord().then((resultat)=>{if(actif){setDonnees(resultat);setErreur("");}}).catch((cause)=>{if(actif)setErreur(cause instanceof Error?cause.message:"Impossible de charger le tableau de bord.");});return()=>{actif=false};},[version]);
  if(!donnees&&!erreur)return <div className="dashboard-skeleton" aria-label="Chargement du tableau de bord"><div className="skeleton skeleton--heading"/><div className="stat-grid">{[0,1,2,3].map((item)=><div className="skeleton skeleton--stat" key={item}/>)}</div><div className="dashboard-grid dashboard-grid--charts"><div className="skeleton skeleton--panel"/><div className="skeleton skeleton--panel"/></div></div>;
  if(!donnees)return <div className="request-page-error"><TriangleAlert/><div><strong>Le tableau de bord n’a pas pu être chargé</strong><span>{erreur}</span></div><Button variant="outline" onClick={()=>window.location.reload()}>Réessayer</Button></div>;
  const indicateurs=donnees.indicateurs;
  const evolution=donnees.evolution_mensuelle.map((element)=>({...element,mois:new Intl.DateTimeFormat("fr-FR",{month:"short"}).format(new Date(`${element.mois}-01T12:00:00`))}));
  const totalPriorites=indicateurs.demandes_non_affectees+indicateurs.sinistres_non_affectes;
  const stats=[
    {label:"Clients actifs",value:indicateurs.clients_actifs,note:`${indicateurs.nouveaux_clients_mois} nouveau(x) ce mois`,icon:Users,tone:"blue"},
    {label:"Demandes en cours",value:indicateurs.demandes_en_cours,note:`${indicateurs.demandes_non_affectees} dans la file commune`,icon:Inbox,tone:"violet"},
    {label:"Sinistres ouverts",value:indicateurs.sinistres_ouverts,note:`${indicateurs.sinistres_non_affectes} dans la file commune`,icon:TriangleAlert,tone:"cyan"},
    {label:"Dossiers non affectés",value:indicateurs.demandes_non_affectees+indicateurs.sinistres_non_affectes,note:"À prendre en charge",icon:ClipboardCheck,tone:"green"},
  ];
  const priorites=[
    {label:"Nouvelles demandes",count:donnees.demandes_nouvelles,icon:Inbox,target:"requests" as ModuleId},
    {label:"Demandes sans responsable",count:indicateurs.demandes_non_affectees,icon:BriefcaseBusiness,target:"requests" as ModuleId},
    {label:"Sinistres déclarés",count:donnees.sinistres_declares,icon:TriangleAlert,target:"claims" as ModuleId},
    {label:"Sinistres sans responsable",count:indicateurs.sinistres_non_affectes,icon:ShieldCheck,target:"claims" as ModuleId},
  ];
  return <>
    <PageHeading eyebrow={new Intl.DateTimeFormat("fr-FR",{dateStyle:"full"}).format(new Date())} title={`Bonjour ${utilisateur.nom_complet.split(" ")[0]}, voici l’essentiel.`} subtitle="Ces indicateurs proviennent directement des comptes clients, demandes et sinistres enregistrés." action={<div className="period-pill">Données en direct</div>}/>
    {erreur&&<div className="dashboard-warning"><TriangleAlert/>La dernière actualisation a échoué. Les données précédentes restent affichées.</div>}
    <section className="stat-grid" aria-label="Indicateurs clés">{stats.map((stat)=><Card key={stat.label} className="stat-card"><CardContent className="p-0"><div className={`stat-icon stat-icon--${stat.tone}`}><stat.icon/></div><p>{stat.label}</p><strong>{stat.value}</strong><span>{stat.note}</span></CardContent></Card>)}</section>
    <UnassignedRequests version={version} onOpen={onOpenRequest} />
    <section className="dashboard-grid dashboard-grid--charts">
      <Card className="dashboard-panel"><CardContent className="p-0"><div className="section-title-row"><div><p className="eyebrow">Activité réelle</p><h2>Évolution sur les six derniers mois</h2></div></div><div className="rechart-wrap"><ResponsiveContainer width="100%" height="100%"><BarChart data={evolution}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e7edf4"/><XAxis dataKey="mois" axisLine={false} tickLine={false}/><YAxis allowDecimals={false} axisLine={false} tickLine={false}/><ChartTooltip/><Legend/><Bar dataKey="clients" name="Nouveaux clients" fill="#1b6eb7" radius={[4,4,0,0]}/><Bar dataKey="demandes" name="Demandes" fill="#5fc4c6" radius={[4,4,0,0]}/><Bar dataKey="sinistres" name="Sinistres" fill="#e2a33a" radius={[4,4,0,0]}/></BarChart></ResponsiveContainer></div></CardContent></Card>
      <Card className="dashboard-panel"><CardContent className="p-0"><div className="section-title-row"><div><p className="eyebrow">Demandes</p><h2>Répartition par statut</h2></div><strong>{indicateurs.demandes_total}</strong></div>{donnees.repartition_demandes.length?<div className="rechart-wrap"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={donnees.repartition_demandes} dataKey="valeur" nameKey="libelle" innerRadius={48} outerRadius={78} paddingAngle={3}>{["#1b6eb7","#43b6b7","#6c66d8","#e2a33a","#80a1bd","#3e9c67","#d85f5f","#845ec2","#2f8195"].map((couleur)=><Cell key={couleur} fill={couleur}/>)}</Pie><ChartTooltip/><Legend/></PieChart></ResponsiveContainer></div>:<div className="dashboard-empty"><Inbox/><span>Aucune demande enregistrée</span></div>}</CardContent></Card>
    </section>
    <section className="dashboard-grid dashboard-grid--lower">
      <Card className="dashboard-panel"><CardContent className="p-0"><div className="section-title-row"><div><p className="eyebrow">File de travail</p><h2>Actions prioritaires</h2></div><span className="priority-total">{totalPriorites}</span></div><div className="priority-list">{priorites.map((item)=><button key={item.label} type="button" onClick={()=>goTo(item.target)}><span className="priority-icon"><item.icon/></span><span>{item.label}</span><strong>{item.count}</strong><ChevronRight/></button>)}</div></CardContent></Card>
      <Card className="dashboard-panel dashboard-summary-card"><CardContent className="p-0"><p className="eyebrow">Base opérationnelle</p><h2>Volumes enregistrés</h2><dl><div><dt>Comptes clients</dt><dd>{indicateurs.clients_total}</dd></div><div><dt>Demandes reçues</dt><dd>{indicateurs.demandes_total}</dd></div><div><dt>Sinistres ouverts</dt><dd>{indicateurs.sinistres_ouverts}</dd></div></dl></CardContent></Card>
    </section>
  </>;
}

function ClientsView({ utilisateur, version, onSelect, onCreate }: { utilisateur: UtilisateurBackoffice; version: number; onSelect: (client: ClientBackoffice) => void; onCreate: () => void }) {
  const [clients, setClients] = useState<ClientBackoffice[]>([]);
  const [search, setSearch] = useState("");
  const [chargement, setChargement] = useState(true);
  useEffect(() => {
    let actif = true;
    apiBackoffice.listerClients().then((liste) => { if (actif) setClients(liste); }).catch((cause) => { if (actif) toast.error(cause instanceof Error ? cause.message : "Impossible de charger les clients."); }).finally(() => { if (actif) setChargement(false); });
    return () => { actif = false; };
  }, [version]);
  const terme = search.trim().toLowerCase();
  const rows = clients.filter((client) => `${client.nom_complet} ${client.adresse_email} ${client.numero_telephone} ${client.ville}`.toLowerCase().includes(terme));
  const action = utilisateur.role === "super_admin" ? <Button onClick={onCreate}><Plus/>Créer un client</Button> : undefined;
  return <><PageHeading eyebrow="CRM" title="Clients" subtitle="Comptes clients réellement enregistrés sur la plateforme." action={action}/>
    <div className="toolbar"><div className="filter-search"><Search/><Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Nom, e-mail, téléphone ou ville…" /></div><span className="result-count">{rows.length} client(s)</span></div>
    <TableCard><Table><TableHeader><TableRow><TableHead>Client</TableHead><TableHead>Téléphone</TableHead><TableHead>Localisation</TableHead><TableHead>Demandes</TableHead><TableHead>Documents</TableHead><TableHead>Sinistres</TableHead><TableHead>Inscription</TableHead><TableHead>Statut</TableHead></TableRow></TableHeader><TableBody>{chargement ? Array.from({length:5}).map((_, index)=><TableRow key={index}>{Array.from({length:8}).map((__, cellule)=><TableCell key={cellule}><div className="h-4 animate-pulse rounded bg-slate-200"/></TableCell>)}</TableRow>) : rows.map((client) => <TableRow key={client.id} className="clickable-row" onClick={() => onSelect(client)}><TableCell><strong>{client.nom_complet}</strong><small>{client.adresse_email}</small></TableCell><TableCell>{client.numero_telephone || "—"}</TableCell><TableCell>{[client.ville, client.adresse].filter(Boolean).join(" · ") || "—"}</TableCell><TableCell>{client.nombre_demandes}</TableCell><TableCell>{client.nombre_documents}</TableCell><TableCell>{client.nombre_sinistres}</TableCell><TableCell>{displayDate(client.cree_le)}</TableCell><TableCell><StatusBadge value={client.statut === "en_attente_verification" ? "En attente" : client.statut === "bloque" ? "Bloqué" : "Actif"}/></TableCell></TableRow>)}</TableBody></Table>{!chargement && rows.length===0&&<div className="p-10 text-center text-slate-500">Aucun client ne correspond à cette recherche.</div>}</TableCard>
  </>;
}

const libellesPaiement:Record<PaiementBackoffice["statut"],string>={initialisation:"Initialisation",en_attente:"En attente",reussi:"Confirmé",echoue:"Échoué",a_verifier:"À rapprocher"};

function PaiementsReelsView() {
  const [paiements,setPaiements]=useState<PaiementBackoffice[]>([]);
  const [chargement,setChargement]=useState(true);
  const [selection,setSelection]=useState<PaiementBackoffice|null>(null);
  const [referencePrestataire,setReferencePrestataire]=useState("");
  const [operation,setOperation]=useState(false);
  const charger=async()=>{try{setPaiements(await apiBackoffice.listerPaiementsReels());}catch(cause){toast.error(cause instanceof Error?cause.message:"Impossible de charger les paiements.");}finally{setChargement(false);}};
  useEffect(()=>{let actif=true;const actualiser=()=>apiBackoffice.listerPaiementsReels().then((liste)=>{if(actif){setPaiements(liste);setChargement(false);}}).catch(()=>{if(actif)setChargement(false);});void actualiser();const intervalle=window.setInterval(actualiser,10000);return()=>{actif=false;window.clearInterval(intervalle);};},[]);
  const rapprocher=async()=>{if(!selection||!referencePrestataire.trim())return;setOperation(true);try{await apiBackoffice.rapprocherPaiement(selection.id,referencePrestataire.trim());toast.success("Le statut MTN MoMo a été vérifié côté serveur.");setSelection(null);setReferencePrestataire("");await charger();}catch(cause){toast.error(cause instanceof Error?cause.message:"Le rapprochement a échoué.");}finally{setOperation(false);}};
  return <>
    <PageHeading eyebrow="Finance réelle" title="Paiements" subtitle="Retrouvez les règlements enregistrés par les gestionnaires et les transactions en ligne."/>
    {chargement?<div className="dashboard-skeleton"><div className="skeleton skeleton--panel"/></div>:<TableCard><Table><TableHeader><TableRow><TableHead>Référence</TableHead><TableHead>Demande</TableHead><TableHead>Montant</TableHead><TableHead>Moyen</TableHead><TableHead>Date du règlement</TableHead><TableHead>Enregistré par</TableHead><TableHead>Statut</TableHead><TableHead>Action</TableHead></TableRow></TableHeader><TableBody>{paiements.map((paiement)=><TableRow key={paiement.id}>
      <TableCell className="ref-cell">{paiement.reference}<small>{paiement.reference_transaction||paiement.reference_externe}</small></TableCell>
      <TableCell>{paiement.demande_reference}</TableCell>
      <TableCell><strong>{money.format(paiement.montant_xaf)}</strong><PeriodeReglement paiement={paiement}/></TableCell>
      <TableCell>{libellesModesPaiement[paiement.mode_paiement]??paiement.operateur??"Mobile Money"}<small className="block text-xs text-muted-foreground">{paiement.source==="manuel"?"Enregistrement manuel":"Confirmation automatique"}</small></TableCell>
      <TableCell>{displayDate(paiement.date_paiement??paiement.cree_le)}</TableCell><TableCell>{paiement.enregistre_par_nom||"—"}</TableCell><TableCell><StatusBadge value={libellesPaiement[paiement.statut]}/></TableCell>
      <TableCell>{paiement.source==="mtn_momo"&&paiement.statut==="a_verifier"?<Button size="sm" variant="outline" onClick={()=>{setSelection(paiement);setReferencePrestataire(paiement.reference_prestataire??"");}}>Rapprocher</Button>:paiement.contrat_reference||"—"}</TableCell>
    </TableRow>)}</TableBody></Table>{paiements.length===0&&<div className="request-empty-state"><WalletCards/><strong>Aucun paiement réel</strong><span>Les règlements apparaîtront dès leur enregistrement dans un dossier.</span></div>}</TableCard>}
    <Dialog open={Boolean(selection)} onOpenChange={(ouvert)=>{if(!ouvert){setSelection(null);setReferencePrestataire("");}}}><DialogContent><DialogHeader><DialogTitle>Rapprocher un paiement incertain</DialogTitle><DialogDescription>Le serveur interrogera MTN MoMo pour vérifier cette transaction. Une incohérence de montant, de référence ou de payeur empêchera sa confirmation.</DialogDescription></DialogHeader><Label>Référence MTN</Label><Input value={referencePrestataire} onChange={(event)=>setReferencePrestataire(event.target.value)} placeholder="UUID de transaction MTN"/><DialogFooter><Button variant="outline" onClick={()=>setSelection(null)}>Annuler</Button><Button disabled={referencePrestataire.trim().length<5||operation} onClick={()=>void rapprocher()}>{operation&&<LoaderCircle className="animate-spin"/>}Vérifier auprès de MTN</Button></DialogFooter></DialogContent></Dialog>
  </>;
}

function ContratsReelsView({ utilisateur, contratInitial, onRetourAgence }: { utilisateur: UtilisateurBackoffice;contratInitial?:ContratAssuranceBackoffice|null;onRetourAgence?:()=>void }) {
  const [contrats, setContrats] = useState<ContratAssuranceBackoffice[]>([]);
  const [demandes, setDemandes] = useState<ResumeDemandeClient[]>([]);
  const [chargement, setChargement] = useState(true);
  const [selection, setSelection] = useState<ContratAssuranceBackoffice | null>(null);
  const [operation, setOperation] = useState<"brouillon" | "projet" | "depot" | "activation" | "consultation" | null>(null);
  const [etapePolice, setEtapePolice] = useState(1);
  const [projetUrl, setProjetUrl] = useState<string | null>(null);
  const [lienPolice, setLienPolice] = useState<string | null>(null);
  const [confirmerActivation, setConfirmerActivation] = useState(false);
  const [etatFractionPolice, setEtatFractionPolice] = useState<{ reference: string; termine: boolean } | null>(null);
  const [erreurPolice, setErreurPolice] = useState("");
  const [brouillonModifie, setBrouillonModifie] = useState(false);
  const [sortieDemandee, setSortieDemandee] = useState(false);
  const titreEtapePolice = useRef<HTMLHeadingElement>(null);
  const fichierPoliceRef = useRef<HTMLInputElement>(null);
  const changeEtapePolice = (etape: number) => {
    setErreurPolice("");
    setEtapePolice(etape);
    requestAnimationFrame(() => titreEtapePolice.current?.focus());
  };
  useEffect(() => () => { if (projetUrl) URL.revokeObjectURL(projetUrl); }, [projetUrl]);
  const fractionne = Boolean(selection?.informations_police.paiement_fractionne);
  const referenceSuiviPolice = fractionne ? selection?.demande_reference : undefined;
  const suiviPolice = etatFractionPolice?.reference === referenceSuiviPolice ? etatFractionPolice?.termine : undefined;
  useEffect(() => {
    if (!referenceSuiviPolice || etapePolice !== 3) return;
    let actif = true;
    const actualiser = () => apiBackoffice.obtenirEcheancierPaiements(referenceSuiviPolice)
      .then((suivi) => { if (actif && suivi) setEtatFractionPolice({ reference: referenceSuiviPolice, termine: suivi.termine }); })
      .catch(() => { /* Le serveur revérifie le règlement lors de l’activation. */ });
    void actualiser();
    const intervalle = window.setInterval(actualiser, 15000);
    return () => { actif = false; window.clearInterval(intervalle); };
  }, [referenceSuiviPolice, etapePolice]);
  const [numeroPolice, setNumeroPolice] = useState("");
  const [numeroInscription, setNumeroInscription] = useState("");
  const [numeroAvenant, setNumeroAvenant] = useState("");
  const [numeroAttestation, setNumeroAttestation] = useState("");
  const [numeroCarteRose, setNumeroCarteRose] = useState("");
  const [natureOperation, setNatureOperation] = useState("Automobile - Affaire nouvelle");
  const [agence, setAgence] = useState("");
  const [contactAgence, setContactAgence] = useState("");
  const [reseauCode, setReseauCode] = useState("");
  const [reseauLibelle, setReseauLibelle] = useState("");
  const [apporteurCode, setApporteurCode] = useState("");
  const [apporteurLibelle, setApporteurLibelle] = useState("");
  const [branche, setBranche] = useState("Automobile");
  const [numeroClient, setNumeroClient] = useState("");
  const [civiliteSouscripteur, setCiviliteSouscripteur] = useState("");
  const [professionSouscripteur, setProfessionSouscripteur] = useState("");
  const [numeroContribuable, setNumeroContribuable] = useState("");
  const [numeroCni, setNumeroCni] = useState("");
  const [numeroAssure, setNumeroAssure] = useState("");
  const [professionAssure, setProfessionAssure] = useState("");
  const [adresseAssure, setAdresseAssure] = useState("");
  const [zoneTarification, setZoneTarification] = useState("");
  const [categorieSocioprofessionnelle, setCategorieSocioprofessionnelle] = useState("");
  const [typeConducteur, setTypeConducteur] = useState("");
  const [datePremiereMiseCirculation, setDatePremiereMiseCirculation] = useState("");
  const [chargeUtileKg, setChargeUtileKg] = useState(0);
  const poidsTotalPolice=calculerPoidsTotal(String(chargeUtileKg),String(selection?.informations_police.poids_vide_kg??""));
  const [valeurNeuve, setValeurNeuve] = useState(0);
  const [valeurVenale, setValeurVenale] = useState(0);
  const [valeurAccessoires, setValeurAccessoires] = useState(0);
  const [remorqueDescription, setRemorqueDescription] = useState("");
  const [lieuEmission, setLieuEmission] = useState("");
  const [dateEmission, setDateEmission] = useState("");
  const heureEmission = selection?.informations_police.heure_emission
    ?? contrats.find((contrat) => contrat.id === selection?.id)?.informations_police.heure_emission
    ?? "";
  const [dateEffet, setDateEffet] = useState("");
  const dateExpiration = dateEffet === selection?.date_effet ? selection.date_expiration : dateEcheanceAssurance(dateEffet,selection?.duree_mois ?? null);
  const [reconduction, setReconduction] = useState("Tacite");
  const [detailsGaranties, setDetailsGaranties] = useState<LigneGarantiePolice[]>([]);
  const [primeNette, setPrimeNette] = useState(0);
  const [accessoires, setAccessoires] = useState(0);
  const [fichierAsac, setFichierAsac] = useState(0);
  const [carteCemac, setCarteCemac] = useState(0);
  const [dta, setDta] = useState(0);
  const [autresFrais, setAutresFrais] = useState(0);
  const taxes=Math.round((Math.max(0,primeNette)+Math.max(0,accessoires)+Math.max(0,fichierAsac))*0.1925);
  const [territoireCouverture, setTerritoireCouverture] = useState("");
  const [nombreExemplaires, setNombreExemplaires] = useState(2);
  const [observations, setObservations] = useState("");
  const [fichierPolice, setFichierPolice] = useState<File | null>(null);

  const charger = async () => {
    try {
      const [listeContrats, listeDemandes] = await Promise.all([
        apiBackoffice.listerContratsReels(),
        apiBackoffice.listerDemandes(),
      ]);
      setContrats(listeContrats);
      setDemandes(listeDemandes);
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Impossible de charger les contrats.");
    } finally {
      setChargement(false);
    }
  };

  useEffect(() => {
    let actif = true;
    const actualiser = () => Promise.all([
      apiBackoffice.listerContratsReels(),
      apiBackoffice.listerDemandes(),
    ]).then(([listeContrats, listeDemandes]) => {
      if (actif) {
        setContrats(listeContrats);
        setDemandes(listeDemandes);
        setChargement(false);
      }
    }).catch(() => { if (actif) setChargement(false); });
    void actualiser();
    const intervalle = window.setInterval(actualiser, 10000);
    return () => { actif = false; window.clearInterval(intervalle); };
  }, []);

  const ouvrirPreparation = (contrat: ContratAssuranceBackoffice) => {
    const informations = contrat.informations_police ?? {};
    const primeNetteEnregistree = informations.prime_nette_xaf ?? contrat.prime_xaf;
    setEtapePolice(1);
    setProjetUrl(null);
    setLienPolice(null);
    setEtatFractionPolice(null);
    setErreurPolice("");
    setBrouillonModifie(false);
    setSelection(contrat);
    setNumeroPolice(contrat.numero_police ?? "");
    setNumeroInscription(informations.numero_inscription ?? "");
    setNumeroAvenant(informations.numero_avenant ?? "");
    setNumeroAttestation(informations.numero_attestation ?? "");
    setNumeroCarteRose(informations.numero_carte_rose ?? "");
    setNatureOperation(informations.nature_operation ?? "Automobile - Affaire nouvelle");
    setAgence(informations.agence ?? "");
    setContactAgence(informations.contact_agence ?? "");
    setReseauCode(informations.reseau_code ?? "");
    setReseauLibelle(informations.reseau_libelle ?? "");
    setApporteurCode(informations.apporteur_code ?? "");
    setApporteurLibelle(informations.apporteur_libelle ?? "");
    setBranche(informations.branche ?? "Automobile");
    setNumeroClient(informations.numero_client ?? "");
    setCiviliteSouscripteur(informations.civilite_souscripteur ?? "");
    setProfessionSouscripteur(informations.profession_souscripteur ?? "");
    setNumeroContribuable(informations.numero_contribuable ?? "");
    setNumeroCni(informations.numero_cni ?? "");
    setNumeroAssure(informations.numero_assure ?? "");
    setProfessionAssure(informations.profession_assure ?? "");
    setAdresseAssure(informations.adresse_assure ?? "");
    setZoneTarification(informations.zone_tarification ?? "");
    setCategorieSocioprofessionnelle(informations.categorie_socioprofessionnelle ?? "");
    setTypeConducteur(informations.type_conducteur ?? "");
    setDatePremiereMiseCirculation(informations.date_premiere_mise_circulation ?? "");
    setChargeUtileKg(informations.charge_utile_kg ?? 0);
    setValeurNeuve(informations.valeur_neuve_xaf ?? 0);
    setValeurVenale(informations.valeur_venale_xaf ?? 0);
    setValeurAccessoires(informations.valeur_accessoires_xaf ?? 0);
    setRemorqueDescription(informations.remorque_description ?? "");
    setLieuEmission(informations.lieu_emission ?? "");
    setDateEmission(informations.date_emission ?? "");
    setDateEffet(contrat.date_effet);
    setReconduction(informations.reconduction ?? "Tacite");
    setDetailsGaranties(informations.details_garanties?.length ? informations.details_garanties : [...contrat.garanties, ...contrat.options].map((libelle, index) => ({
      libelle,
      capital_montant: null,
      franchise: contrat.franchise_xaf > 0 ? money.format(contrat.franchise_xaf) : null,
      annuite_xaf: null,
      prime_periode_xaf: null,
      reduction_xaf: 0,
      prime_xaf: index === 0 ? primeNetteEnregistree : null,
    })));
    setPrimeNette(primeNetteEnregistree);
    setAccessoires(informations.accessoires_xaf ?? 0);
    setFichierAsac(informations.fichier_asac_xaf ?? 0);
    setCarteCemac(informations.carte_cemac_xaf ?? 0);
    setDta(informations.dta_xaf ?? 0);
    setAutresFrais(informations.autres_frais_xaf ?? 0);
    setTerritoireCouverture(informations.territoire_couverture ?? "");
    setNombreExemplaires(informations.nombre_exemplaires ?? 2);
    setObservations(informations.observations ?? "");
    setFichierPolice(null);
  };

  const entreePreparation = () => ({
    numero_police: numeroPolice.trim() || null,
    numero_inscription: numeroInscription.trim() || null,
    numero_avenant: numeroAvenant.trim() || null,
    numero_attestation: numeroAttestation.trim() || null,
    numero_carte_rose: numeroCarteRose.trim() || null,
    nature_operation: natureOperation.trim() || "Nouvelle affaire",
    agence: agence.trim() || null,
    contact_agence: contactAgence.trim() || null,
    reseau_code: reseauCode.trim() || null,
    reseau_libelle: reseauLibelle.trim() || null,
    apporteur_code: apporteurCode.trim() || null,
    apporteur_libelle: apporteurLibelle.trim() || null,
    branche: branche.trim() || selection?.libelle_produit || "Automobile",
    numero_client: numeroClient.trim() || null,
    civilite_souscripteur: civiliteSouscripteur.trim() || null,
    profession_souscripteur: professionSouscripteur.trim() || null,
    numero_contribuable: numeroContribuable.trim() || null,
    numero_cni: numeroCni.trim() || null,
    numero_assure: numeroAssure.trim() || null,
    profession_assure: professionAssure.trim() || null,
    adresse_assure: adresseAssure.trim() || null,
    zone_tarification: zoneTarification.trim() || null,
    categorie_socioprofessionnelle: categorieSocioprofessionnelle.trim() || null,
    type_conducteur: typeConducteur.trim() || null,
    date_premiere_mise_circulation: datePremiereMiseCirculation || null,
    charge_utile_kg: Math.max(0, chargeUtileKg),
    carrosserie: selection?.informations_police.carrosserie ?? null,
    cylindree_cm3: selection?.informations_police.cylindree_cm3 ?? null,
    poids_vide_kg: selection?.informations_police.poids_vide_kg ?? null,
    poids_total_kg: poidsTotalPolice,
    valeur_neuve_xaf: Math.max(0, valeurNeuve) || null,
    valeur_venale_xaf: Math.max(0, valeurVenale) || null,
    valeur_accessoires_xaf: Math.max(0, valeurAccessoires) || null,
    remorque_description: remorqueDescription.trim() || null,
    lieu_emission: lieuEmission.trim() || null,
    date_emission: dateEmission || null,
    date_effet: dateEffet,
    date_expiration: dateExpiration,
    reconduction: reconduction.trim() || "Sans tacite reconduction",
    details_garanties: detailsGaranties.map((ligne) => ({
      ...ligne,
      libelle: ligne.libelle.trim(),
      capital_montant: ligne.capital_montant?.trim() || null,
      franchise: ligne.franchise?.trim() || null,
      reduction_xaf: Math.max(0, ligne.reduction_xaf),
    })).filter((ligne) => ligne.libelle.length > 0),
    prime_nette_xaf: Math.max(0, primeNette),
    accessoires_xaf: Math.max(0, accessoires),
    fichier_asac_xaf: Math.max(0, fichierAsac),
    taxes_xaf: Math.max(0, taxes),
    carte_cemac_xaf: Math.max(0, carteCemac),
    dta_xaf: Math.max(0, dta),
    autres_frais_xaf: Math.max(0, autresFrais),
    territoire_couverture: territoireCouverture.trim() || null,
    nombre_exemplaires: Math.min(10, Math.max(1, nombreExemplaires)),
    observations: observations.trim() || null,
  });

  const modifierGarantie = <K extends keyof LigneGarantiePolice>(index: number, cle: K, valeur: LigneGarantiePolice[K]) => {
    setDetailsGaranties((courantes) => courantes.map((ligne, position) => position === index ? { ...ligne, [cle]: valeur } : ligne));
  };

  const ajouterGarantie = () => {
    setBrouillonModifie(true);
    setDetailsGaranties((courantes) => [...courantes, {
      libelle: "",
      capital_montant: null,
      franchise: null,
      annuite_xaf: null,
      prime_periode_xaf: null,
      reduction_xaf: 0,
      prime_xaf: null,
    }]);
  };

  const enregistrer = async () => {
    if (!selection) throw new Error("Aucun contrat sélectionné.");
    if (dateEffet !== selection.date_effet && !dateEffetAutorisee(dateEffet)) throw new Error("La date d’effet doit être aujourd’hui ou une date future.");
    const preparation = entreePreparation();
    const totalGaranties = preparation.details_garanties.reduce((total, ligne) => total + (ligne.prime_xaf ?? 0), 0);
    if (preparation.details_garanties.length && totalGaranties !== preparation.prime_nette_xaf) {
      throw new Error(`Dans « Garanties et prime », la somme des garanties (${money.format(totalGaranties)}) doit correspondre à la prime nette (${money.format(preparation.prime_nette_xaf)}).`);
    }
    const contrat = await apiBackoffice.mettreAJourPreparationContrat(
      selection.id,
      preparation,
    );
    setSelection(contrat);
    setContrats((courants) => courants.map((item) => item.id === contrat.id ? contrat : item));
    setBrouillonModifie(false);
    return contrat;
  };

  const voirProjet = async () => {
    if (!selection || operation) return;
    setErreurPolice("");
    setOperation("projet");
    try {
      const aModifie = brouillonModifie;
      const contrat = await enregistrer();
      const fichier = await apiBackoffice.telechargerProjetContrat(contrat.id);
      if (!contrat.informations_police.heure_emission) {
        void apiBackoffice.listerContratsReels().then(setContrats).catch(() => {
          // L’actualisation périodique relira l’heure si cette requête échoue.
        });
      }
      if (aModifie) setFichierPolice(null);
      setProjetUrl(URL.createObjectURL(fichier));
      changeEtapePolice(2);
    } catch (cause) {
      setErreurPolice(cause instanceof Error ? cause.message : "Le projet n’a pas pu être généré.");
    } finally {
      setOperation(null);
    }
  };

  const enregistrerBrouillon = async () => {
    if (!selection || operation) return;
    setErreurPolice("");
    setOperation("brouillon");
    try {
      await enregistrer();
      toast.success("Le brouillon de la police a été enregistré.");
    } catch (cause) {
      setErreurPolice(cause instanceof Error ? cause.message : "Le brouillon n’a pas pu être enregistré.");
    } finally {
      setOperation(null);
    }
  };

  const consulterPolice = async () => {
    if (!selection || operation) return;
    setErreurPolice("");
    setOperation("consultation");
    try {
      const lien = await apiBackoffice.obtenirLienPoliceContrat(selection.id);
      setLienPolice(lien.url);
    } catch (cause) {
      setErreurPolice(cause instanceof Error ? cause.message : "Le lien de la police n’a pas pu être obtenu.");
    } finally {
      setOperation(null);
    }
  };

  const deposerPolice = async () => {
    if (!selection || !fichierPolice || operation) return;
    const remplacement = selection.police_disponible;
    setErreurPolice("");
    setOperation("depot");
    try {
      const contrat = await apiBackoffice.televerserPoliceContrat(selection.id, fichierPolice);
      setSelection(contrat);
      setContrats((courants) => courants.map((item) => item.id === contrat.id ? contrat : item));
      setFichierPolice(null);
      if (fichierPoliceRef.current) fichierPoliceRef.current.value = "";
      setLienPolice(null);
      toast.success(remplacement ? "Le PDF officiel a été remplacé." : "Le PDF officiel a été déposé.");
    } catch (cause) {
      setErreurPolice(cause instanceof Error ? cause.message : "Le dépôt de la police a échoué.");
    } finally {
      setOperation(null);
    }
  };

  const activer = async () => {
    if (!selection?.police_disponible || numeroPolice.trim().length < 3 || fichierPolice || operation) return;
    setErreurPolice("");
    setOperation("activation");
    try {
      const contrat = selection;
      await apiBackoffice.activerContrat(contrat.id, numeroPolice.trim());
      toast.success("La police officielle a été activée.");
      if(contratInitial&&onRetourAgence){onRetourAgence();return;}
      setSelection(null);
      setProjetUrl(null);
      await charger();
    } catch (cause) {
      setErreurPolice(cause instanceof Error ? cause.message : "Le contrat n’a pas pu être activé.");
    } finally {
      setOperation(null);
    }
  };

  const [contratInitialise,setContratInitialise]=useState<string|null>(null);
  if(contratInitial&&contratInitialise!==contratInitial.id){setContratInitialise(contratInitial.id);ouvrirPreparation(contratInitial);}

  const fermer = () => {
    if(contratInitial&&onRetourAgence){onRetourAgence();return;}
    setSelection(null);
    setFichierPolice(null);
    setProjetUrl(null);
  };

  const dateEffetValide = Boolean(dateEffet) && (dateEffet === selection?.date_effet || dateEffetAutorisee(dateEffet));
  const demandePolice = demandes.find((demande) => demande.reference === selection?.demande_reference);

  return <>
    {!selection ? <>
      <PageHeading
        eyebrow="Production"
        title="Contrats à préparer"
        subtitle="Préparez un projet depuis l’offre choisie, puis déposez la police officielle émise par la compagnie."
      />
      {chargement ? <div className="dashboard-skeleton"><div className="skeleton skeleton--panel" /></div> : <TableCard>
      <Table><TableHeader><TableRow><TableHead>Contrat</TableHead><TableHead>Demande</TableHead><TableHead>Offre choisie</TableHead><TableHead>Produit</TableHead><TableHead>Assureur</TableHead><TableHead>Prime</TableHead><TableHead>Effet</TableHead><TableHead>Police PDF</TableHead><TableHead>Statut</TableHead><TableHead>Action</TableHead></TableRow></TableHeader>
        <TableBody>{contrats.map((contrat) => {
          const responsable = demandes.find((demande) => demande.reference === contrat.demande_reference)?.responsable;
          const peutPreparer = responsable?.id === utilisateur.id;
          return <TableRow key={contrat.id}>
            <TableCell className="ref-cell">{contrat.numero_police || contrat.reference}</TableCell>
            <TableCell>{contrat.demande_reference}</TableCell>
            <TableCell className="ref-cell">{contrat.offre_reference}</TableCell>
            <TableCell>{contrat.libelle_produit}</TableCell>
            <TableCell>{contrat.assureur}</TableCell>
            <TableCell><strong>{money.format(contrat.prime_xaf)}</strong></TableCell>
            <TableCell>{displayDate(contrat.date_effet)}</TableCell>
            <TableCell>{contrat.police_disponible ? <Badge variant="secondary">Déposée</Badge> : <Badge variant="outline">À déposer</Badge>}</TableCell>
            <TableCell><StatusBadge value={contrat.statut === "actif" ? "Actif" : contrat.statut === "expire" ? "Expiré" : contrat.statut === "suspendu" ? "Suspendu" : contrat.statut === "resilie" ? "Résilié" : "À préparer"} /></TableCell>
            <TableCell>{contrat.statut === "en_preparation" ? (peutPreparer ? <Button size="sm" onClick={() => ouvrirPreparation(contrat)}>Préparer la police</Button> : <Badge variant="outline">Prise en charge requise</Badge>) : "—"}</TableCell>
          </TableRow>;
        })}</TableBody>
      </Table>
      {contrats.length === 0 && <div className="request-empty-state"><ShieldCheck /><strong>Aucun contrat à préparer</strong><span>Ouvrez un dossier dont le client a choisi une offre, puis cliquez sur « Préparer le contrat ».</span></div>}
      </TableCard>}
    </> : <div className="police-workspace">
      <header className="police-page-titre">
        <button type="button" className="request-page-back" disabled={Boolean(operation)} onClick={() => {
          if (brouillonModifie || fichierPolice) setSortieDemandee(true);
          else fermer();
        }}><ArrowLeft />{contratInitial ? "Souscriptions en agence" : "Contrats"}</button>
        <div className="police-page-entete">
          <div>
            <h1>Préparer la police</h1>
            <p>{demandePolice?.client.nom_complet ?? selection.libelle_produit} <span aria-hidden="true">·</span> {selection.reference}</p>
          </div>
          <span className="police-statut">En préparation</span>
        </div>
      </header>

      <ol className="police-etapes" aria-label="Étapes de préparation">
        {["Informations", "Vérification du PDF", "Émission"].map((libelle, index) => {
          const numero = index + 1;
          const passe = numero < etapePolice;
          const contenu = <><span className="police-etape-numero">{passe ? <Check aria-label="Terminée" /> : numero}</span><span>{libelle}</span></>;
          return <li key={libelle} aria-current={numero === etapePolice ? "step" : undefined}>
            {passe ? <button type="button" disabled={Boolean(operation)} onClick={() => changeEtapePolice(numero)}>{contenu}</button> : <span>{contenu}</span>}
          </li>;
        })}
      </ol>

      <div className="police-layout">
        <section className="police-carte" aria-labelledby="police-titre-etape" aria-busy={Boolean(operation)}>
          <div className="police-carte-entete">
            <h2 id="police-titre-etape" tabIndex={-1} ref={titreEtapePolice}>
              {etapePolice === 1 ? "Informations du contrat" : etapePolice === 2 ? "Contrôler le projet de police" : "Déposer et activer la police"}
            </h2>
            <p>{etapePolice === 1
              ? "Vérifiez la période de couverture et complétez les informations nécessaires."
              : etapePolice === 2
                ? "Vérifiez les informations et les garanties avant de passer à la police officielle."
                : "Déposez le PDF officiel signé ou cacheté par la compagnie, puis activez le contrat."}</p>
          </div>

          {etapePolice === 1 && <fieldset className="police-editeur" disabled={Boolean(operation)} onChangeCapture={() => setBrouillonModifie(true)}>
            <div className="police-couverture">
              <div className="police-fields">
              <label className="grid gap-2"><span>Numéro officiel de police</span><Input id="police-numero" maxLength={80} value={numeroPolice} onChange={(event) => setNumeroPolice(event.target.value)} placeholder="Attribué par la compagnie" /></label>
              <label className="grid gap-2"><span>Date d’effet *</span><ChampDate min={dateCouranteCameroun()} readOnly={fractionne} value={dateEffet} onChange={(valeur) => setDateEffet(valeur)} />{dateEffet && !dateEffetValide && <p role="alert" className="text-sm text-red-700">Choisissez aujourd’hui ou une date future.</p>}</label>
              <label className="grid gap-2"><span>Date d’échéance</span><ChampDate readOnly value={dateExpiration} onChange={()=>undefined}/><small className="text-xs text-muted-foreground">Calculée automatiquement selon la durée du contrat ({selection?.duree_mois} mois), dernier jour inclus.</small></label>
              <label className="grid gap-2"><span>Reconduction</span><Input value={reconduction} onChange={(event) => setReconduction(event.target.value)} /></label>
              </div>
              {fractionne && <p className="police-note"><LockKeyhole />La prime annuelle et les dates sont verrouillées depuis le premier versement.</p>}
              <p className="police-field-note">Le numéro officiel est nécessaire pour l’activation. Renseignez-le avant de générer le projet si la compagnie l’a déjà attribué.</p>
            </div>
              <details className="police-groupe">
                <summary>Références et émission<ChevronRight aria-hidden="true" /></summary>
                <div className="police-groupe-contenu">
            <div className="police-fields">
              <label className="grid gap-2"><span>Numéro d’inscription</span><Input value={numeroInscription} onChange={(event) => setNumeroInscription(event.target.value)} /></label>
              <label className="grid gap-2"><span>Numéro d’avenant</span><Input value={numeroAvenant} onChange={(event) => setNumeroAvenant(event.target.value)} /></label>
              <label className="grid gap-2"><span>Numéro d’attestation</span><Input value={numeroAttestation} onChange={(event) => setNumeroAttestation(event.target.value)} /></label>
              <label className="grid gap-2"><span>Numéro de carte rose</span><Input value={numeroCarteRose} onChange={(event) => setNumeroCarteRose(event.target.value)} /></label>
              <label className="grid gap-2"><span>Nature de l’opération</span><Input value={natureOperation} onChange={(event) => setNatureOperation(event.target.value)} /></label>
              <label className="grid gap-2"><span>Branche</span><Input value={branche} onChange={(event) => setBranche(event.target.value)} /></label>
              <label className="grid gap-2"><span>Agence</span><Input value={agence} onChange={(event) => setAgence(event.target.value)} /></label>
              <label className="grid gap-2"><span>Contact agence</span><Input value={contactAgence} onChange={(event) => setContactAgence(event.target.value)} /></label>
              <label className="grid gap-2"><span>Code réseau</span><Input value={reseauCode} onChange={(event) => setReseauCode(event.target.value)} /></label>
              <label className="grid gap-2"><span>Nom du réseau</span><Input value={reseauLibelle} onChange={(event) => setReseauLibelle(event.target.value)} /></label>
              <label className="grid gap-2"><span>Code apporteur</span><Input value={apporteurCode} onChange={(event) => setApporteurCode(event.target.value)} /></label>
              <label className="grid gap-2"><span>Nom de l’apporteur</span><Input value={apporteurLibelle} onChange={(event) => setApporteurLibelle(event.target.value)} /></label>
              <label className="grid gap-2"><span>Lieu d’émission</span><Input value={lieuEmission} onChange={(event) => setLieuEmission(event.target.value)} /></label>
              <label className="grid gap-2"><span>Date d’émission</span><ChampDate value={dateEmission} onChange={(valeur) => setDateEmission(valeur)} /></label>
              <label className="grid gap-2">
                <span>Heure d’émission</span>
                <Input value={heureEmission} placeholder="Automatique" readOnly aria-describedby="police-heure-aide" />
                <small id="police-heure-aide" className="text-xs text-muted-foreground">
                  Heure du Cameroun, renseignée à la génération du projet.
                </small>
              </label>
            </div>
                </div>
              </details>
              <details className="police-groupe">
                <summary>Souscripteur et assuré<ChevronRight aria-hidden="true" /></summary>
                <div className="police-groupe-contenu">
            <div className="police-fields">
              <label className="grid gap-2"><span>Numéro client</span><Input value={numeroClient} onChange={(event) => setNumeroClient(event.target.value)} /></label>
              <label className="grid gap-2"><span>Civilité</span><Input value={civiliteSouscripteur} onChange={(event) => setCiviliteSouscripteur(event.target.value)} /></label>
              <label className="grid gap-2"><span>Profession du souscripteur</span><Input value={professionSouscripteur} onChange={(event) => setProfessionSouscripteur(event.target.value)} /></label>
              <label className="grid gap-2"><span>NIU</span><Input value={numeroContribuable} onChange={(event) => setNumeroContribuable(event.target.value)} /></label>
              <label className="grid gap-2"><span>CNI / Passeport</span><Input value={numeroCni} onChange={(event) => setNumeroCni(event.target.value)} /></label>
              <label className="grid gap-2"><span>Numéro assuré</span><Input value={numeroAssure} onChange={(event) => setNumeroAssure(event.target.value)} /></label>
              <label className="grid gap-2"><span>Profession de l’assuré</span><Input value={professionAssure} onChange={(event) => setProfessionAssure(event.target.value)} /></label>
              <label className="grid gap-2"><span>Adresse de l’assuré</span><Input value={adresseAssure} onChange={(event) => setAdresseAssure(event.target.value)} /></label>
            </div>
                </div>
              </details>
              <details className="police-groupe">
                <summary>Véhicule et chauffeur<ChevronRight aria-hidden="true" /></summary>
                <div className="police-groupe-contenu">
            <div className="police-fields">
              <label className="grid gap-2"><span>Zone de tarification</span><Input value={zoneTarification} onChange={(event) => setZoneTarification(event.target.value)} /></label>
              <label className="grid gap-2"><span>Catégorie socioprofessionnelle</span><Input value={categorieSocioprofessionnelle} onChange={(event) => setCategorieSocioprofessionnelle(event.target.value)} /></label>
              <label className="grid gap-2"><span>Type de conducteur</span><Input value={typeConducteur} onChange={(event) => setTypeConducteur(event.target.value)} /></label>
              <label className="grid gap-2"><span>Première mise en circulation</span><ChampDate value={datePremiereMiseCirculation} onChange={(valeur) => setDatePremiereMiseCirculation(valeur)} /></label>
              <label className="grid gap-2"><span>Carrosserie</span><Input readOnly value={selection?.informations_police.carrosserie??""}/></label>
              <label className="grid gap-2"><span>Cylindrée (cm³)</span><Input readOnly value={selection?.informations_police.cylindree_cm3??""}/></label>
              <label className="grid gap-2"><span>Charge utile (kg)</span><Input type="number" min={0} max={100000} step={1} value={chargeUtileKg} onChange={(event) => setChargeUtileKg(Number(event.target.value))} /></label>
              <label className="grid gap-2"><span>Poids à vide (kg)</span><Input readOnly value={selection?.informations_police.poids_vide_kg??""}/></label>
              <label className="grid gap-2"><span>Poids total calculé (kg)</span><Input readOnly value={poidsTotalPolice??""}/></label>
              <label className="grid gap-2"><span>Valeur neuve (FCFA)</span><Input type="number" min={0} value={valeurNeuve} onChange={(event) => setValeurNeuve(Number(event.target.value))} /></label>
              <label className="grid gap-2"><span>Valeur vénale (FCFA)</span><Input type="number" min={0} value={valeurVenale} onChange={(event) => setValeurVenale(Number(event.target.value))} /></label>
              <label className="grid gap-2"><span>Valeur des accessoires (FCFA)</span><Input type="number" min={0} value={valeurAccessoires} onChange={(event) => setValeurAccessoires(Number(event.target.value))} /></label>
              <label className="grid gap-2 lg:col-span-2"><span>Remorque</span><Input value={remorqueDescription} onChange={(event) => setRemorqueDescription(event.target.value)} placeholder="Sans remorque ou description" /></label>
            </div>
                </div>
              </details>
              <details className="police-groupe">
                <summary>Garanties et prime<ChevronRight aria-hidden="true" /></summary>
                <div className="police-groupe-contenu">
                  <div className="police-section-titre">
                    <h3>Garanties souscrites</h3>
                    <Button type="button" size="sm" variant="outline" onClick={ajouterGarantie}><Plus />Ajouter une garantie</Button>
                  </div>
            <div className="grid gap-3">
              {detailsGaranties.map((ligne, index) => <div key={index} className="police-garantie">
                <label className="grid gap-1"><span>Garantie</span><Input value={ligne.libelle} onChange={(event) => modifierGarantie(index, "libelle", event.target.value)} /></label>
                <label className="grid gap-1"><span>Capital / montant</span><Input value={ligne.capital_montant ?? ""} onChange={(event) => modifierGarantie(index, "capital_montant", event.target.value || null)} /></label>
                <label className="grid gap-1"><span>Franchise</span><Input value={ligne.franchise ?? ""} onChange={(event) => modifierGarantie(index, "franchise", event.target.value || null)} /></label>
                <label className="grid gap-1"><span>Annuité</span><Input type="number" min={0} readOnly={fractionne} value={ligne.annuite_xaf ?? ""} onChange={(event) => modifierGarantie(index, "annuite_xaf", event.target.value ? Number(event.target.value) : null)} /></label>
                <label className="grid gap-1"><span>Prime période</span><Input type="number" min={0} readOnly={fractionne} value={ligne.prime_periode_xaf ?? ""} onChange={(event) => modifierGarantie(index, "prime_periode_xaf", event.target.value ? Number(event.target.value) : null)} /></label>
                <label className="grid gap-1"><span>Réduction</span><Input type="number" min={0} readOnly={fractionne} value={ligne.reduction_xaf} onChange={(event) => modifierGarantie(index, "reduction_xaf", Number(event.target.value))} /></label>
                <label className="grid gap-1"><span>Prime</span><Input type="number" min={0} readOnly={fractionne} value={ligne.prime_xaf ?? ""} onChange={(event) => modifierGarantie(index, "prime_xaf", event.target.value ? Number(event.target.value) : null)} /></label>
                <Button type="button" size="icon" variant="ghost" className="self-end" aria-label="Supprimer cette garantie" onClick={() => { setBrouillonModifie(true); setDetailsGaranties((courantes) => courantes.filter((_, position) => position !== index)); }}><Trash2 /></Button>
              </div>)}
              {detailsGaranties.length === 0 && <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">Ajoutez au moins une garantie pour reproduire le tableau du proforma.</p>}
            </div>
                  <h3>Décomposition de la prime</h3>
            <div className="police-fields">
              <label className="grid gap-2"><span>Prime nette (FCFA)</span><Input type="number" min={0} readOnly={fractionne} value={primeNette} onChange={(event) => setPrimeNette(Number(event.target.value))} /></label>
              <label className="grid gap-2"><span>Accessoires (FCFA)</span><Input type="number" min={0} readOnly={fractionne} value={accessoires} onChange={(event) => setAccessoires(Number(event.target.value))} /></label>
              <label className="grid gap-2"><span>Fichier ASAC (FCFA)</span><Input type="number" min={0} readOnly={fractionne} value={fichierAsac} onChange={(event) => setFichierAsac(Number(event.target.value))} /></label>
              <label className="grid gap-2"><span>Taxe 19,25 % (calculée)</span><Input type="number" value={taxes} readOnly /></label>
              <label className="grid gap-2"><span>Carte CEMAC (FCFA)</span><Input type="number" min={0} readOnly={fractionne} value={carteCemac} onChange={(event) => setCarteCemac(Number(event.target.value))} /></label>
              <label className="grid gap-2"><span>DTA (FCFA)</span><Input type="number" min={0} readOnly={fractionne} value={dta} onChange={(event) => setDta(Number(event.target.value))} /></label>
              <label className="grid gap-2"><span>Autres frais (FCFA)</span><Input type="number" min={0} readOnly={fractionne} value={autresFrais} onChange={(event) => setAutresFrais(Number(event.target.value))} /></label>
            </div>
                </div>
              </details>
              <details className="police-groupe">
                <summary>Clauses et exemplaires<ChevronRight aria-hidden="true" /></summary>
                <div className="police-groupe-contenu">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-2"><span>Territoire de couverture</span><Textarea value={territoireCouverture} onChange={(event) => setTerritoireCouverture(event.target.value)} /></label>
              <label className="grid gap-2"><span>Observations et clauses particulières</span><Textarea value={observations} onChange={(event) => setObservations(event.target.value)} /></label>
              <label className="grid gap-2"><span>Nombre d’exemplaires</span><Input type="number" min={1} max={10} value={nombreExemplaires} onChange={(event) => setNombreExemplaires(Number(event.target.value))} /></label>
            </div>
                </div>
              </details>
          </fieldset>}

          {etapePolice === 2 && projetUrl && <div className="police-projet">
            <div className="police-projet-entete">
              <span><FileText />Projet de police</span>
              <a href={projetUrl} download={`projet-police-${selection.reference}.pdf`}><Download />Télécharger le projet</a>
            </div>
            <object data={projetUrl} type="application/pdf" aria-label="Aperçu du projet de police">
              <p>Utilisez « Télécharger le projet » pour consulter le document.</p>
            </object>
          </div>}

          {etapePolice === 3 && <div className="police-emission">
            <div className="police-verification-ligne">
              <FileText aria-hidden="true" />
              <div><strong>Numéro officiel</strong><p>{numeroPolice.trim().length >= 3 ? numeroPolice.trim() : "À renseigner dans les informations du contrat"}</p></div>
              <Button size="sm" variant="ghost" disabled={Boolean(operation)} onClick={() => changeEtapePolice(1)}>Modifier</Button>
            </div>
            {selection.police_disponible && <div className="police-verification-ligne">
              <Check aria-hidden="true" />
              <div><strong>PDF officiel déposé</strong><p>{selection.police_nom_fichier || "Document disponible"}</p></div>
              {lienPolice
                ? <a href={lienPolice} target="_blank" rel="noreferrer">Ouvrir le PDF</a>
                : <Button size="sm" variant="ghost" disabled={Boolean(operation)} onClick={() => void consulterPolice()}>{operation === "consultation" ? "Préparation du lien…" : "Consulter le PDF"}</Button>}
            </div>}
            <div className="police-depot-fichier">
              <Label htmlFor="police-fichier">{selection.police_disponible ? "Remplacer le PDF officiel" : "PDF officiel"}</Label>
              <Input ref={fichierPoliceRef} id="police-fichier" type="file" accept="application/pdf,.pdf" disabled={Boolean(operation)} onChange={(event) => {
                const fichier = event.target.files?.[0] ?? null;
                setErreurPolice("");
                if (fichier && !fichier.name.toLowerCase().endsWith(".pdf")) {
                  event.target.value = "";
                  setFichierPolice(null);
                  setErreurPolice("Sélectionnez un fichier PDF.");
                  return;
                }
                setFichierPolice(fichier);
              }} />
              {fichierPolice && <p className="police-field-note">{fichierPolice.name}</p>}
            </div>
            {fractionne && suiviPolice === false && <p className="police-note"><LockKeyhole />Le règlement fractionné doit être terminé avant l’activation.</p>}
          </div>}

          {erreurPolice && <div className="police-erreur" role="alert"><TriangleAlert /><p>{erreurPolice}</p></div>}
          <div className="police-actions">
            {etapePolice === 1 ? <>
              <span className="police-action-etat" aria-live="polite">{brouillonModifie ? "Modifications à enregistrer" : "Brouillon"}</span>
              <Button variant="outline" disabled={Boolean(operation) || !dateEffetValide || !dateExpiration} onClick={() => void enregistrerBrouillon()}>
                {operation === "brouillon" && <LoaderCircle className="animate-spin" />}{operation === "brouillon" ? "Enregistrement…" : "Enregistrer le brouillon"}
              </Button>
              <Button disabled={Boolean(operation) || !dateEffetValide || !dateExpiration} onClick={() => void voirProjet()}>
                {operation === "projet" ? <LoaderCircle className="animate-spin" /> : <FileText />}{operation === "projet" ? "Génération du PDF…" : "Générer le projet PDF"}
              </Button>
            </> : <>
              <Button variant="ghost" className="police-action-retour" disabled={Boolean(operation)} onClick={() => changeEtapePolice(etapePolice - 1)}>
                <ArrowLeft />{etapePolice === 2 ? "Modifier les informations" : "Revoir le projet"}
              </Button>
              {etapePolice === 2 ? <Button onClick={() => changeEtapePolice(3)}>Passer à l’émission<ChevronRight /></Button>
                : fichierPolice || !selection.police_disponible ? <Button disabled={Boolean(operation) || !fichierPolice} onClick={() => void deposerPolice()}>
                  {operation === "depot" ? <LoaderCircle className="animate-spin" /> : <Upload />}{operation === "depot" ? "Dépôt en cours…" : "Déposer le PDF officiel"}
                </Button> : <Button disabled={Boolean(operation) || numeroPolice.trim().length < 3 || suiviPolice === false} onClick={() => setConfirmerActivation(true)}>
                  {operation === "activation" ? <LoaderCircle className="animate-spin" /> : <ShieldCheck />}{operation === "activation" ? "Activation…" : "Activer la police"}
                </Button>}
            </>}
          </div>
        </section>
        <aside className="police-synthese" aria-label="Récapitulatif du dossier">
          <h2>Récapitulatif</h2>
          <dl>
            <div><dt>Dossier</dt><dd>{selection.demande_reference}</dd></div>
            <div><dt>Assureur</dt><dd>{selection.assureur}</dd></div>
            <div><dt>Offre retenue</dt><dd>{selection.offre_reference}</dd></div>
            <div><dt>Couverture</dt><dd>{displayDate(dateEffet)} au {displayDate(dateExpiration)}</dd></div>
            <div><dt>Franchise</dt><dd>{resumeFranchise(selection.franchise_xaf, detailsGaranties)}</dd></div>
          </dl>
          <div className="police-synthese-total"><span>Prime TTC</span><strong>{money.format(primeNette + accessoires + fichierAsac + taxes + carteCemac + dta + autresFrais)}</strong></div>
        </aside>
      </div>

      <AlertDialog open={sortieDemandee} onOpenChange={setSortieDemandee}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Quitter la préparation ?</AlertDialogTitle><AlertDialogDescription>Les modifications et le fichier sélectionné seront perdus s’ils n’ont pas été enregistrés.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Rester sur le contrat</AlertDialogCancel><AlertDialogAction onClick={fermer}>Quitter</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={confirmerActivation} onOpenChange={setConfirmerActivation}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Activer la police ?</AlertDialogTitle><AlertDialogDescription>Vérifiez que le PDF déposé correspond à la police {numeroPolice.trim()} avant de confirmer.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Annuler</AlertDialogCancel><AlertDialogAction onClick={() => void activer()}>Confirmer l’activation</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>}
  </>;
}

function Summary({ label, value, alert }: { label: string; value: string; alert?: boolean }) { return <Card className="summary-card"><CardContent><span>{label}</span><strong className={alert ? "amount-due" : ""}>{value}</strong></CardContent></Card>; }

function ClaimsView({ version, utilisateur, onOpen }: { version:number; utilisateur:UtilisateurBackoffice; onOpen:(reference:string)=>void }) {
  const [sinistres,setSinistres]=useState<ResumeSinistre[]>([]);
  const [chargement,setChargement]=useState(true);
  const [recherche,setRecherche]=useState("");
  const [filtre,setFiltre]=useState<"tous"|StatutSinistre>("tous");
  useEffect(()=>{let actif=true;apiBackoffice.listerSinistres(filtre==="tous"?undefined:{statut:filtre}).then((liste)=>{if(actif)setSinistres(liste);}).catch((cause)=>{if(actif)toast.error(cause instanceof Error?cause.message:"Impossible de charger les sinistres.");}).finally(()=>{if(actif)setChargement(false);});return()=>{actif=false};},[version,filtre]);
  const lignes=sinistres.filter((sinistre)=>`${sinistre.reference} ${sinistre.client.nom_complet} ${sinistre.client.adresse_email} ${sinistre.contrat_reference}`.toLowerCase().includes(recherche.toLowerCase()));
  return <><PageHeading eyebrow="Gestion" title="Sinistres" subtitle="Les déclarations du portail apparaissent ici automatiquement." action={<Badge variant="secondary">{sinistres.filter((item)=>item.statut==="declare").length} à prendre en charge</Badge>}/><div className="toolbar"><div className="filter-search"><Search/><Input value={recherche} onChange={(event)=>setRecherche(event.target.value)} placeholder="Référence, client ou police…"/></div><Select value={filtre} onValueChange={(valeur)=>{setChargement(true);setFiltre(valeur as "tous"|StatutSinistre);}}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent><SelectItem value="tous">Tous les statuts</SelectItem>{chaineStatutsSinistres.map((etape)=><SelectItem key={etape.statut} value={etape.statut}>{etape.libelle}</SelectItem>)}</SelectContent></Select><span className="result-count">{lignes.length} sinistre(s)</span></div>{chargement?<div className="loading-state"><LoaderCircle className="animate-spin"/>Chargement des sinistres…</div>:<TableCard><Table><TableHeader><TableRow><TableHead>Référence</TableHead><TableHead>Client</TableHead><TableHead>Police</TableHead><TableHead>Sinistre</TableHead><TableHead>Date</TableHead><TableHead>Responsable</TableHead><TableHead>Statut</TableHead></TableRow></TableHeader><TableBody>{lignes.map((sinistre)=><TableRow key={sinistre.id} className="clickable-row" role="button" tabIndex={0} onClick={()=>onOpen(sinistre.reference)} onKeyDown={(event)=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();onOpen(sinistre.reference);}}}><TableCell className="ref-cell">{sinistre.reference}</TableCell><TableCell><strong>{sinistre.client.nom_complet}</strong><small>{sinistre.client.adresse_email} · {sinistre.client.numero_telephone}</small></TableCell><TableCell>{sinistre.contrat_reference}</TableCell><TableCell><strong>{sinistre.type_sinistre}</strong><small>{sinistre.libelle_produit} · {sinistre.lieu}</small></TableCell><TableCell>{displayDate(sinistre.date_sinistre)}</TableCell><TableCell>{sinistre.responsable?<><strong>{sinistre.responsable.id===utilisateur.id?"Vous":sinistre.responsable.nom_complet}</strong><small>{sinistre.responsable.role==="gestionnaire"?"Gestionnaire":"Administration"}</small></>:<Badge variant="outline">File commune</Badge>}</TableCell><TableCell><StatusBadge value={libellesStatutsSinistres[sinistre.statut]}/></TableCell></TableRow>)}</TableBody></Table>{lignes.length===0&&<div className="request-empty-state"><TriangleAlert/><strong>Aucun sinistre pour ce filtre</strong><span>Les nouvelles déclarations apparaîtront ici en temps réel.</span></div>}</TableCard>}</>;
}

function ClaimDetailView({ reference, version, utilisateur, onBack }: { reference:string; version:number; utilisateur:UtilisateurBackoffice; onBack:()=>void }) {
  const [detail,setDetail]=useState<DetailSinistre|null>(null);
  const [chargement,setChargement]=useState(true);
  const [erreur,setErreur]=useState("");
  const [actionEnCours,setActionEnCours]=useState<string|null>(null);
  const [intervenants,setIntervenants]=useState<IntervenantDemande[]>([]);
  const [responsableCible,setResponsableCible]=useState("");
  const [motif,setMotif]=useState("");
  const estGestionnaire=utilisateur.role==="admin"||utilisateur.role==="super_admin";
  const estResponsable=detail?.responsable?.id===utilisateur.id;
  useEffect(()=>{let actif=true;apiBackoffice.obtenirSinistre(reference).then((sinistre)=>{if(!actif)return;setErreur("");setDetail(sinistre);setResponsableCible(sinistre.responsable?.id??"");}).catch((cause)=>{if(!actif)return;setErreur(cause instanceof Error?cause.message:"Impossible d’ouvrir le sinistre.");}).finally(()=>{if(actif)setChargement(false);});return()=>{actif=false};},[reference,version]);
  useEffect(()=>{if(!estGestionnaire)return;let actif=true;apiBackoffice.listerIntervenantsDemandes().then((liste)=>{if(actif)setIntervenants(liste);}).catch(()=>undefined);return()=>{actif=false};},[estGestionnaire]);
  const appliquer=(sinistre:DetailSinistre)=>{setDetail(sinistre);setResponsableCible(sinistre.responsable?.id??"");setMotif("");};
  const executer=async(action:string,operation:()=>Promise<DetailSinistre>,message:string)=>{setActionEnCours(action);try{appliquer(await operation());toast.success(message);}catch(cause){toast.error(cause instanceof Error?cause.message:"Opération impossible.");try{appliquer(await apiBackoffice.obtenirSinistre(reference));}catch{}}finally{setActionEnCours(null);}};
  const declaration=objetDemande(detail?.donnees.declaration_automobile);
  const documents=Array.isArray(detail?.donnees.documents)?detail.donnees.documents:[];
  return <div className="request-page"><button type="button" className="request-page-back" onClick={onBack}><ArrowLeft/>Retour aux sinistres</button>{chargement&&!detail?<div className="loading-state request-page-loading"><LoaderCircle className="animate-spin"/>Chargement du sinistre…</div>:erreur&&!detail?<div className="request-page-error"><TriangleAlert/><div><strong>Le sinistre n’a pas pu être chargé</strong><span>{erreur}</span></div><Button variant="outline" onClick={onBack}>Revenir à la liste</Button></div>:detail&&<><header className="request-page-header"><div><p className="eyebrow">Dossier sinistre</p><h1>{detail.reference}</h1><p>{detail.client.nom_complet} · déclaré le {new Date(detail.cree_le).toLocaleString("fr-FR",{dateStyle:"long",timeStyle:"short"})}</p></div><div className="request-page-badges"><Badge variant="secondary">{detail.libelle_produit}</Badge><StatusBadge value={libellesStatutsSinistres[detail.statut]}/></div></header><div className="request-page-grid"><main className="request-page-main"><div className="request-dossier-content"><section className="request-client-card"><div className="request-client-avatar">{detail.client.nom_complet.split(" ").slice(0,2).map((partie)=>partie[0]).join("")}</div><div><p className="eyebrow">Client</p><h3>{detail.client.nom_complet}</h3><span>{detail.client.adresse_email} · {detail.client.numero_telephone}</span></div></section><section><p className="eyebrow">Événement déclaré</p><div className="request-info-stack"><GroupeInformations titre="Informations principales" donnees={{contrat:detail.contrat_reference,produit:detail.libelle_produit,type_sinistre:detail.type_sinistre,date_sinistre:detail.date_sinistre,lieu:detail.lieu,description:detail.description}}/>{Object.keys(declaration).length>0&&<GroupeInformations titre="Déclaration automobile complète" donnees={declaration}/>}<article className="request-info-group"><h4>Documents du sinistre</h4><ListeDocumentsClient documents={documents} demandeReference={reference} peutDecider={false} onActualiser={async()=>appliquer(await apiBackoffice.obtenirSinistre(reference))}/></article></div></section></div></main><aside className="request-page-aside"><Card className="request-page-panel"><CardContent className="p-0"><p className="eyebrow">Prise en charge</p>{detail.responsable?<><div className="request-owner"><div><span>Responsable actuel</span><strong>{estResponsable?"Vous":detail.responsable.nom_complet}</strong><small>{detail.prise_en_charge_le&&`Depuis le ${new Date(detail.prise_en_charge_le).toLocaleString("fr-FR",{dateStyle:"medium",timeStyle:"short"})}`}</small></div>{estGestionnaire&&<Button variant="outline" disabled={Boolean(actionEnCours)} onClick={()=>void executer("liberation",()=>apiBackoffice.libererSinistre(reference),"Le sinistre est retourné dans la file commune.")}>{actionEnCours==="liberation"&&<LoaderCircle className="animate-spin"/>}Libérer</Button>}</div>{estResponsable&&!estGestionnaire&&<p className="request-lock-note"><LockKeyhole/>Cette prise en charge est définitive. Seul un administrateur peut libérer ou réaffecter ce sinistre.</p>}</>:<div className="request-claim"><div><strong>Ce sinistre est dans la file commune.</strong><span>Le premier utilisateur qui le prend devient son responsable.</span></div><Button disabled={Boolean(actionEnCours)} onClick={()=>void executer("prise",()=>apiBackoffice.prendreEnChargeSinistre(reference),"Le sinistre vous est maintenant affecté.")}>{actionEnCours==="prise"&&<LoaderCircle className="animate-spin"/>}Prendre en charge</Button></div>}{detail.responsable&&estGestionnaire&&<div className="request-reassign"><Label>Réaffectation exceptionnelle</Label><Select value={responsableCible} onValueChange={setResponsableCible}><SelectTrigger className="w-full"><SelectValue placeholder="Choisir un responsable"/></SelectTrigger><SelectContent>{intervenants.map((intervenant)=><SelectItem key={intervenant.id} value={intervenant.id}>{intervenant.nom_complet}</SelectItem>)}</SelectContent></Select><Textarea value={motif} onChange={(event)=>setMotif(event.target.value)} placeholder="Motif obligatoire"/><Button disabled={!responsableCible||responsableCible===detail.responsable.id||motif.trim().length<3||Boolean(actionEnCours)} onClick={()=>void executer("reaffectation",()=>apiBackoffice.reaffecterSinistre(reference,responsableCible,motif),"Le sinistre a été réaffecté.")}>Réaffecter</Button></div>}</CardContent></Card><Card className="request-page-panel"><CardContent className="p-0"><p className="eyebrow">Avancement automatique</p><ParcoursSinistre statut={detail.statut}/>{detail.prochain_statut&&detail.responsable&&(estResponsable||estGestionnaire)&&<Button className="w-full" disabled={Boolean(actionEnCours)} onClick={()=>void executer("avancement",()=>apiBackoffice.avancerSinistre(reference),`Le sinistre passe à l’étape « ${libellesStatutsSinistres[detail.prochain_statut!] } ».`)}>{actionEnCours==="avancement"&&<LoaderCircle className="animate-spin"/>}Passer à l’étape suivante</Button>}</CardContent></Card></aside></div></>}</div>;
}

function ReportsView({ version }: { version: number }) {
  const [rapport,setRapport]=useState<RapportActiviteBackoffice|null>(null);
  const [erreur,setErreur]=useState("");
  useEffect(()=>{let actif=true;apiBackoffice.obtenirRapportActivite().then((resultat)=>{if(actif){setRapport(resultat);setErreur("");}}).catch((cause)=>{if(actif)setErreur(cause instanceof Error?cause.message:"Impossible de charger les rapports.");});return()=>{actif=false};},[version]);
  if(!rapport&&!erreur)return <div className="dashboard-skeleton" aria-label="Chargement des rapports"><div className="skeleton skeleton--heading"/><div className="report-grid"><div className="skeleton skeleton--panel"/><div className="skeleton skeleton--panel"/><div className="skeleton skeleton--panel"/><div className="skeleton skeleton--panel"/></div></div>;
  if(!rapport)return <div className="request-page-error"><TriangleAlert/><div><strong>Les rapports n’ont pas pu être chargés</strong><span>{erreur}</span></div><Button variant="outline" onClick={()=>window.location.reload()}>Réessayer</Button></div>;
  const evolution=rapport.evolution_mensuelle.map((element)=>({...element,mois:new Intl.DateTimeFormat("fr-FR",{month:"short",year:"2-digit"}).format(new Date(`${element.mois}-01T12:00:00`))}));
  const couleurs=["#1b6eb7","#43b6b7","#6c66d8","#e2a33a","#80a1bd","#3e9c67","#d85f5f","#845ec2","#2f8195"];
  const repartition=(titre:string,surtitre:string,donnees:Array<{libelle:string;valeur:number}>)=><Card className="report-card"><CardContent><div className="section-title-row"><div><p className="eyebrow">{surtitre}</p><h2>{titre}</h2></div><strong>{donnees.reduce((total,item)=>total+item.valeur,0)}</strong></div>{donnees.length?<div className="report-chart"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={donnees} dataKey="valeur" nameKey="libelle" innerRadius={48} outerRadius={80} paddingAngle={3}>{donnees.map((item,index)=><Cell key={item.libelle} fill={couleurs[index%couleurs.length]}/>)}</Pie><ChartTooltip/><Legend/></PieChart></ResponsiveContainer></div>:<div className="dashboard-empty"><Inbox/><span>Aucune donnée enregistrée</span></div>}</CardContent></Card>;
  return <><PageHeading eyebrow="Pilotage" title="Rapports" subtitle="Indicateurs calculés exclusivement à partir des clients, demandes, documents et sinistres enregistrés." action={<div className="period-pill">Données en direct</div>}/>{erreur&&<div className="dashboard-warning"><TriangleAlert/>La dernière actualisation a échoué. Les données précédentes restent affichées.</div>}<section className="kpi-strip"><span><b>{rapport.indicateurs.clients_total}</b>comptes clients</span><span><b>{rapport.indicateurs.demandes_total}</b>demandes reçues</span><span><b>{rapport.indicateurs.sinistres_ouverts}</b>sinistres ouverts</span><span><b>{rapport.indicateurs.documents_correction_requise}</b>documents à corriger</span></section><div className="report-grid"><Card className="report-card"><CardContent><div className="section-title-row"><div><p className="eyebrow">Activité réelle</p><h2>Évolution sur douze mois</h2></div></div><div className="report-chart"><ResponsiveContainer width="100%" height="100%"><LineChart data={evolution}><CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="mois"/><YAxis allowDecimals={false}/><ChartTooltip/><Legend/><Line type="monotone" dataKey="clients" name="Nouveaux clients" stroke="#1b6eb7" strokeWidth={3}/><Line type="monotone" dataKey="demandes" name="Demandes" stroke="#43b6b7" strokeWidth={3}/><Line type="monotone" dataKey="sinistres" name="Sinistres" stroke="#e2a33a" strokeWidth={3}/></LineChart></ResponsiveContainer></div></CardContent></Card>{repartition("Demandes par statut","Demandes",rapport.repartition_demandes)}{repartition("Sinistres par statut","Sinistres",rapport.repartition_sinistres)}{repartition("Documents par statut","Documents",rapport.repartition_documents)}</div><section className="kpi-strip"><span><b>{rapport.indicateurs.demandes_finalisees}</b>demandes finalisées</span><span><b>{rapport.indicateurs.sinistres_total}</b>sinistres déclarés</span><span><b>{rapport.indicateurs.documents_total}</b>documents enregistrés</span><span><b>{rapport.indicateurs.demandes_total-rapport.indicateurs.demandes_finalisees}</b>demandes en cours</span></section></>;
}

function GenericView({ module, data }: { module: ModuleId; data: DemoData }) {
  if (module === "activities") return <><PageHeading eyebrow="CRM" title="Activités" subtitle="Historique récent des échanges et actions de l’équipe."/><TableCard><Table><TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Client</TableHead><TableHead>Type</TableHead><TableHead>Activité</TableHead><TableHead>Responsable</TableHead></TableRow></TableHeader><TableBody>{data.activities.slice(0,45).map((item) => <TableRow key={item.id}><TableCell>{displayDate(item.date)}</TableCell><TableCell>{data.clients.find((c)=>c.id===item.clientId)?.name}</TableCell><TableCell><StatusBadge value={item.type}/></TableCell><TableCell>{item.label}</TableCell><TableCell>{item.author}</TableCell></TableRow>)}</TableBody></Table></TableCard></>;
  if (module === "products") return <><PageHeading eyebrow="Production" title="Produits" subtitle="Catalogue de produits proposés par les compagnies partenaires."/><div className="product-grid">{products.map((product)=><Card key={product.id} className="product-card"><CardContent><span className="product-icon"><ShieldCheck/></span><p>{product.category}</p><h2>{product.name}</h2><div><span>{product.policies} polices</span><strong>{shortMoney(product.premium)}</strong></div></CardContent></Card>)}</div></>;
  if (module === "companies") return <><PageHeading eyebrow="Partenaires" title="Compagnies" subtitle="Contacts, portefeuilles et modes de traitement simulés."/><TableCard><Table><TableHeader><TableRow><TableHead>Compagnie</TableHead><TableHead>Contact</TableHead><TableHead>Téléphone</TableHead><TableHead>Produits</TableHead><TableHead>Polices</TableHead><TableHead>Prime totale</TableHead><TableHead>Commission moyenne</TableHead><TableHead>Traitement</TableHead></TableRow></TableHeader><TableBody>{companies.map((company)=>{const policies=data.policies.filter((p)=>p.companyId===company.id);return <TableRow key={company.id}><TableCell><strong>{company.name}</strong></TableCell><TableCell>{company.contact}<small>{company.email}</small></TableCell><TableCell>{company.phone}</TableCell><TableCell>{company.products.join(", ")}</TableCell><TableCell>{policies.length}</TableCell><TableCell>{shortMoney(policies.reduce((s,p)=>s+p.premium,0))}</TableCell><TableCell>{company.rate}%</TableCell><TableCell><StatusBadge value={company.mode}/></TableCell></TableRow>})}</TableBody></Table></TableCard></>;
  if (module === "transmissions") return <><PageHeading eyebrow="Partenaires" title="Transmissions assureurs" subtitle="Bordereaux et dossiers transmis aux compagnies."/><TableCard><Table><TableHeader><TableRow><TableHead>Référence</TableHead><TableHead>Compagnie</TableHead><TableHead>Date opération</TableHead><TableHead>Date transmission</TableHead><TableHead>Dossiers</TableHead><TableHead>Montant</TableHead><TableHead>Statut</TableHead></TableRow></TableHeader><TableBody>{data.transmissions.map((item)=><TableRow key={item.id}><TableCell className="ref-cell">{item.id}</TableCell><TableCell>{companyName(item.companyId)}</TableCell><TableCell>{displayDate(item.operationDate)}</TableCell><TableCell>{displayDate(item.sentDate)}</TableCell><TableCell>{item.files}</TableCell><TableCell>{shortMoney(item.amount)}</TableCell><TableCell><StatusBadge value={item.status}/></TableCell></TableRow>)}</TableBody></Table></TableCard></>;
  if (module === "documents") return <><PageHeading eyebrow="Gestion" title="Documents" subtitle="Bibliothèque documentaire fictive, sans donnée sensible réelle."/><div className="document-grid">{data.documents.slice(0,30).map((doc)=><button className="document-card" key={doc.id}><span><Files/></span><div><strong>{doc.name}</strong><small>{doc.type} · {data.clients.find((c)=>c.id===doc.clientId)?.name}</small><small>Ajouté le {displayDate(doc.date)} par {doc.addedBy}</small></div></button>)}</div></>;
  if (module === "users") return <><PageHeading eyebrow="Administration" title="Utilisateurs" subtitle="Équipe fictive et rôles affectés dans la démonstration." action={<Button><Plus/>Ajouter un utilisateur</Button>}/><div className="user-grid">{users.map((user)=><Card className="user-card" key={user.email}><CardContent><div className="user-avatar">{user.name.split(" ").map((n)=>n[0]).join("").slice(0,2)}</div><div><strong>{user.name}</strong><span>{user.email}</span><Badge variant="secondary">{user.role}</Badge></div><StatusBadge value={user.status}/></CardContent></Card>)}</div></>;
  if (module === "roles") { const roles=["Administrateur","Responsable courtage","Conseiller","Production","Comptabilité","Sinistres"]; return <><PageHeading eyebrow="Administration" title="Rôles & permissions" subtitle="Vue de démonstration des autorisations par profil."/><TableCard><Table><TableHeader><TableRow><TableHead>Rôle</TableHead>{["Clients","Production","Finance","Sinistres","Administration"].map((h)=><TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader><TableBody>{roles.map((role,i)=><TableRow key={role}><TableCell><strong>{role}</strong></TableCell>{[0,1,2,3,4].map((p)=><TableCell key={p}>{i===0 || p===i-1 || (i===1&&p<4) ? <Check className="permission-check"/> : <span className="permission-empty">—</span>}</TableCell>)}</TableRow>)}</TableBody></Table></TableCard></> }
  if (module === "settings") return <><PageHeading eyebrow="Administration" title="Paramètres" subtitle="Préférences générales de la démonstration."/><Card className="settings-card"><CardContent><div><Label>Nom affiché</Label><Input defaultValue="Gestion du courtage"/></div><div><Label>Devise</Label><Input defaultValue="FCFA (XAF)" disabled/></div><div><Label>Délai d’alerte renouvellement</Label><Input defaultValue="30 jours"/></div><div><Label>Adresse de notification</Label><Input defaultValue="direction@demonstration.local"/></div><Button onClick={()=>toast.success("Paramètres de démonstration enregistrés")}>Enregistrer les paramètres</Button></CardContent></Card></>;
  return <><PageHeading eyebrow="Production" title="Transactions de police" subtitle="Souscriptions, avenants, modifications et renouvellements."/><TableCard><Table><TableHeader><TableRow><TableHead>Référence</TableHead><TableHead>Police</TableHead><TableHead>Client</TableHead><TableHead>Type</TableHead><TableHead>Date d’effet</TableHead><TableHead>Prime associée</TableHead><TableHead>Statut</TableHead></TableRow></TableHeader><TableBody>{data.policies.slice(0,35).map((policy,index)=><TableRow key={policy.id}><TableCell className="ref-cell">TRX-{String(index+1).padStart(3,"0")}</TableCell><TableCell>{policy.id}</TableCell><TableCell>{data.clients.find((c)=>c.id===policy.clientId)?.name}</TableCell><TableCell>{["Nouvelle souscription","Avenant","Modification","Renouvellement","Suspension","Résiliation"][index%6]}</TableCell><TableCell>{displayDate(policy.startDate)}</TableCell><TableCell>{shortMoney(policy.premium)}</TableCell><TableCell><StatusBadge value={index%7===0?"En préparation":"Validée"}/></TableCell></TableRow>)}</TableBody></Table></TableCard></>;
}

function ClientSheet({ client, onClose }: { client: ClientBackoffice | null; onClose: () => void }) {
  if (!client) return null;
  const statut = client.statut === "en_attente_verification" ? "En attente de vérification" : client.statut === "bloque" ? "Bloqué" : "Actif";
  return <Sheet open={!!client} onOpenChange={(open)=>!open&&onClose()}><SheetContent className="detail-sheet"><SheetHeader><div className="detail-kicker">Compte client</div><SheetTitle>{client.nom_complet}</SheetTitle><SheetDescription>{client.adresse_email} · {client.numero_telephone || "Téléphone non renseigné"}</SheetDescription></SheetHeader><div className="sheet-body"><section className="detail-stats"><Summary label="Demandes" value={String(client.nombre_demandes)}/><Summary label="Documents" value={String(client.nombre_documents)}/><Summary label="Sinistres" value={String(client.nombre_sinistres)}/><Summary label="Statut" value={statut}/></section><div className="info-grid"><Info label="Adresse e-mail" value={client.adresse_email}/><Info label="Téléphone" value={client.numero_telephone || "Non renseigné"}/><Info label="Ville" value={client.ville || "Non renseignée"}/><Info label="Adresse" value={client.adresse || "Non renseignée"}/><Info label="Inscrit le" value={displayDate(client.cree_le)}/><Info label="Identifiant" value={client.id}/></div></div></SheetContent></Sheet>;
}

function PolicySheet({ policy, data, onClose }: { policy: Policy | null; data: DemoData; onClose: () => void }) {
  if(!policy)return null; const client=data.clients.find((c)=>c.id===policy.clientId); const invoice=data.invoices.find((i)=>i.policyId===policy.id); const claimRows=data.claims.filter((c)=>c.policyId===policy.id);
  return <Sheet open={!!policy} onOpenChange={(open)=>!open&&onClose()}><SheetContent className="detail-sheet"><SheetHeader><div className="detail-kicker">{policy.id} · {companyName(policy.companyId)}</div><SheetTitle>{policy.product}</SheetTitle><SheetDescription>{client?.name} · échéance {displayDate(policy.endDate)}</SheetDescription></SheetHeader><div className="sheet-body"><section className="policy-hero"><div><span>Prime annuelle</span><strong>{shortMoney(policy.premium)}</strong></div><StatusBadge value={policy.status}/></section><Tabs defaultValue="overview"><TabsList variant="line" className="detail-tabs"><TabsTrigger value="overview">Vue d’ensemble</TabsTrigger><TabsTrigger value="risk">Risques & garanties</TabsTrigger><TabsTrigger value="finance">Factures & paiements</TabsTrigger><TabsTrigger value="claims">Sinistres</TabsTrigger></TabsList><TabsContent value="overview"><div className="info-grid"><Info label="Assuré" value={policy.insured}/><Info label="Conseiller" value={policy.advisor}/><Info label="Date d’effet" value={displayDate(policy.startDate)}/><Info label="Expiration" value={displayDate(policy.endDate)}/><Info label="Compagnie" value={companyName(policy.companyId)}/><Info label="Proposition" value={policy.proposalId ?? "Souscription directe"}/></div><Timeline rows={[{date:policy.startDate,label:"Nouvelle souscription créée",meta:policy.advisor},{date:policy.startDate,label:"Police émise par la compagnie",meta:companyName(policy.companyId)},{date:policy.startDate,label:"Facture générée",meta:invoice?.id??""}]}/></TabsContent><TabsContent value="risk"><Card className="risk-card"><CardContent><p className="eyebrow">Risque assuré</p><h3>{policy.risk}</h3><p>{policy.riskDetails}</p></CardContent></Card><div className="guarantee-list">{policy.guarantees.map((g,index)=><div key={g}><span><Check/></span><div><strong>{g}</strong><small>Montant garanti : {shortMoney(5_000_000+index*3_500_000)} · Franchise : {shortMoney(50_000+index*10_000)}</small></div></div>)}</div></TabsContent><TabsContent value="finance">{invoice&&<MiniTable headers={["Facture","Montant","Payé","Solde","Statut"]} rows={[[invoice.id,shortMoney(invoice.amount),shortMoney(invoice.paid),shortMoney(invoice.amount-invoice.paid),invoice.status]]}/>}</TabsContent><TabsContent value="claims"><MiniTable headers={["Sinistre","Type","Date","Statut"]} rows={claimRows.map((c)=>[c.id,c.type,displayDate(c.date),c.status])}/></TabsContent></Tabs></div></SheetContent></Sheet>;
}

function Info({ label, value }: { label:string; value:string }) { return <div className="info-item"><span>{label}</span><strong>{value}</strong></div>; }
function MiniTable({ headers, rows }: { headers:string[]; rows:string[][] }) { return <div className="mini-table"><div>{headers.map((h)=><strong key={h}>{h}</strong>)}</div>{rows.length?rows.map((row,index)=><div key={index}>{row.map((cell,i)=><span key={`${cell}-${i}`}>{cell}</span>)}</div>):<p>Aucun élément pour cette section.</p>}</div>; }
function Timeline({ rows }: { rows:Array<{date:string;label:string;meta:string}> }) { return <div className="timeline"><h3>Historique récent</h3>{rows.map((row,index)=><div key={`${row.date}-${index}`}><span/><div><strong>{row.label}</strong><small>{displayDate(row.date)} · {row.meta}</small></div></div>)}</div>; }

function ProposalDialog({ proposal, data, onClose, onRecommend, onAddOffer, onConvert }: { proposal:Proposal|null; data:DemoData; onClose:()=>void; onRecommend:(proposalId:string,offerId:string)=>void; onAddOffer:(proposalId:string)=>void; onConvert:(proposal:Proposal)=>void }) {
  if(!proposal)return null; const client=data.clients.find((c)=>c.id===proposal.clientId); return <Dialog open={!!proposal} onOpenChange={(open)=>!open&&onClose()}><DialogContent className="proposal-dialog"><DialogHeader><DialogTitle>{proposal.id} · {client?.name}</DialogTitle><DialogDescription>{proposal.product} · {displayDate(proposal.date)} · {proposal.advisor}</DialogDescription></DialogHeader><div className="proposal-meta"><StatusBadge value={proposal.status}/><span>{proposal.offers.length} offres comparées</span></div><div className="comparison-table"><div className="comparison-row comparison-row--head"><span>Compagnie</span><span>Prime nette</span><span>Taxes & frais</span><span>Prime totale</span><span>Franchise</span><span>Garanties</span><span>Commission</span><span>Choix</span></div>{proposal.offers.map((offer)=><div className={`comparison-row ${offer.recommended?"is-recommended":""}`} key={offer.id}><span><strong>{companyName(offer.companyId)}</strong>{offer.recommended&&<small>Recommandée</small>}</span><span>{shortMoney(offer.netPremium)}</span><span>{shortMoney(offer.taxes+offer.fees)}</span><span><strong>{shortMoney(offer.total)}</strong></span><span>{shortMoney(offer.deductible)}</span><span>{offer.guarantees.length} garanties</span><span>{offer.commissionRate}%</span><span><Button size="sm" variant={offer.recommended?"secondary":"outline"} onClick={()=>onRecommend(proposal.id,offer.id)}>{offer.recommended?<Check/>:"Choisir"}</Button></span></div>)}</div><div className="recommendation"><Sparkles/><div><strong>Recommandation du courtier</strong><p>{proposal.recommendation}</p></div></div><DialogFooter className="justify-between"><Button variant="outline" onClick={()=>onAddOffer(proposal.id)}><Plus/>Ajouter une offre</Button><div className="flex gap-2"><Button variant="outline" onClick={onClose}>Fermer</Button><Button onClick={()=>onConvert(proposal)}>Transformer en police</Button></div></DialogFooter></DialogContent></Dialog>;
}

function OpportunityDialog({ opportunity, data, onClose, onStage }: { opportunity:Opportunity|null; data:DemoData; onClose:()=>void; onStage:(stage:Opportunity["stage"])=>void }) {
  if(!opportunity)return null; const client=data.clients.find((c)=>c.id===opportunity.clientId); return <Dialog open={!!opportunity} onOpenChange={(open)=>!open&&onClose()}><DialogContent className="wide-dialog"><DialogHeader><DialogTitle>{opportunity.id} · {client?.name}</DialogTitle><DialogDescription>{opportunity.product} · créée le {displayDate(opportunity.createdAt)}</DialogDescription></DialogHeader><div className="detail-stats"><Summary label="Prime estimée" value={shortMoney(opportunity.estimatedPremium)}/><Summary label="Probabilité" value={`${opportunity.probability}%`}/><Summary label="Commission estimée" value={shortMoney(opportunity.commission)}/></div><div className="info-grid"><Info label="Conseiller" value={opportunity.advisor}/><Info label="Statut" value={opportunity.stage}/><Info label="Prochaine relance" value={displayDate(opportunity.nextAction)}/><Info label="Besoin" value={opportunity.need}/></div><Tabs defaultValue="info"><TabsList><TabsTrigger value="info">Informations</TabsTrigger><TabsTrigger value="documents">Documents</TabsTrigger><TabsTrigger value="activities">Activités</TabsTrigger><TabsTrigger value="notes">Notes</TabsTrigger></TabsList><TabsContent value="info"><p className="dialog-copy">Le client souhaite comparer plusieurs niveaux de couverture avant décision.</p></TabsContent><TabsContent value="documents"><p className="dialog-copy">3 documents de préparation sont disponibles.</p></TabsContent><TabsContent value="activities"><Timeline rows={[{date:opportunity.createdAt,label:"Opportunité créée",meta:opportunity.advisor},{date:opportunity.nextAction,label:"Relance planifiée",meta:"À venir"}]}/></TabsContent><TabsContent value="notes"><Textarea defaultValue="Privilégier une offre avec assistance et franchise maîtrisée."/></TabsContent></Tabs><DialogFooter><Button variant="outline" onClick={()=>onStage("Perdu")}>Marquer comme perdue</Button><Button variant="outline" onClick={()=>toast.success("Activité ajoutée")}>Ajouter une activité</Button><Button onClick={()=>onStage("Gagné")}>Marquer comme gagnée</Button></DialogFooter></DialogContent></Dialog>;
}

function ClaimDialog({ claim, data, onClose, onStatus }: { claim:Claim|null; data:DemoData; onClose:()=>void; onStatus:(status:Claim["status"])=>void }) {
  if(!claim)return null; return <Dialog open={!!claim} onOpenChange={(open)=>!open&&onClose()}><DialogContent className="wide-dialog"><DialogHeader><DialogTitle>{claim.id} · {claim.type}</DialogTitle><DialogDescription>{data.clients.find((c)=>c.id===claim.clientId)?.name} · {claim.policyId}</DialogDescription></DialogHeader><div className="claim-status-row"><StatusBadge value={claim.status}/><Select value={claim.status} onValueChange={(value)=>onStatus(value as Claim["status"])}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent>{claimStatusList.map((status)=><SelectItem key={status} value={status}>{status}</SelectItem>)}</SelectContent></Select></div><Timeline rows={claim.timeline.map((item)=>({...item,meta:claim.advisor}))}/><DialogFooter><Button variant="outline" onClick={()=>toast.success("Relance sinistre enregistrée")}>Ajouter une relance</Button><Button onClick={onClose}>Terminer</Button></DialogFooter></DialogContent></Dialog>;
}

type CreationClient = { nom_complet:string; adresse_email:string; numero_telephone:string; adresse:string; ville:string; mot_de_passe_initial:string };
function CreateClientDialog({ open, onClose, onCreate }: { open:boolean; onClose:()=>void; onCreate:(entree:CreationClient)=>Promise<void> }) {
  const [formulaire,setFormulaire]=useState<CreationClient>({nom_complet:"",adresse_email:"",numero_telephone:"",adresse:"",ville:"",mot_de_passe_initial:""});
  const [envoi,setEnvoi]=useState(false);
  const changer=(champ:keyof CreationClient,value:string)=>setFormulaire((courant)=>({...courant,[champ]:value}));
  const valide=formulaire.nom_complet.trim().length>=2&&formulaire.adresse_email.includes("@")&&formulaire.numero_telephone.replace(/\D/g,"").length>=8&&formulaire.mot_de_passe_initial.length>=15;
  const soumettre=async()=>{if(!valide||envoi)return;setEnvoi(true);try{await onCreate(formulaire);setFormulaire({nom_complet:"",adresse_email:"",numero_telephone:"",adresse:"",ville:"",mot_de_passe_initial:""});}finally{setEnvoi(false)}};
  return <Dialog open={open} onOpenChange={(value)=>!value&&onClose()}><DialogContent><DialogHeader><DialogTitle>Créer un compte client</DialogTitle><DialogDescription>Cette action est réservée au super-administrateur. Le compte sera actif immédiatement.</DialogDescription></DialogHeader><div className="grid gap-3 sm:grid-cols-2"><div className="sm:col-span-2"><Label>Nom complet</Label><Input value={formulaire.nom_complet} onChange={(e)=>changer("nom_complet",e.target.value)} placeholder="Nom et prénoms"/></div><div><Label>Adresse e-mail</Label><Input type="email" value={formulaire.adresse_email} onChange={(e)=>changer("adresse_email",e.target.value)} placeholder="client@exemple.com"/></div><div><Label>Numéro de téléphone</Label><Input value={formulaire.numero_telephone} onChange={(e)=>changer("numero_telephone",e.target.value)} placeholder="+237 …"/></div><div><Label>Ville</Label><Input value={formulaire.ville} onChange={(e)=>changer("ville",e.target.value)}/></div><div><Label>Adresse</Label><Input value={formulaire.adresse} onChange={(e)=>changer("adresse",e.target.value)}/></div><div className="sm:col-span-2"><Label>Mot de passe initial</Label><Input type="password" minLength={15} value={formulaire.mot_de_passe_initial} onChange={(e)=>changer("mot_de_passe_initial",e.target.value)} placeholder="15 caractères minimum"/></div></div><DialogFooter><Button variant="outline" onClick={onClose}>Annuler</Button><Button disabled={!valide||envoi} onClick={()=>void soumettre()}>{envoi?"Création…":"Créer le compte"}</Button></DialogFooter></DialogContent></Dialog>;
}

function CreateOpportunityDialog({ open, data, onClose, onCreate }: { open:boolean; data:DemoData; onClose:()=>void; onCreate:(clientId:string,product:string)=>void }) { const [clientId,setClientId]=useState(data.clients[0].id);const [product,setProduct]=useState(products[0].name);return <Dialog open={open} onOpenChange={(value)=>!value&&onClose()}><DialogContent><DialogHeader><DialogTitle>Nouvelle opportunité</DialogTitle><DialogDescription>Créez une affaire commerciale dans l’étape Découverte.</DialogDescription></DialogHeader><Label>Client</Label><Select value={clientId} onValueChange={setClientId}><SelectTrigger className="w-full"><SelectValue/></SelectTrigger><SelectContent>{data.clients.slice(0,40).map((c)=><SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent></Select><Label>Produit</Label><Select value={product} onValueChange={setProduct}><SelectTrigger className="w-full"><SelectValue/></SelectTrigger><SelectContent>{products.map((p)=><SelectItem key={p.id} value={p.name}>{p.name}</SelectItem>)}</SelectContent></Select><DialogFooter><Button variant="outline" onClick={onClose}>Annuler</Button><Button onClick={()=>onCreate(clientId,product)}>Créer l’opportunité</Button></DialogFooter></DialogContent></Dialog> }

function ProposalWizard({ open, data, onClose, onCreate }: { open:boolean; data:DemoData; onClose:()=>void; onCreate:(clientId:string,product:string)=>void }) { const [step,setStep]=useState(1);const [clientId,setClientId]=useState(data.clients[0].id);const [product,setProduct]=useState(products[0].name);const labels=["Client et produit","Risques","Garanties","Assureurs","Prime","Vérification"];return <Dialog open={open} onOpenChange={(value)=>!value&&onClose()}><DialogContent className="wizard-dialog"><DialogHeader><DialogTitle>Préparer une proposition</DialogTitle><DialogDescription>Étape {step} sur 6 · {labels[step-1]}</DialogDescription></DialogHeader><div className="wizard-steps">{labels.map((label,index)=><span key={label} className={index+1<=step?"is-active":""}>{index+1}<small>{label}</small></span>)}</div><div className="wizard-body">{step===1&&<><Label>Client</Label><Select value={clientId} onValueChange={setClientId}><SelectTrigger className="w-full"><SelectValue/></SelectTrigger><SelectContent>{data.clients.slice(0,50).map((c)=><SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent></Select><Label>Produit</Label><Select value={product} onValueChange={setProduct}><SelectTrigger className="w-full"><SelectValue/></SelectTrigger><SelectContent>{products.map((p)=><SelectItem key={p.id} value={p.name}>{p.name}</SelectItem>)}</SelectContent></Select></>}{step===2&&<><Label>Description du risque</Label><Textarea defaultValue="Risque principal à assurer selon les informations fournies par le client."/><Label>Valeur déclarée</Label><Input defaultValue="15 000 000 FCFA"/></>}{step===3&&<div className="choice-grid">{["Responsabilité civile","Dommages","Vol","Incendie","Bris de glace","Assistance"].map((item)=><label key={item}><input type="checkbox" defaultChecked={item!=="Bris de glace"}/>{item}</label>)}</div>}{step===4&&<div className="choice-grid">{companies.map((c)=><label key={c.id}><input type="checkbox" defaultChecked={c.id!=="COMP-D"}/>{c.name}<small>{c.products.join(" · ")}</small></label>)}</div>}{step===5&&<div className="offer-preview">{companies.slice(0,3).map((c,i)=><div key={c.id}><strong>{c.name}</strong><span>Prime totale</span><b>{shortMoney(98500+i*10750)}</b></div>)}</div>}{step===6&&<div className="verification-box"><Check/><div><strong>Proposition prête à créer</strong><p>3 offres seront ajoutées avec leurs primes, taxes, frais, garanties et franchises.</p></div></div>}</div><DialogFooter className="justify-between"><Button variant="outline" disabled={step===1} onClick={()=>setStep((s)=>s-1)}>Précédent</Button>{step<6?<Button onClick={()=>setStep((s)=>s+1)}>Continuer</Button>:<Button onClick={()=>{onCreate(clientId,product);setStep(1);}}>Créer la proposition</Button>}</DialogFooter></DialogContent></Dialog> }

function PaymentDialog({ open, data, onClose, onCreate }: { open:boolean; data:DemoData; onClose:()=>void; onCreate:(invoiceId:string,amount:number)=>void }) { const candidates=data.invoices.filter((i)=>i.amount>i.paid).slice(0,40);const [invoiceId,setInvoiceId]=useState(candidates[0]?.id??"");const invoice=data.invoices.find((i)=>i.id===invoiceId);const [amount,setAmount]=useState(invoice?invoice.amount-invoice.paid:0);const selectionnerFacture=(valeur:string)=>{setInvoiceId(valeur);const facture=data.invoices.find((element)=>element.id===valeur);setAmount(facture?facture.amount-facture.paid:0);};return <Dialog open={open} onOpenChange={(value)=>!value&&onClose()}><DialogContent><DialogHeader><DialogTitle>Enregistrer un paiement</DialogTitle><DialogDescription>Affectez un encaissement fictif à une facture existante.</DialogDescription></DialogHeader><Label>Facture</Label><Select value={invoiceId} onValueChange={selectionnerFacture}><SelectTrigger className="w-full"><SelectValue/></SelectTrigger><SelectContent>{candidates.map((i)=><SelectItem key={i.id} value={i.id}>{i.id} · {data.clients.find((c)=>c.id===i.clientId)?.name} · solde {shortMoney(i.amount-i.paid)}</SelectItem>)}</SelectContent></Select><Label>Montant</Label><Input type="number" value={amount} onChange={(e)=>setAmount(Number(e.target.value))}/><Label>Mode</Label><Select defaultValue="Mobile Money"><SelectTrigger className="w-full"><SelectValue/></SelectTrigger><SelectContent>{["Espèces","Virement","Mobile Money","Orange Money","Carte bancaire"].map((m)=><SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent></Select><DialogFooter><Button variant="outline" onClick={onClose}>Annuler</Button><Button disabled={!invoiceId||amount<=0} onClick={()=>onCreate(invoiceId,amount)}>Affecter le paiement</Button></DialogFooter></DialogContent></Dialog> }

export function CourtierApp() {
  const [utilisateurConnecte,setUtilisateurConnecte]=useState<UtilisateurBackoffice|null|undefined>(undefined);
  const [active,setActive]=useState<ModuleId>(()=>estVueAgenceUrl()?"agency":estVueDemandesUrl()?"requests":estVueSinistresUrl()?"claims":"dashboard");
  const [referenceDemandeOuverte,setReferenceDemandeOuverte]=useState<string|null>(lireReferenceDossierUrl);
  const [referenceSinistreOuvert,setReferenceSinistreOuvert]=useState<string|null>(lireReferenceSinistreUrl);
  const [versionDemandes,setVersionDemandes]=useState(0);
  const [versionSinistres,setVersionSinistres]=useState(0);
  const [versionClients,setVersionClients]=useState(0);
  const [nouvellesDemandes,setNouvellesDemandes]=useState(0);
  const [nouveauxSinistres,setNouveauxSinistres]=useState(0);
  const [notificationsBackoffice,setNotificationsBackoffice]=useState<NotificationBackoffice[]>([]);
  const idsNotificationsRef=useRef(new Set<string>());
  const [contratAgence,setContratAgence]=useState<ContratAssuranceBackoffice|null>(null);
  const [selectedClient,setSelectedClient]=useState<ClientBackoffice|null>(null);
  const [clientDialog,setClientDialog]=useState(false);

  useEffect(()=>initialiserAlerteSonore(),[]);

  useEffect(()=>{const synchroniser=()=>{setReferenceDemandeOuverte(lireReferenceDossierUrl());setReferenceSinistreOuvert(lireReferenceSinistreUrl());if(estVueAgenceUrl())setActive("agency");else if(estVueDemandesUrl())setActive("requests");else if(estVueSinistresUrl())setActive("claims");else setActive("dashboard");};window.addEventListener("popstate",synchroniser);return()=>window.removeEventListener("popstate",synchroniser);},[]);

  const ouvrirListeDemandes=()=>{window.history.pushState({},"","/?vue=demandes");setReferenceDemandeOuverte(null);setActive("requests");setNouvellesDemandes(0);};
  const revenirListeDemandes=()=>{window.history.replaceState({},"","/?vue=demandes");setReferenceDemandeOuverte(null);setActive("requests");setNouvellesDemandes(0);window.scrollTo({top:0,behavior:"smooth"});};
  const ouvrirListeAgence=()=>{window.history.pushState({},"","/?vue=souscriptions-agence");setReferenceDemandeOuverte(null);setActive("agency");};
  const revenirListeAgence=()=>{window.history.replaceState({},"","/?vue=souscriptions-agence");setReferenceDemandeOuverte(null);setActive("agency");};
  const ouvrirSouscription=(reference:string)=>{window.history.pushState({},"",`/?souscription=${encodeURIComponent(reference)}`);setReferenceDemandeOuverte(reference);setActive("agency");};
  const ouvrirDemande=(reference:string,origine?:"portail"|"agence")=>{
    const ouvrir=(source:"portail"|"agence")=>{
      if(source==="agence"){ouvrirSouscription(reference);return;}
      window.history.pushState({},"",`/?demande=${encodeURIComponent(reference)}`);setReferenceDemandeOuverte(reference);setActive("requests");setNouvellesDemandes(0);window.scrollTo({top:0,behavior:"smooth"});
    };
    if(origine){ouvrir(origine);return;}
    void apiBackoffice.obtenirDemande(reference).then(d=>ouvrir(d.origine??"portail")).catch(()=>ouvrir("portail"));
  };
  const ouvrirListeSinistres=()=>{window.history.pushState({},"","/?vue=sinistres");setReferenceSinistreOuvert(null);setActive("claims");setNouveauxSinistres(0);};
  const revenirListeSinistres=()=>{window.history.replaceState({},"","/?vue=sinistres");setReferenceSinistreOuvert(null);setActive("claims");setNouveauxSinistres(0);window.scrollTo({top:0,behavior:"smooth"});};
  const ouvrirSinistre=(reference:string)=>{window.history.pushState({},"",`/?sinistre=${encodeURIComponent(reference)}`);setReferenceSinistreOuvert(reference);setActive("claims");setNouveauxSinistres(0);window.scrollTo({top:0,behavior:"smooth"});};

  useEffect(()=>{let actif=true;apiBackoffice.obtenirSession().then((reponse)=>{if(!actif)return;idsNotificationsRef.current.clear();setNotificationsBackoffice([]);enregistrerSession(reponse);setUtilisateurConnecte(reponse.utilisateur);}).catch(()=>{if(actif){oublierSession();setUtilisateurConnecte(null);}});return()=>{actif=false};},[]);

  const utilisateurConnecteId=utilisateurConnecte?.id;
  useEffect(()=>{
    let actif=true;
    let synchronisationEnCours=false;
    const synchroniser=async(avertir:boolean)=>{
      if(synchronisationEnCours)return;
      synchronisationEnCours=true;
      try{
        const reponse=await apiBackoffice.obtenirSession();
        if(!actif)return;
        const utilisateurChange=Boolean(utilisateurConnecteId&&utilisateurConnecteId!==reponse.utilisateur.id);
        enregistrerSession(reponse,false);
        setUtilisateurConnecte(reponse.utilisateur);
        if(avertir&&utilisateurChange)toast.warning(`Une autre connexion a remplacé cette session. L’écran affiche maintenant ${reponse.utilisateur.nom_complet}.`);
      }catch{
        if(!actif)return;
        oublierSession(false);
        setUtilisateurConnecte(null);
        if(avertir)toast.warning("La session backoffice a changé dans un autre onglet. Reconnectez-vous pour continuer.");
      }finally{
        synchronisationEnCours=false;
      }
    };
    const changementStockage=(event:StorageEvent)=>{
      if(event.key!==CLE_SYNCHRONISATION_SESSION_BACKOFFICE||!sessionBackofficeDoitEtreSynchronisee(event.newValue))return;
      void synchroniser(true);
    };
    const retourOnglet=()=>void synchroniser(true);
    const changementVisibilite=()=>{if(document.visibilityState==="visible")void synchroniser(true);};
    window.addEventListener("storage",changementStockage);
    window.addEventListener("focus",retourOnglet);
    window.addEventListener(EVENEMENT_SESSION_BACKOFFICE_MODIFIEE,retourOnglet);
    document.addEventListener("visibilitychange",changementVisibilite);
    return()=>{
      actif=false;
      window.removeEventListener("storage",changementStockage);
      window.removeEventListener("focus",retourOnglet);
      window.removeEventListener(EVENEMENT_SESSION_BACKOFFICE_MODIFIEE,retourOnglet);
      document.removeEventListener("visibilitychange",changementVisibilite);
    };
  },[utilisateurConnecteId]);
  useEffect(()=>{if(!utilisateurConnecteId)return;let actif=true;const lues=lireNotificationsLues(utilisateurConnecteId);apiBackoffice.listerDemandes({statut:"nouvelle",origine:"portail"}).then((demandes)=>{if(!actif)return;setNouvellesDemandes(demandes.length);const ajouts=demandes.map((demande)=>notificationDemande(demande,lues));ajouts.forEach((notification)=>idsNotificationsRef.current.add(notification.id));setNotificationsBackoffice((courantes)=>fusionnerNotifications(courantes,ajouts));}).catch(()=>undefined);const flux=apiBackoffice.creerFluxDemandes();const evenementDemande=(evenement:Event)=>{if(!actif)return;let donnees:{type?:string;reference?:string;sous_type?:string;produit?:string;offre_reference?:string}={};try{donnees=JSON.parse((evenement as MessageEvent<string>).data)??{};}catch{donnees={};}setVersionDemandes((version)=>version+1);if(donnees.type==="documents_client_modifies")setVersionSinistres((version)=>version+1);if(donnees.type==="offre_selectionnee"&&donnees.reference&&donnees.offre_reference){void jouerAlerteSonore();toast.info(`Le client a choisi l’offre ${donnees.offre_reference}.`,{action:{label:"Ouvrir le dossier",onClick:()=>ouvrirDemande(donnees.reference!)}});}if(donnees.type==="nouvelle_demande"){setNouvellesDemandes((total)=>total+1);const reference=donnees.reference??`nouvelle-${Date.now()}`;const produit=donnees.produit==="automobile"?(donnees.sous_type==="moto_deux_trois_roues"?"moto":"automobile"):(donnees.produit??"assurance").replaceAll("_"," ");const notification:NotificationBackoffice={id:`demande:${reference}`,type:"demande",titre:"Nouvelle demande client",message:`Une nouvelle demande ${produit} vient d’être transmise.`,date:new Date().toISOString(),reference,lue:false};if(!idsNotificationsRef.current.has(notification.id)){idsNotificationsRef.current.add(notification.id);setNotificationsBackoffice((courantes)=>fusionnerNotifications(courantes,[notification]));void jouerAlerteSonore();}toast.info("Une nouvelle demande client vient d’être reçue.",{action:{label:"Consulter",onClick:()=>ouvrirDemande(reference)}});}};flux.addEventListener("demande",evenementDemande);return()=>{actif=false;flux.removeEventListener("demande",evenementDemande);flux.close();};},[utilisateurConnecteId]);
  useEffect(()=>{if(!utilisateurConnecteId)return;let actif=true;const flux=apiBackoffice.creerFluxMessages();const recevoir=(evenement:Event)=>{if(!actif)return;try{const donnees=JSON.parse((evenement as MessageEvent<string>).data) as {message_id?:string;demande_reference?:string;type_auteur?:string};if(donnees.type_auteur!=="client"||!donnees.message_id||!donnees.demande_reference)return;const notification:NotificationBackoffice={id:`message:${donnees.message_id}`,type:"demande",titre:"Nouveau message client",message:`Le client a écrit au sujet du dossier ${donnees.demande_reference}.`,date:new Date().toISOString(),reference:donnees.demande_reference,lue:false};if(!idsNotificationsRef.current.has(notification.id)){idsNotificationsRef.current.add(notification.id);setNotificationsBackoffice((courantes)=>fusionnerNotifications(courantes,[notification]));void jouerAlerteSonore();}toast.info("Un client vient de vous envoyer un message.",{action:{label:"Ouvrir",onClick:()=>ouvrirDemande(donnees.demande_reference!)}});}catch{}};flux.addEventListener("message",recevoir);return()=>{actif=false;flux.removeEventListener("message",recevoir);flux.close();};},[utilisateurConnecteId]);
  useEffect(()=>{if(!utilisateurConnecteId)return;let actif=true;const lues=lireNotificationsLues(utilisateurConnecteId);apiBackoffice.listerSinistres({statut:"declare"}).then((sinistres)=>{if(!actif)return;setNouveauxSinistres(sinistres.length);const ajouts=sinistres.map((sinistre)=>notificationSinistre(sinistre,lues));ajouts.forEach((notification)=>idsNotificationsRef.current.add(notification.id));setNotificationsBackoffice((courantes)=>fusionnerNotifications(courantes,ajouts));}).catch(()=>undefined);const flux=apiBackoffice.creerFluxSinistres();const evenementSinistre=(evenement:Event)=>{if(!actif)return;let donnees:{type?:string;reference?:string}={};try{donnees=JSON.parse((evenement as MessageEvent<string>).data)??{};}catch{donnees={};}setVersionSinistres((version)=>version+1);if(donnees.type==="nouveau_sinistre"){setNouveauxSinistres((total)=>total+1);const reference=donnees.reference??`sinistre-${Date.now()}`;const notification:NotificationBackoffice={id:`sinistre:${reference}`,type:"sinistre",titre:"Nouveau sinistre déclaré",message:"Un client vient de transmettre une nouvelle déclaration de sinistre.",date:new Date().toISOString(),reference,lue:false};if(!idsNotificationsRef.current.has(notification.id)){idsNotificationsRef.current.add(notification.id);setNotificationsBackoffice((courantes)=>fusionnerNotifications(courantes,[notification]));void jouerAlerteSonore();}toast.info("Un nouveau sinistre vient d’être déclaré.",{action:{label:"Consulter",onClick:()=>ouvrirSinistre(reference)}});}};flux.addEventListener("sinistre",evenementSinistre);return()=>{actif=false;flux.removeEventListener("sinistre",evenementSinistre);flux.close();};},[utilisateurConnecteId]);

  const createClient=async(entree:CreationClient)=>{try{await apiBackoffice.creerClient(entree);setClientDialog(false);setVersionClients((version)=>version+1);toast.success("Le compte client a été créé.");}catch(cause){toast.error(cause instanceof Error?cause.message:"Création du client impossible.");throw cause;}};

  if(utilisateurConnecte===undefined)return <main className="auth-loading dashboard-skeleton" aria-label="Vérification de la session"><div className="skeleton skeleton--heading"/><div className="skeleton skeleton--panel"/></main>;
  if(!utilisateurConnecte)return <Login onConnect={(utilisateur)=>{idsNotificationsRef.current.clear();setNotificationsBackoffice([]);setUtilisateurConnecte(utilisateur);}}/>;
  const nombreNotificationsNonLues=notificationsBackoffice.filter((notification)=>!notification.lue).length;
  const marquerNotificationLue=(notificationId:string)=>{const dejaLues=lireNotificationsLues(utilisateurConnecte.id);dejaLues.add(notificationId);sauvegarderNotificationsLues(utilisateurConnecte.id,dejaLues);setNotificationsBackoffice((courantes)=>courantes.map((notification)=>notification.id===notificationId?{...notification,lue:true}:notification));};
  const marquerToutesNotificationsLues=()=>{const ids=notificationsBackoffice.map((notification)=>notification.id);sauvegarderNotificationsLues(utilisateurConnecte.id,ids);setNotificationsBackoffice((courantes)=>courantes.map((notification)=>({...notification,lue:true})));};
  const ouvrirNotification=(notification:NotificationBackoffice)=>{marquerNotificationLue(notification.id);if(notification.type==="demande")ouvrirDemande(notification.reference);else ouvrirSinistre(notification.reference);};
  const groupesNavigation=navGroups.filter((groupe)=>groupe.label!=="Administration"||utilisateurConnecte.role==="super_admin");
  const selectionnerModule=(module:ModuleId)=>{if(module!=="policies")setContratAgence(null);if(module==="agency"){ouvrirListeAgence();return;}if(module==="requests"){ouvrirListeDemandes();return;}if(module==="claims"){ouvrirListeSinistres();return;}if(estVueAgenceUrl()||estVueDemandesUrl()||estVueSinistresUrl())window.history.pushState({},"","/");setReferenceDemandeOuverte(null);setReferenceSinistreOuvert(null);setActive(module);};
  let content:React.ReactNode;
  if(active==="dashboard")content=<DashboardView utilisateur={utilisateurConnecte} version={versionDemandes+versionSinistres} goTo={selectionnerModule} onOpenRequest={ouvrirDemande}/>; else if(active==="notifications")content=<NotificationsBackofficeView notifications={notificationsBackoffice} onOpen={ouvrirNotification} onMarkAllRead={marquerToutesNotificationsLues}/>; else if(active==="requests"&&referenceDemandeOuverte)content=<RequestDetailView reference={referenceDemandeOuverte} version={versionDemandes} utilisateur={utilisateurConnecte} onBack={revenirListeDemandes}/>; else if(active==="requests")content=<DossiersView key="portail" origine="portail" version={versionDemandes} utilisateur={utilisateurConnecte} onOpen={ref=>ouvrirDemande(ref,"portail")}/>; else if(active==="agency")content=<SouscriptionsAgenceView version={versionDemandes} utilisateur={utilisateurConnecte} referenceInitiale={referenceDemandeOuverte} onConsulter={ouvrirSouscription} onFermerConsultation={revenirListeAgence} renderOffres={(detail,onChoix)=><OffresDemandePanel reference={detail.reference} client={detail.client} gestionnaire={utilisateurConnecte.nom_complet} statutDemande={detail.statut} modePreparation={detail.mode_preparation} produit={detail.produit} sousType={detail.sous_type} conducteur={objetDemande(detail.donnees.conducteur)} donnees={detail.donnees} peutCreer={detail.responsable?.id===utilisateurConnecte.id} version={versionDemandes} onActualiserDemande={async()=>undefined} choixAgence={onChoix}/>}/>; else if(active==="clients")content=<ClientsView utilisateur={utilisateurConnecte} version={versionClients} onSelect={setSelectedClient} onCreate={()=>setClientDialog(true)}/>; else if(active==="companies")content=<PartenairesView utilisateur={utilisateurConnecte}/>; else if(active==="policies")content=<ContratsReelsView utilisateur={utilisateurConnecte} contratInitial={contratAgence} onRetourAgence={()=>{setContratAgence(null);ouvrirListeAgence()}}/>; else if(active==="payments")content=<PaiementsReelsView/>; else if(active==="claims"&&referenceSinistreOuvert)content=<ClaimDetailView reference={referenceSinistreOuvert} version={versionSinistres} utilisateur={utilisateurConnecte} onBack={revenirListeSinistres}/>; else if(active==="claims")content=<ClaimsView version={versionSinistres} utilisateur={utilisateurConnecte} onOpen={ouvrirSinistre}/>; else if(active==="reports")content=<ReportsView version={versionDemandes+versionSinistres+versionClients}/>; else content=<><PageHeading eyebrow="Fonction indisponible" title="Ce module n’est pas encore connecté" subtitle="Aucune donnée locale ou fictive n’est affichée. Revenez à un module disponible dans le menu."/></>;
  if(active==="users"&&utilisateurConnecte.role==="super_admin")content=<UsersView utilisateurCourantId={utilisateurConnecte.id}/>;

  const deconnecter=async()=>{try{await apiBackoffice.deconnecter();}catch{}finally{oublierSession();idsNotificationsRef.current.clear();setNotificationsBackoffice([]);window.history.pushState({},"","/");setReferenceDemandeOuverte(null);setReferenceSinistreOuvert(null);setUtilisateurConnecte(null);setActive("dashboard");}};

  return <SidebarProvider><Sidebar collapsible="icon" className="border-r-0 bg-[#10294b] text-white"><SidebarHeader className="border-b border-white/10 px-4 py-5 group-data-[collapsible=icon]:px-2"><div className="flex items-center gap-3 overflow-hidden"><div className="brand-mark brand-mark--sidebar group-data-[collapsible=icon]:!size-8">GC</div><div className="min-w-0 group-data-[collapsible=icon]:hidden"><p className="truncate text-sm font-semibold">Gestion du courtage</p><p className="truncate text-xs text-blue-200">Espace interne</p></div></div></SidebarHeader><SidebarContent className="px-2 py-3">{groupesNavigation.map((group)=><SidebarGroup key={group.label||"main"} className="py-1"><SidebarGroupLabel className="text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-blue-300">{group.label}</SidebarGroupLabel><SidebarGroupContent><SidebarMenu>{group.items.map((item)=><NavItem key={item.id} item={item} current={active} onSelect={selectionnerModule} notification={item.id==="notifications"?nombreNotificationsNonLues:item.id==="requests"?nouvellesDemandes:item.id==="claims"?nouveauxSinistres:0}/>)}</SidebarMenu></SidebarGroupContent></SidebarGroup>)}</SidebarContent><SidebarFooter className="border-t border-white/10 p-3 group-data-[collapsible=icon]:hidden"><div className="flex items-center gap-3 rounded-xl bg-white/8 p-2"><div className="avatar">{utilisateurConnecte.nom_complet.split(" ").map((partie)=>partie[0]).join("").slice(0,2)}</div><div className="min-w-0"><p className="truncate text-sm font-medium">{utilisateurConnecte.nom_complet}</p><p className="truncate text-xs text-blue-200">{libellesRoles[utilisateurConnecte.role]}</p></div></div></SidebarFooter></Sidebar><SidebarInset className="min-w-0 bg-[#f4f7fb]"><header className="app-topbar"><div className="flex min-w-0 items-center gap-3"><SidebarTrigger aria-label="Ouvrir le menu"/><div className="mobile-title">{moduleLabels[active]}</div><div className="topbar-search"><Search/><input aria-label="Recherche globale" placeholder="Rechercher une demande ou un client…"/></div></div><div className="flex items-center gap-2"><NotificationsBackofficePopover notifications={notificationsBackoffice} onOpen={ouvrirNotification} onShowAll={()=>selectionnerModule("notifications")}/><Button className="topbar-logout" size="icon" variant="ghost" aria-label="Se déconnecter" onClick={()=>void deconnecter()}><LogOut/></Button></div></header><main className="dashboard-wrap app-content">{content}</main></SidebarInset>
    <ClientSheet client={selectedClient} onClose={()=>setSelectedClient(null)}/>{utilisateurConnecte.role==="super_admin"&&<CreateClientDialog open={clientDialog} onClose={()=>setClientDialog(false)} onCreate={createClient}/>}<Toaster richColors position="bottom-right"/>
  </SidebarProvider>;
}
