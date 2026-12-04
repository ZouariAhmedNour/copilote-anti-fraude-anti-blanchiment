# 🏛️ Architecture Frontend — TrustGuard (Plateforme Anti-Fraude & AML)

Ce document détaille l'architecture complète, les conventions de code et les flux de données du frontend. Il est conçu comme une référence pour l'équipe de développement.

---

## 1. 🚀 Stack Technologique

* **Framework :** React 19 (avec TypeScript strict)
* **Build Tool :** Vite 8
* **Styling :** TailwindCSS v4 + Design Tokens centralisés (`src/theme/tokens.ts`)
* **Routing :** React Router DOM v7 (avec `ProtectedRoute` basé sur les rôles Keycloak)
* **État Serveur & Cache API :** TanStack React Query v5
* **Formulaires & Performance :** React Hook Form v7 (champs non-contrôlés)
* **Validation & Schémas :** Zod v4 (typage statique inféré automatiquement)
* **Client HTTP :** Axios avec intercepteur JWT / Refresh Token

---

## 2. 📂 Structure Globale du Projet

```
frontend/src/
├── api/                   # Client HTTP Axios de base + Intercepteurs JWT
├── app/                   # Arbre des Providers globaux & Configuration du Router
│   ├── providers/         # QueryClientProvider, ThemeProvider, AuthProvider, NotificationProvider
│   └── router.tsx         # Déclaration des routes publiques & privées
├── components/
│   ├── form/              # Composants génériques de formulaire (FormInput, FormSelect)
│   ├── headerPage/        # En-têtes réutilisables
│   └── ui/                # Primitives du design system (Button, Card, Badge, StatCard, etc.)
├── context/               # Contextes globaux applicatifs (NotificationContext, ThemeContext)
├── layout/                # Layouts (PrivateLayout, PublicLayout, Sidebar, Navbar)
├── modules/               # Modules métiers isolés (Feature-Sliced Design)
│   ├── auth/              # Authentification & Login (RHF + Zod)
│   ├── clients/           # CRUD Clients & Validation tunisienne (RHF + Zod)
│   ├── users/             # Gestion des utilisateurs internes & rôles (RHF + Zod)
│   ├── dashboard/         # Dashboards modulaires par rôle (SuperAdmin, Agent, Analyst)
│   ├── alerts/            # Alertes AML & détection
│   ├── transactions/      # Surveillance des transactions
│   ├── investigations/    # Dossiers d'investigation
│   ├── reports/           # Rapports de conformité
│   ├── audit/             # Journal d'audit
│   └── settings/          # Paramètres de la plateforme
├── routes/                # Agrégateur des routes & Protection RBAC
├── theme/                 # Tokens de design (couleurs HSL, ombres, rayons, rôles)
└── utils/                 # Utilitaires (décodage JWT, stockage tokens)
```

---

## 3. 🧩 Architecture Standard d'un Module Métier

Chaque module dans `src/modules/<nom_module>/` respecte le découpage standard suivant :

```
src/modules/<nom_module>/
├── api/             # Appels API Axios typés (DTOs Request & Response)
│   └── <entity>.api.ts
├── schemas/         # Schémas de validation Zod + Types inférés
│   └── <entity>.schema.ts
├── hooks/           # Hooks React Query personnalisés (Queries & Mutations)
│   └── use<Entity>.ts
├── components/      # Composants UI purs (découpés et réutilisables)
│   ├── <Entity>Stats.tsx         # Cartes KPI
│   ├── <Entity>Table.tsx         # Tableau de données paginé avec filtres
│   ├── <Entity>FormModal.tsx     # Formulaire Create/Edit connecté à React Hook Form + Zod
│   ├── <Entity>DetailModal.tsx   # Fiche détaillée (Lecture seule)
│   ├── <Entity>DeleteModal.tsx   # Confirmation de suppression
│   └── index.ts                  # Barrel export
├── pages/           # Page conteneur légère (~60-150 lignes max)
│   └── <Entity>Page.tsx
└── routes/          # Définition des routes du module
    └── index.tsx
```

---

## 4. 📊 Architecture du Module Dashboard

Le module `dashboard` est découpé en vues spécialisées par rôle pour éviter les pages monolithiques :

