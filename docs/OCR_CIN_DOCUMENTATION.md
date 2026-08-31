# Guide Complet & Architecture Technique — Microservice IA OCR CIN Tunisienne

Ce document détaille l'architecture, les choix technologiques, le fonctionnement des modèles d'Intelligence Artificielle, ainsi que l'implémentation backend (Python & Spring Boot) et frontend (React & TypeScript) du système de reconnaissance automatique de cartes d'identité tunisiennes (CIN).

---

## 1. Vision & Problématique Métier

### Le Contexte Bancaire & AML (Anti-Money Laundering)
Lors de l'enrôlement d'un nouveau client bancaire (onboarding KYC - *Know Your Customer*) :
- La saisie manuelle des données d'identité (Numéro CIN, Nom, Prénom, Date de naissance, Adresse) est **lente** et sujette aux **erreurs humaines**.
- Une faute de frappe sur le numéro CIN ou le nom peut fausser les vérifications de listes de sanctions et de PPE (Personnes Politiquement Exposées).
- La CIN tunisienne est **bilingue (Arabe et Français)**, avec des polices spécifiques et des orientations d'écriture opposées (RTL pour l'arabe, LTR pour le français).

### L'Objectif
Permettre à un agent bancaire de glisser-déposer une photo/scan de carte CIN afin de :
1. Détecter et extraire automatiquement les informations d'identité via Deep Learning.
2. Pré-remplir le formulaire d'inscription en une fraction de seconde avec un calcul de score de confiance par champ.
3. Conserver la possibilité de validation ou correction manuelle par l'agent.

---

## 2. Architecture Globale & Flux de Données

```mermaid
sequenceDiagram
    autonumber
    actor Agent as Agent Bancaire
    participant UI as Frontend (React / Vite)
    participant Spring as Backend (Spring Boot :8080)
    participant Keycloak as Keycloak (OAuth2 / JWT)
    participant FastAPI as Microservice OCR (FastAPI :8000)
    participant IA as Moteur EasyOCR (PyTorch / CRAFT)

    Agent->>UI: Drag & Drop photo CIN (JPG / PNG)
    UI->>UI: Validation locale (Type MIME, taille < 5Mo) & Prévisualisation
    UI->>Spring: POST /api/v1/clients/ocr-cin (multipart/form-data + JWT)
    Spring->>Keycloak: Valide le jeton JWT (Role: AGENT)
    Spring->>FastAPI: POST /ocr/cin (multipart/form-data via RestClient)
    FastAPI->>IA: Inférence CRAFT (Détection de texte) + ResNet-BiLSTM (Reconnaissance)
    IA-->>FastAPI: Boîtes englobantes, textes bruts et indices de certitude
    FastAPI->>FastAPI: Pipeline Regex bilingue (Arabe/Français) + Normalisation
    FastAPI-->>Spring: CinOcrResponse JSON (champs, confiances, temps d'exécution)
    Spring-->>UI: CinOcrResponseDto JSON
    UI->>UI: React Hook Form setValue() -> Formulaire pré-rempli & validé par Zod
    UI-->>Agent: Affichage HUD des résultats & Badges de confiance
```

---

## 3. Pourquoi ce Choix Technologique pour l'IA ?

### 3.1. Pourquoi un microservice Python découplé ?
- **Performance & Écosystème IA :** Les bibliothèques de Deep Learning modernes (PyTorch, TensorFlow, OpenCV) sont optimisées en C++/CUDA avec des APIs natives Python.
- **Indépendance de Cycle de Vie :** Les modèles IA consomment de la mémoire RAM/GPU importante au démarrage (~500 Mo de poids). Isoler l'OCR empêche tout ralentissement ou crash mémoire du backend transactionnel Spring Boot.
- **Scalabilité Asymétrique :** En cas de pic de trafic (ex: 1000 ouvertures de compte simultanées), le conteneur OCR peut être mis à l'échelle horizontalement (sur des instances GPU/CPU) indépendamment de l'API centrale.

### 3.2. Comparatif des moteurs OCR

