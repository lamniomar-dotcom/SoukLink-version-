# SoukLink

**Plateforme de marketplace alimentaire au Maroc.**

SoukLink met en relation les clients et les épiceries marocaines : découverte des boutiques, commande en ligne, livraison ou retrait, et gestion complète pour les commerçants. L'interface est disponible en français et en arabe, avec affichage de droite à gauche.

## Sommaire

1. [Présentation](#1-présentation)
2. [Problématique](#2-problématique)
3. [Objectifs](#3-objectifs)
4. [Fonctionnalités principales](#4-fonctionnalités-principales)
5. [Technologies utilisées](#5-technologies-utilisées)
6. [Architecture générale](#6-architecture-générale)
7. [Structure des dossiers](#7-structure-des-dossiers)
8. [Configuration de Supabase](#8-configuration-de-supabase)
9. [Installation des dépendances](#9-installation-des-dépendances)
10. [Variables d'environnement](#10-variables-denvironnement)
11. [Lancement du projet](#11-lancement-du-projet)
12. [Tests](#12-tests)
13. [Migrations de la base de données](#13-migrations-de-la-base-de-données)
14. [Sécurité et gestion des rôles](#14-sécurité-et-gestion-des-rôles)

## 1. Présentation

SoukLink est une application web composée de trois espaces :

- **Client** : trouver une épicerie, commander et suivre sa commande.
- **Commerçant** : gérer sa boutique, ses produits, son stock et ses commandes.
- **Administrateur** : valider les boutiques et superviser la plateforme.

Les montants sont affichés en dirhams (DH).

## 2. Problématique

Les épiceries de quartier occupent une place importante dans les courses quotidiennes, mais elles disposent rarement d'un outil simple pour présenter leurs produits et recevoir des commandes en ligne. De leur côté, les clients manquent d'un endroit unique pour comparer les boutiques proches, connaître les produits disponibles et commander.

## 3. Objectifs

- Donner aux épiceries une vitrine en ligne facile à gérer.
- Permettre aux clients de commander en livraison ou en retrait.
- Garantir un stock et des prix cohérents au moment de la commande.
- Prendre en charge le paiement en espèces, à la livraison ou au retrait.
- Protéger les données de chaque utilisateur.
- Proposer une interface en français et en arabe, adaptée aux ordinateurs, tablettes et téléphones.

## 4. Fonctionnalités principales

### Espace client

- Recherche d'épiceries et de produits, navigation par catégorie
- Panier lié à une seule épicerie
- Commande en livraison ou en retrait
- Suivi et historique des commandes, annulation tant que la commande est en attente
- Avis sur les commandes terminées
- Profil, adresses et notifications

### Espace commerçant

- Création de la boutique, soumise à validation
- Gestion des produits, des images et du stock
- Traitement des commandes et confirmation des espèces reçues
- Statistiques de vente
- Ouverture et fermeture de la boutique aux commandes

### Espace administrateur

- Validation, refus et suspension des boutiques
- Gestion des clients, des commerçants et des catégories
- Suivi des commandes et des paiements
- Statistiques de la plateforme

> Le paiement en ligne est désactivé : aucun prestataire n'est intégré, et l'application ne simule jamais un paiement réussi.

## 5. Technologies utilisées

| Domaine | Technologies |
|---|---|
| Interface | React, TypeScript, Vite, Tailwind CSS, shadcn/ui |
| Navigation et données | React Router, TanStack Query |
| Formulaires | React Hook Form, Zod |
| Traductions | i18next (français, arabe) |
| Graphiques | Recharts |
| Backend | Supabase Cloud : PostgreSQL, Auth, Storage, Realtime |
| Qualité | Vitest, Oxlint |

## 6. Architecture générale

```text
Navigateur (React)
   │
   ├── src/services ── client Supabase (clé publique)
   │
   ▼
Supabase Cloud
   ├── Auth ........ comptes et sessions
   ├── PostgreSQL .. données, règles d'accès (RLS), fonctions transactionnelles
   ├── Storage ..... images des boutiques et des produits
   └── Realtime .... notifications
```

Les opérations sensibles (commande, stock, paiement, validation) passent par des fonctions PostgreSQL. Une commande est créée en une seule transaction : vérification du stock, calcul des prix par la base, copie des noms et des prix, puis mise à jour du stock. En cas d'erreur, rien n'est enregistré.

Étapes d'une commande :

```text
En attente → Acceptée → En préparation → Prête → En livraison → Terminée
```

Une commande en retrait passe directement de « Prête » à « Terminée ». Une annulation restitue le stock.

## 7. Structure des dossiers

```text
├── public/                 Fichiers statiques
├── scripts/                Lancement des tests
├── src/
│   ├── components/         Composants réutilisables (dont ui/ : shadcn/ui)
│   ├── contexts/           Session et profil de l'utilisateur
│   ├── dashboards/         Espaces commerçant et administrateur
│   ├── hooks/              Hooks React partagés
│   ├── layouts/            Mises en page
│   ├── lib/                Client Supabase et traductions
│   ├── locales/            Textes français et arabes
│   ├── pages/              Pages publiques, client et authentification
│   ├── services/           Requêtes Supabase
│   ├── types/              Types TypeScript
│   └── utils/              Règles d'affichage, validation, formats
├── supabase/
│   ├── migrations/         Schéma, fonctions, sécurité, stockage
│   └── config.jsonc        Configuration de la CLI Supabase
└── .env.example            Modèle des variables d'environnement
```

## 8. Configuration de Supabase

1. Créer un projet sur [supabase.com/dashboard](https://supabase.com/dashboard).
2. Dans **Authentication > URL Configuration**, définir :
   - Site URL : `http://localhost:5173`
   - Redirect URLs : `http://localhost:5173/login` et `http://localhost:5173/reset-password`
3. Copier l'URL du projet et la clé **publishable** (ou **anon**).
4. Avant une mise en ligne, configurer un service SMTP : l'envoi d'e-mails intégré à Supabase est réservé aux tests.

Le projet utilise uniquement Supabase Cloud. Docker et PostgreSQL local ne sont pas nécessaires.

## 9. Installation des dépendances

Prérequis : Node.js 22.12 ou plus récent, et npm.

```bash
npm install
```

## 10. Variables d'environnement

Copier le modèle, puis renseigner les deux valeurs :

```powershell
Copy-Item .env.example .env
```

```env
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

Les variables `VITE_` sont visibles dans le navigateur. **Ne jamais y mettre la clé `service_role`, une clé secrète ou le mot de passe de la base.** Le fichier `.env` est ignoré par Git.

## 11. Lancement du projet

```bash
npm run dev
```

L'application est disponible sur `http://localhost:5173`.

Version de production, générée dans `dist/` :

```bash
npm run build
```

## 12. Tests

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

Les tests unitaires couvrent les calculs du panier, les étapes de commande, la validation des saisies, les messages d'erreur et la cohérence des traductions.

## 13. Migrations de la base de données

| Fichier | Contenu |
|---|---|
| `20261229100000_schema.sql` | Tables, relations, contraintes et index |
| `20261229100100_functions.sql` | Déclencheurs, panier, commandes, stock, paiements, statistiques |
| `20261229100200_security.sql` | Droits d'accès et politiques RLS |
| `20261229100300_storage_and_categories.sql` | Stockage des images et catégories de départ |

```bash
npx supabase login
npx supabase link --project-ref VOTRE_REFERENCE

# Aperçu, sans rien appliquer
npx supabase db push --remote --dry-run

# Application réelle des migrations
npx supabase db push --remote
```

L'option `--remote` est obligatoire : sans elle, la CLI vise une base locale. Toujours vérifier l'aperçu avant d'appliquer.

## 14. Sécurité et gestion des rôles

| Rôle | Accès |
|---|---|
| Visiteur | Boutiques approuvées, produits en vente, catégories et avis |
| Client | Son profil, ses adresses, son panier, ses commandes et ses notifications |
| Commerçant | Sa boutique, ses produits et les commandes reçues |
| Administrateur | Gestion de la plateforme |

- La sécurité au niveau des lignes (RLS) est activée sur toutes les tables.
- L'inscription n'accepte que les rôles client et commerçant. Personne ne peut changer son propre rôle.
- Le statut d'une boutique, le stock, les totaux et les paiements ne sont modifiables que par des fonctions contrôlées.
- Un client peut avoir 5 commandes en attente au maximum.
- Seuls les commerçants actifs dont la boutique est approuvée peuvent envoyer des images (JPG, PNG ou WebP, 5 Mo maximum).

Le premier administrateur se désigne dans le SQL Editor de Supabase, après la création de son compte :

```sql
update public.profiles set role = 'admin' where email = 'VOTRE_EMAIL';
```
