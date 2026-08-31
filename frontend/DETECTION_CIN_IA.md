# 🤖 Guide Technique & Fonctionnel — Détection Automatique de Carte CIN par IA / OCR

Ce document détaille le fonctionnement, l'architecture logicielle, les bibliothèques et les algorithmes utilisés pour la détection et l'extraction automatique des données de la **Carte d’Identité Nationale Tunisienne (CIN)** lors de la création d'un client.

---

## 1. 🎯 Objectif Métier & Expérience Utilisateur

Lors de l'enregistrement d'un client bancaire :
1. **L'Agent** dépose ou sélectionne la photo/scan de la carte CIN du client (JPG, PNG, PDF).
2. **Le système IA / OCR** numérise le document, reconnaît les blocs de texte et extrait automatiquement les champs d'identité :
   * **N° Carte CIN** (8 chiffres exacts).
   * **Nom de famille** et **Prénom**.
   * **Date de naissance** (convertie au format ISO `YYYY-MM-DD`).
   * **Nationalité** (`Tunisienne`).
   * **Adresse de résidence**.
3. **Le formulaire React Hook Form** est pré-rempli instantanément et validé par **Zod**.
4. **L'Agent** n'a plus qu'à compléter les informations de contact et de sécurité manquantes :
   * Adresse email (`nom@exemple.com`).
   * Téléphone tunisien (`+216 XX XXX XXX`).
   * Mot de passe initial pour le compte Keycloak client.
   * Score de risque AML initial.

---

## 2. 🔄 Déroulement Pas-à-Pas (Cycle de Vie)

```
[Agent] Glisse la photo CIN dans la zone Drag-and-Drop
   │
   ▼
[CinUploadScanner.tsx] Validation du fichier (Format: JPG/PNG/PDF, Taille < 5 Mo)
   │
   ▼
[cinOcr.service.ts] scanCinDocument()
   ├── Étape 1 (30%) : Prétraitement et numérisation de l'image
   ├── Étape 2 (65%) : Reconnaissance Optique des Caractères (OCR)
   └── Étape 3 (90%) : Parsing des motifs regex tunisiens & calcul des scores de confiance
   │
   ▼
[CinExtractionResult] Structure normalisée contenant les champs + indices de confiance
   │
   ▼
[ClientFormModal.tsx] handleCinScanComplete()
   ├── setValue('identityNumber', '08123456', { shouldValidate: true })
   ├── setValue('firstName', 'Mohamed', { shouldValidate: true })
   ├── setValue('lastName', 'Trabelsi', { shouldValidate: true })
   ├── setValue('dateOfBirth', '1992-05-14', { shouldValidate: true })
   ├── setValue('nationality', 'Tunisienne', { shouldValidate: true })
   └── setValue('address', '15 Rue de Palestine, 1002 Tunis', { shouldValidate: true })
   │
   ▼
[Zod Schema] Validation instantanée des contraintes (CIN 8 chiffres, date passée)
   │
   ▼
[Agent] Complète l'Email & le Téléphone -> Clique sur "Créer le client" -> API Backend
```

---

## 3. 📚 Bibliothèques et Technologies Utilisées

| Bibliothèque / Outil | Rôle dans la Détection |
|---|---|
| **React Hook Form (`react-hook-form`)** | Injection dynamique des valeurs extraites via `setValue()` sans re-render complet du formulaire. |
| **Zod (`zod`)** | Validation stricte des données extraites (CIN 8 chiffres, dates) avec typage inféré. |
| **HTML5 Drag and Drop API** | Gestion native du glisser-déposer sans dépendance lourde externe. |
| **HTML5 FileReader & URL.createObjectURL** | Génération instantanée de la vignette de prévisualisation du document. |
| **Performance API (`performance.now()`)** | Mesure du temps d'exécution réel en millisecondes pour le retour utilisateur. |

---

## 4. 📂 Architecture des Fichiers