* **[`SuperAdminDashboard.tsx`](file:///c:/Users/Msi/Desktop/copilote-antifraude-antiblanchiment/frontend/src/modules/dashboard/components/SuperAdminDashboard.tsx)** : Surveillance IAM en direct, répartition des rôles et flux d'activité des utilisateurs.
* **[`AgentDashboard.tsx`](file:///c:/Users/Msi/Desktop/copilote-antifraude-antiblanchiment/frontend/src/modules/dashboard/components/AgentDashboard.tsx)** : Indicateurs d'agence, clients récemment inscrits, actions rapides de création.
* **[`AnalystDashboard.tsx`](file:///c:/Users/Msi/Desktop/copilote-antifraude-antiblanchiment/frontend/src/modules/dashboard/components/AnalystDashboard.tsx)** : Flux d'activité des détections, jauge d'indice de risque AML et alertes prioritaires.
* **[`ActivityChart.tsx`](file:///c:/Users/Msi/Desktop/copilote-antifraude-antiblanchiment/frontend/src/modules/dashboard/components/ActivityChart.tsx)** & **[`RiskGauge.tsx`](file:///c:/Users/Msi/Desktop/copilote-antifraude-antiblanchiment/frontend/src/modules/dashboard/components/RiskGauge.tsx)** : Composants visuels génériques.
* **[`DashboardPage.tsx`](file:///c:/Users/Msi/Desktop/copilote-antifraude-antiblanchiment/frontend/src/modules/dashboard/pages/DashboardPage.tsx)** : Conteneur orchestrateur (~60 lignes) sélectionnant la vue selon le rôle Keycloak de l'utilisateur.

---

## 5. 🔄 Gestion des Formulaires (React Hook Form + Zod)

### Pourquoi cette approche ?
1. **Performance :** `React Hook Form` n'effectue aucun re-render à la frappe (contrairement aux multiples `useState`).
2. **Validation robuste :** `Zod` centralise les contraintes métier (ex: CIN 8 chiffres, téléphone `+216`, dates passées) et génère automatiquement le typage TypeScript via `z.infer<typeof schema>`.
3. **Erreurs inline :** Les erreurs sont affichées directement sous chaque input invalide grâce aux composants `FormInput` et `FormSelect`.

### Exemple de flux :
```tsx
// 1. Définition du schéma Zod
export const clientSchema = z.object({
  firstName: z.string().min(1, "Prénom obligatoire"),
  identityNumber: z.string().regex(/^[0-9]{8}$/, "CIN = 8 chiffres"),
})

// 2. Utilisation dans le composant avec React Hook Form
const { register, handleSubmit, formState: { errors } } = useForm({
  resolver: zodResolver(clientSchema),
})

// 3. Rendu avec FormInput
<FormInput
  id="firstName"
  label="Prénom"
  registration={register('firstName')}
  error={errors.firstName}
/>
```

---

## 6. 🌐 Gestion de l'État Serveur & Cache (React Query)

* Chaque requête GET est gérée par un hook `useQuery` avec une clé unique hiérarchique :
  ```ts
  export const CLIENT_KEYS = {
    all: ['clients'] as const,
    list: (page: number, size: number) => [...CLIENT_KEYS.all, 'list', page, size] as const,
  }
  ```
* Chaque mutation (POST, PUT, DELETE) invalide automatiquement le cache associé via `queryClient.invalidateQueries(...)` pour que l'interface se mette à jour instantanément sans rechargement de page.

---

## 7. 🔔 Système de Notification Global (Toasts)

Le hook `useNotification()` permet de déclencher des alertes visuelles depuis n'importe quel composant sans gérer de state local :

```tsx
import { useNotification } from '@/context/NotificationContext'

const { success, error, warning, info } = useNotification()

// Exemple d'utilisation dans une mutation :
success('Client enregistré', 'Le dossier a été créé avec succès.')
```

---

## 8. 🛡️ Contrôle d'Accès basé sur les Rôles (RBAC)

* Les permissions proviennent du token JWT Keycloak décodé dans `AuthContext`.
* Les routes sont sécurisées via `ProtectedRoute.tsx`.
* Les boutons d'action (Créer, Modifier, Supprimer) sont conditionnés par les rôles opérationnels (ex: seuls les utilisateurs ayant le rôle `AGENT`, `ADMIN` ou `SUPER_ADMIN` peuvent manipuler les clients).

---

## 9. 🛠️ Guide : Comment ajouter un nouveau module

1. **Créer l'API :** `src/modules/<mon_module>/api/<mon_module>.api.ts` (définir les DTOs et méthodes Axios).
2. **Créer le schéma Zod :** `src/modules/<mon_module>/schemas/<mon_module>.schema.ts`.
3. **Créer les hooks React Query :** `src/modules/<mon_module>/hooks/use<MonModule>.ts`.
4. **Créer les sous-composants UI :** Formulaire, Tableau, Modales dans `components/`.
5. **Créer la Page Conteneur :** Assembler les composants et les hooks dans `pages/<MonModule>Page.tsx`.
6. **Enregistrer la route :** Ajouter la route dans `routes/` et `src/routes/routes.ts`.