| Moteur | Support Arabe | Support Français | Architecture / Algorithme | Pourquoi retenu / rejeté ? |
|---|---|---|---|---|
| **EasyOCR** (Retenu) | **Excellent** | **Excellent** | **CRAFT** (Text Detection) + **ResNet-BiLSTM-CTC** (Recognition) | ✅ Open-source, bilingue natif (ar+fr), léger, fonctionne très bien sur CPU et GPU, intégration PyTorch propre. |
| **Tesseract4J / Tesseract OCR** | Médiocre | Moyen | LSTM classique sur image binarisée | ❌ Mauvaise segmentation sur l'écriture cursive arabe liée ; dépendances C++ natives instables sous Java/JVM. |
| **PaddleOCR** | Bon | Bon | DBNet + SVTR | ❌ Écosystème PaddlePaddle moins standardisé en Europe que PyTorch, installation plus complexe. |
| **Google Cloud Vision / AWS Textract** | Excellent | Excellent | Cloud Managé / Propriétaire | ❌ Coût par requête, latence externe, non conforme aux exigences de souveraineté des données bancaires (RGPD / BCT). |

### 3.3. Fonctionnement interne du modèle EasyOCR
EasyOCR décompose le traitement d'une CIN en 2 étapes neuronales :

1. **Détection de Texte (CRAFT - *Character Region Awareness for Text Detection*) :**
   - Un réseau entièrement convolutionnel (FCN) génère deux cartes de chaleur sur l'image :
     - *Region Score* : probabilité qu'un pixel appartienne à un caractère.
     - *Affinity Score* : probabilité de liaison entre deux caractères consécutifs.
   - Cela permet d'isoler des blocs de texte même si la carte est inclinée, mal cadrée ou froissée.

2. **Reconnaissance de Texte (CRNN : ResNet + BiLSTM + CTC) :**
   - **ResNet (Convolutional Backbone) :** Extrait les caractéristiques visuelles des caractères arabes et latins.
   - **Bi-directional LSTM (Recurrent Layers) :** Modélise le contexte séquentiel bidirectionnel (crucial pour l'arabe où la forme d'une lettre dépend des lettres adjacentes).
   - **CTC (Connectionist Temporal Classification) :** Décode la séquence de caractères sans nécessiter d'alignement préalable pixel-par-caractère.

---

## 4. Architecture Détaillée du Microservice Python (`ocr-service/`)

### 4.1. Arborescence du Microservice
```
ocr-service/
├── Dockerfile                  # Image Python 3.11 slim avec dépendances C++ OpenCV
├── requirements.txt            # Dépendances PyTorch, FastAPI, EasyOCR
├── main.py                     # Serveur FastAPI, cycle de vie, endpoint POST /ocr/cin
├── models/
│   ├── __init__.py
│   └── schemas.py              # Schémas Pydantic (CinOcrResponse, FieldConfidence)
└── services/
    ├── __init__.py
    └── cin_parser.py           # Pipeline Regex bilingue, normalisation et scoring
```

### 4.2. Analyse des Dépendances (`requirements.txt`)
- `fastapi==0.115.0` : Framework web asynchrone haute performance basé sur Starlette et Pydantic.
- `uvicorn[standard]==0.30.6` : Serveur ASGI léger pour exécuter FastAPI.
- `easyocr==1.7.2` : Bibliothèque OCR PyTorch supportant 80+ langues simultanément.
- `torch==2.4.1` & `torchvision==0.19.1` : Moteur de calcul tensoriel et exécution des réseaux de neurones.
- `Pillow==10.4.0` : Traitement d'image en mémoire (décodage, conversion RGB, gestion des formats).
- `python-multipart==0.0.12` : Analyse des requêtes HTTP `multipart/form-data`.
- `numpy==1.26.4` : Manipulation matricielle des pixels de l'image.

### 4.3. Point d'Entrée & Gestion du Cycle de Vie (`main.py`)
```python
@asynccontextmanager
async def lifespan(app: FastAPI):
    global ocr_reader
    # Initialisation unique au démarrage (évite de recharger ~500Mo à chaque requête)
    ocr_reader = easyocr.Reader(
        lang_list=["ar", "fr", "en"],
        gpu=False,          # CPU par défaut (basculable à True si GPU NVIDIA/CUDA)
        verbose=False,
    )
    yield
```
- **Pattern Singleton pour le Modèle :** Le modèle EasyOCR est chargé une seule fois au boot de l'application via le gestionnaire de contexte `lifespan`.
- **Validation Sécuritaire :**
  - Vérification des types MIME autorisés : `image/jpeg`, `image/png`, `image/webp`.
  - Contrôle strict de la taille mémoire : limite étendue à 15 Mo.
- **Conversion d'Image :** Conversion systématique du flux binaire en image `RGB` via `PIL.Image.open(io.BytesIO(contents)).convert("RGB")`.