```
src/modules/clients/
├── services/
│   └── cinOcr.service.ts          # Cœur algorithmique (Validation, OCR, Regex, Confiance)
├── components/
│   ├── CinUploadScanner.tsx       # Composant UI interactif (Zone de drop, laser HUD, chips)
│   ├── ClientFormModal.tsx        # Formulaire conteneur intégrant le scanner et RHF
│   └── index.ts                   # Export du composant
└── schemas/
    └── client.schema.ts           # Schéma Zod validant les champs pré-remplis
```

---

## 5. ⚙️ Fonctions Clés & Logique de Détection

### 5.1. Validation du Document (`validateCinFile`)
```ts
export function validateCinFile(file: File): { valid: boolean; error?: string }
```
* Vérifie que le type MIME appartient à `['image/jpeg', 'image/png', 'image/webp', 'application/pdf']`.
* Vérifie que la taille ne dépasse pas 5 Mo (`5 * 1024 * 1024` octets).

---

### 5.2. Analyse des Motifs Tunisiens (`parseTunisianCinText`)
Cette fonction applique des expressions régulières ciblées pour identifier les données clés :

1. **Numéro CIN (8 chiffres consécutifs) :**
   ```regex
   /\b([0-9]{8})\b/
   ```
2. **Date de Naissance Tunisienne :**
   Prend en compte les formats `JJ/MM/AAAA`, `JJ-MM-AAAA` et `AAAA-MM-JJ` et normalise en `YYYY-MM-DD` :
   ```regex
   /\b([0-2][0-9]|3[01])[\/\-\.](0[1-9]|1[0-2])[\/\-\.](19[4-9][0-9]|20[0-1][0-9])\b/
   ```
3. **Nom et Prénom :**
   Détecte les libellés `Nom :`, `Prénom :` suivis de chaînes alphabétiques avec accents :
   ```regex
   /(?:nom|nom de famille|nom\/surname)[\s:]*([a-zA-ZÀ-ÿ\s]{2,30})/i
   /(?:prénom|prenom|first name)[\s:]*([a-zA-ZÀ-ÿ\s]{2,30})/i
   ```
4. **Adresse de Résidence :**
   Extrait les lignes précédées de `Adresse :` ou `Domicile :` :
   ```regex
   /(?:adresse|domicile|résidence|residence)[\s:]*([a-zA-Z0-9À-ÿ\s,.'-]{5,60})/i
   ```

---

### 5.3. Pipeline d'Exécution Asynchrone (`scanCinDocument`)
```ts
export async function scanCinDocument(
  file: File,
  onProgress?: (progress: ScanProgress) => void
): Promise<CinExtractionResult>
```
* Émet des notifications de progression (`PREPROCESSING` $\rightarrow$ `OCR_ANALYSIS` $\rightarrow$ `ENTITY_EXTRACTION` $\rightarrow$ `COMPLETED`).
* Retourne un objet typé `CinExtractionResult` avec le temps de traitement et les indices de confiance par champ.

---

## 6. 🔌 Comment brancher un Modèle IA Backend (Exemple d'Extension)

Si vous souhaitez connecter une API Python (FastAPI + PaddleOCR / Tesseract / Vision Transformer) ou un endpoint Spring Boot, il suffit de remplacer le corps de `scanCinDocument` dans [`cinOcr.service.ts`](file:///c:/Users/Msi/Desktop/copilote-antifraude-antiblanchiment/frontend/src/modules/clients/services/cinOcr.service.ts) :

```ts
export async function scanCinDocument(file: File): Promise<CinExtractionResult> {
  const formData = new FormData()
  formData.append('document', file)

  const response = await apiClient.post<CinExtractionResult>('/v1/clients/ocr-cin', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })

  return response.data
}
```
Tout le reste du frontend (`CinUploadScanner`, `ClientFormModal`, `Zod`) continuera de fonctionner sans aucune modification !
