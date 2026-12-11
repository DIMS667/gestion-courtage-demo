# Gestion du courtage — démonstration interactive

Application React + Vite destinée à présenter le futur back-office d’un cabinet de courtage en assurance.

Cette version est une démonstration : elle n’utilise ni backend, ni API externe, ni paiement réel, ni donnée personnelle réelle. Toutes les opérations sont simulées dans le navigateur et persistées dans `localStorage`.

## Périmètre fonctionnel

- connexion de démonstration ;
- tableau de bord et rapports ;
- clients et fiche client 360° ;
- pipeline d’opportunités ;
- préparation de propositions en six étapes ;
- comparaison de plusieurs offres assureurs ;
- polices, risques, garanties et transactions ;
- compagnies et transmissions assureurs ;
- factures, paiements et commissions ;
- documents, renouvellements et sinistres ;
- utilisateurs, rôles et paramètres.

Le portail client est volontairement exclu de cette première version.

## Architecture

```text
src/
  courtier-app.tsx   Coque applicative, vues, dialogues et interactions
  demo-data.ts       Modèle relationnel et génération des données fictives
app/
  page.tsx           Point d’entrée de l’application
  globals.css        Thème, composants métier et responsive
components/ui/       Composants d’interface réutilisables
public/favicon.svg   Icône neutre de la démonstration
```

Le dataset est relationnel :

```text
Client → Opportunité → Proposition → Offre → Police
                                      ├→ Facture → Paiement
                                      ├→ Commission
                                      ├→ Document
                                      └→ Sinistre / Renouvellement
```

Les références `CL-xxx`, `OPP-xxx`, `PROP-xxx`, `POL-xxx`, `FAC-xxx`, `PAY-xxx` et `COM-xxx` sont partagées entre les modules concernés.

## Jeu de démonstration

- 184 clients ;
- 42 opportunités ;
- 28 propositions initiales, chacune avec trois offres ;
- 267 polices ;
- 267 factures et plus de 200 paiements ;
- 267 lignes de commission ;
- 18 sinistres ;
- 16 transmissions assureurs ;
- 72 documents fictifs.

## Lancer en local

Prérequis : Node.js 22 ou plus récent.

```powershell
cd "C:\PROJET DEV\App_courtier\plateforme-courtage-demo"
npm install
npm run dev
```

Ouvrir ensuite l’adresse affichée par Vite, généralement `http://127.0.0.1:5173/`.

## Construire la version de production

```powershell
npm run build
npm run start
```

La version statique optimisée est générée dans `dist/`.

## Déployer en ligne

### Option recommandée — Render

Le fichier `render.yaml` inclus à la racine configure automatiquement le projet comme site statique.

1. Placer ce dossier dans un dépôt GitHub, GitLab ou Bitbucket.
2. Dans Render, choisir **New > Blueprint**.
3. Connecter le dépôt qui contient ce projet.
4. Render détecte `render.yaml`, exécute `npm ci && npm run build` et publie le dossier `dist`.
5. Une adresse publique en `onrender.com` est fournie à la fin du déploiement.

En configuration manuelle, choisir **New > Static Site**, puis utiliser :

- Build Command : `npm ci && npm run build`
- Publish Directory : `dist`

### Option 2 — Netlify

1. Créer un nouveau site à partir du dépôt Git du projet.
2. Choisir `npm run build` comme commande de construction.
3. Choisir `dist` comme dossier de publication.
4. Ne configurer aucune variable d’environnement.
5. Déployer.

### Option 3 — Vercel

1. Importer le dépôt Git.
2. Sélectionner le framework `Vite`.
3. Conserver `npm run build` comme commande de construction.
4. Utiliser `dist` comme répertoire de sortie.
5. Déployer.

### Option 4 — Cloudflare Pages

1. Connecter le dépôt Git dans Pages.
2. Utiliser le preset `Vite`.
3. Utiliser `npm run build` comme commande de construction.
4. Utiliser `dist` comme dossier de sortie.
5. Déployer.

L’application est une SPA sans routes serveur : aucune redirection spéciale n’est nécessaire dans cette version.

## Vérifications réalisées

- construction Vite de production ;
- vérification TypeScript ;
- connexion et accès au dashboard ;
- navigation dans tous les groupes du menu ;
- fiche client 360° ;
- changement d’étape d’une opportunité ;
- assistant de proposition et comparatif assureurs ;
- enregistrement et affectation d’un paiement ;
- modification du statut d’un sinistre ;
- affichage desktop et mobile ;
- navigation mobile avec fermeture automatique du menu.

## Souscription en agence

**Production → Souscription en agence** conserve le tableau Référence, Client, Produit,
Responsable, Créée le et Actions. La recherche porte sur les références et les fiches
agence (nom, téléphone, NIU, CNI). Les comptes du portail ne sont pas des fiches agence.