### 4.4. Logique d'Extraction & Regex Bilingues (`cin_parser.py`)

Une fois le texte brut extrait par EasyOCR, il traverse un pipeline de règles et d'expressions régulières spécifiquement conçues pour la carte d'identité tunisienne :

#### A. Détection du Numéro CIN (8 Chiffres)
```python
CIN_PATTERN = re.compile(r'\b([0-9]{8})\b')
```
- Recherche d'une séquence exacte de 8 chiffres isolée.
- Confiance attribuée : `0.99`.

#### B. Extraction du Nom et Prénom (Stratégie Bilingue à Repli)
- **Arabe en priorité :**
  - Nom : `r'(?:اللقب|لقب)[:\s]*([^\n\d]{2,40})'`
  - Prénom : `r'(?:الاسم|الإسم|اسم)[:\s]*([^\n\d]{2,40})'`
- **Latin / Français en fallback :**
  - Nom : `r'(?:Nom|NOM|Nom de famille|SURNAME)[:\s]*([A-ZÀ-Ÿa-zà-ÿ\s\-]{2,40})'`
  - Prénom : `r'(?:Prénom|PRENOM|Prenom|First name)[:\s]*([A-ZÀ-Ÿa-zà-ÿ\s\-]{2,40})'`
- **Normalisation :** Fonction `_normalize_name()` qui applique un formatage propre (suppression des espaces multiples, mise en majuscule de la première lettre de chaque mot).

#### C. Extraction de la Date de Naissance
- Analyse les formats `DD/MM/YYYY`, `DD-MM-YYYY`, `DD.MM.YYYY` ou `YYYY-MM-DD`.
- Vérification de cohérence métier : 1900 <= Année <= 2010.
- Sortie normalisée au format international ISO : `YYYY-MM-DD`.

#### D. Extraction de l'Adresse
- Détection des préfixes arabes `العنوان` ou français `Adresse / Domicile / Résidence`.
- Normalisation du texte et suppression des bruits OCR.

#### E. Nationalité
- Définie par défaut sur `"Tunisienne"` avec un score de confiance de `1.0` pour cette typologie de document.

#### F. Calcul du Score de Confiance Global
Le score global est la moyenne arithmétique des scores de confiance de chaque champ détecté.

### 4.5. Schémas de Données (`schemas.py`)
```python
class FieldConfidence(BaseModel):
    field: str           # Nom technique (ex: identityNumber)
    label: str           # Libellé UI (ex: N° CIN)
    value: str           # Donnée extraite
    confidence: float    # Score entre 0.0 et 1.0

class CinOcrResponse(BaseModel):
    identityNumber: Optional[str] = None
    firstName: Optional[str] = None
    lastName: Optional[str] = None
    dateOfBirth: Optional[str] = None
    nationality: Optional[str] = "Tunisienne"
    address: Optional[str] = None
    overallConfidence: float = 0.0
    fieldConfidences: List[FieldConfidence] = []
    processingTimeMs: int = 0
```

---

## 5. Passerelle Backend Spring Boot (`backend/`)

Le backend Spring Boot agit comme une passerelle sécurisée (*API Gateway pattern*) entre le navigateur client et le microservice OCR interne.

### 5.1. Pourquoi passer par Spring Boot plutôt que d'appeler l'OCR en direct depuis le Frontend ?
1. **Sécurité & Authentification :** L'endpoint FastAPI ne gère pas les tokens Keycloak. Spring Boot applique le contrôle d'accès avec `@PreAuthorize("hasRole('AGENT')")`.
2. **Cloisonnement Réseau :** En production, le conteneur `ocr-service` n'est pas exposé publiquement sur Internet. Seul Spring Boot peut le joindre sur le réseau privé Docker.
3. **Audit & Journalisation :** Traçabilité des opérations de scan dans les logs bancaires.

### 5.2. Contrôleur REST (`ClientController.java`)
```java
@PreAuthorize(SecurityRoles.AGENT)
@PostMapping(value = "/ocr-cin", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
@Operation(summary = "Extraire les données d'une carte CIN via IA OCR")
public CinOcrResponseDto extractCinData(@RequestParam("file") MultipartFile file) throws IOException {
    return ocrClientService.extractCinData(file);
}
```

### 5.3. Service Proxy (`OcrClientService.java`)
- Utilise le client moderne `RestClient` de Spring Framework.
- Encapsule le fichier uploadé dans un `ByteArrayResource` pour reconstruire une requête multipart vers le service Python.
- Gère la résilience : en cas d'indisponibilité de l'OCR (`ResourceAccessException`), une exception explicite est levée sans faire planter l'application.