**Nouvelle souscription** ouvre une modale native du backoffice : Assurance, Véhicule
(pour l’automobile), Personnes, Informations, Offre, Règlement et Police. L’assurance
est choisie sur des cartes illustrées. Un clic ouvre directement l’étape suivante.
L’automobile propose deux choix, Voiture et Moto. Les catégories affichées sous chaque
choix sont indicatives : cliquer sur le type de véhicule ouvre les personnes concernées,
sans bouton Continuer. La catégorie précise est ensuite choisie dans le formulaire.
Les libellés moto sont CAT5A et CAT5B ; les codes API `cat5` et `cat5_bis` restent inchangés.
La modale peut atteindre 1280 px de largeur et reste adaptée à la taille de l’écran.
Avant toute fiche personnelle, les questions « À qui appartient le véhicule ? » et
« Qui conduit habituellement le véhicule ? » déterminent les personnes à renseigner.
Les autres assurances demandent uniquement qui sera assuré. Un récapitulatif présente
le nombre de fiches et les pièces attendues. L’apporteur reste un champ du formulaire.
La carte grise et les garanties passent par les validations et tarifs existants.

Les choix de rôles regroupent les champs dans une seule fiche par personne : CNI pour le
souscripteur, permis pour le chauffeur et carte grise pour l’assuré. Si l’assuré distinct est
aussi le chauffeur, choisissez **Le propriétaire du véhicule** : sa fiche réunit le permis et
la carte grise. Les retours et la reprise d’une souscription conservent ces choix et les saisies.

L’e-mail et le NIU du client sont obligatoires. Aucun compte portail n’est créé et aucun mot de passe n’est demandé.
Les routes `/backoffice/agence` utilisent exclusivement la session et le CSRF du gestionnaire.
Le formulaire ne charge pas le portail client dans un cadre.

Lors d’un refus HTTP 422, le backoffice conserve les détails de validation transmis par
l’API. La saisie agence indique chaque champ concerné et son motif, au lieu d’afficher
uniquement « Les données transmises sont invalides ». Les valeurs saisies ne sont pas
recopiées dans ces messages. Contrôle ciblé : `node scripts/verifier-validation-agence.mjs`.

**Faire un autre contrat** reprend la fiche agence et les informations du dossier source.
La date d’effet doit être confirmée. Les tarifs sont recalculés et les anciens paiements
restent attachés à leur contrat. La référence source est vérifiée côté serveur.
Le choix de l’offre est confirmé sur place, le règlement manuel utilise le TTC imposé par
l’offre et le justificatif est facultatif. Reprendre un dossier payé ne redemande pas son
règlement. La dernière étape ouvre la page existante de préparation de la police.

Le déploiement nécessite la migration backend `20261208_37`. Elle conserve les anciens
comptes et dossiers en ajoutant leur fiche agence. L’activation future d’un accès au portail
n’est pas incluse dans ce parcours.

Les étapes déjà atteintes sont accessibles par leur bouton ou par **Précédent**. Les choix
et le formulaire restent conservés pendant les retours ; changer le propriétaire nécessite
de confirmer à nouveau le chauffeur. Les fiches sont affichées après confirmation des rôles.
Le règlement en cours conserve aussi sa saisie. Avant paiement,
une correction enregistre les informations sur le même dossier et recalcule ses offres ; elle nécessite
la migration backend `20261210_38`. Après règlement confirmé ou création du contrat, le retour sert
à consulter : les informations et le choix sont verrouillés, sans nouveau formulaire de paiement.

Pour l'automobile, **Préparer avec un tarifaire** remplace la saisie libre de garanties et de prix,
y compris lorsque le dossier n'a pas de sous-type. Le type est alors confirmé avant le calcul.
Les garanties sont cochées dans le catalogue de la compagnie ; primes, frais et taxes viennent
du serveur. Une erreur de chargement propose de réessayer et n'ouvre jamais le formulaire générique.

La DTA déjà acquittée est déclarée avec des boutons Oui / Non, comme la licence de transport.
Le choix est repris du dossier et transmis au calcul : Oui donne 0 FCFA de DTA à ajouter, Non
applique la tranche correspondante. Les primes, frais et taxes restent calculés par le serveur.

La date d'effet est limitée à aujourd'hui et aux dates futures (heure du Cameroun), dans la
saisie en agence et la préparation d'offres. Une ancienne date de police peut être conservée
lors d'une correction d'autres informations. Les personnes sont présentées Nom puis Prénoms.

La moto dispose de son propre catalogue : RC / Recours des tiers incendie, Incendie et
Individuelle accidents du conducteur uniquement. La RC est précochée. Les anciens choix
voiture (dont Défense et recours et IPT) sont retirés lors de la préparation d’une nouvelle
souscription moto. La fiche compagnie conserve la RC du document source et indique les
prix des deux autres garanties « À confirmer », sans réutiliser les anciennes primes IPT.

Dans « Origine de l’affaire », le choix **Affaire apportée** affiche un champ obligatoire
**Nom de l’apporteur**, sans code à renseigner. Les apporteurs enregistrés restent proposés.
Le nom est conservé dans le dossier et prérempli sur la police ; il est également repris
à la réouverture du formulaire. **Affaire directe** n’affiche pas ce champ et ne transmet
aucun apporteur.

La fiche véhicule comprend une liste de carrosseries selon le type de véhicule,
la cylindrée en cm³, la charge utile et le poids à vide en kg. Le poids total affiché
est calculé et en lecture seule ; il reste vide tant que les deux valeurs ne sont pas
connues. Les champs sont conservés au retour et à la réouverture du dossier, et repris
dans la préparation de police. Les formulaires du portail client ne sont pas modifiés.