```java
@PostConstruct
void init() {
    this.restClient = RestClient.builder()
            .baseUrl(ocrServiceUrl)
            .build();
}
```

---

## 6. Interface Utilisateur & Intégration Frontend (`frontend/`)

### 6.1. Registre Centralisé des Endpoints (`endpoints.ts`)
L'endpoint `/v1/clients/ocr-cin` est enregistré dans `API_ENDPOINTS.CLIENTS.OCR_CIN`.

### 6.2. Service Client OCR (`cinOcr.service.ts`)
- **Validation Préventive :** Valide le type de fichier (JPG, PNG, WEBP) et la taille (< 5 Mo) dans le navigateur avant toute émission réseau.
- **Gestionnaire d'États & Progression :** Émet des événements de progression pour piloter l'animation du scanner :
  1. `PREPROCESSING` (20%) : Préparation et envoi.
  2. `OCR_ANALYSIS` (50%) : Reconnaissance neuronale bilingue.
  3. `ENTITY_EXTRACTION` (90%) : Extraction des entités et validation regex.
  4. `COMPLETED` (100%) : Réception et affichage.

### 6.3. Composant Scanner HUD (`CinUploadScanner.tsx`)
Le composant offre une expérience utilisateur interactive :
- **Zone Drag & Drop réactive :** Surbrillance visuelle lors du survol de fichier.
- **Animation Laser HUD :** Faisceau lumineux animé en CSS (`scanLaser`) simulant un scanner optique pendant l'inférence.
- **Prévisualisation instantanée :** Utilisation de `URL.createObjectURL(file)`.
- **Badges de Confiance :** Affichage d'un pill par champ extrait avec indication de la certitude (ex: `N° CIN ✓ (99%)`, `Date de naissance ✓ (97%)`).

### 6.4. Pré-remplissage du Formulaire (`ClientFormModal.tsx`)
Intégration avec **React Hook Form** et **Zod** :
```typescript
const handleCinScanComplete = (extracted: CinExtractionResult) => {
  if (extracted.identityNumber) {
    setValue('identityNumber', extracted.identityNumber, { shouldValidate: true, shouldDirty: true })
  }
  if (extracted.firstName) {
    setValue('firstName', extracted.firstName, { shouldValidate: true, shouldDirty: true })
  }
  // ... pré-remplit Nom, Date de naissance, Nationalité, Adresse
}
```
- `{ shouldValidate: true }` : Relance immédiatement la validation Zod sur les champs remplis.
- `{ shouldDirty: true }` : Marque les champs comme modifiés pour la gestion de l'état du formulaire.
- L'agent bancaire conserve la main pour compléter les informations non présentes sur la CIN (email, téléphone, mot de passe d'accès).

---

## 7. Configuration & Déploiement

### 7.1. Variables d'Environnement (`.env`)
```properties
# URL du microservice OCR
# En mode développement local (sans Docker) :
OCR_SERVICE_URL=http://localhost:8000

# En mode Docker Compose (sur le réseau interne) :
# OCR_SERVICE_URL=http://ocr-service:8000
```

### 7.2. Conteneurisation (`docker-compose.yml`)
```yaml
ocr-service:
  build:
    context: ./ocr-service
    dockerfile: Dockerfile
  container_name: trustguard-ocr
  ports:
    - "8000:8000"
  volumes:
    - easyocr_models:/root/.EasyOCR   # Volume persistant pour stocker les ~500 Mo de modèles
  environment:
    - PYTHONUNBUFFERED=1
  restart: unless-stopped
  healthcheck:
    test: ["CMD", "curl", "-f", "http://localhost:8000/health"]
    interval: 30s
    timeout: 10s
    retries: 5
    start_period: 60s
```

---

## 8. Commandes Utiles de Vérification

### Lancer le microservice OCR seul (Mode local Python) :
```bash
cd ocr-service
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### Tester l'OCR en ligne de commande :
```bash
curl -X POST http://localhost:8000/ocr/cin \
  -F "file=@/chemin/vers/image_cin.jpg"
```

### Tester l'endpoint sécurisé via Spring Boot :
```bash
curl -X POST http://localhost:8080/api/v1/clients/ocr-cin \
  -H "Authorization: Bearer <TOKEN_JWT_KEYCLOAK>" \
  -F "file=@/chemin/vers/image_cin.jpg"
```
