# 🏭 LEONI — Application Modes Opératoires (Câblages)

Application web fullstack pour la digitalisation des modes opératoires LEONI (Fiat 600 / ODM 2465 / MHEV).

---

## 📋 Table des matières
- [Architecture](#architecture)
- [Prérequis](#prérequis)
- [Installation rapide (Docker)](#installation-rapide-docker)
- [Installation manuelle](#installation-manuelle)
- [Comptes par défaut](#comptes-par-défaut)
- [Fonctionnalités](#fonctionnalités)
- [Structure du projet](#structure-du-projet)

---

## 🏗 Architecture

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   React.js      │────▶│   Node.js       │────▶│  PostgreSQL     │
│   Frontend      │     │   Express API   │     │  Database       │
│   Port: 3000    │     │   Port: 5000    │     │  Port: 5432     │
└─────────────────┘     └─────────────────┘     └─────────────────┘
         │                       │
         └──── Socket.io ────────┘
              (Temps réel)
```

**Stack technique:**
- **Frontend:** React 18 + React Router v6 + Socket.io Client
- **Backend:** Node.js + Express + Socket.io
- **Base de données:** PostgreSQL 15
- **Auth:** JWT + bcrypt (hash salted)
- **Temps réel:** WebSockets (Socket.io)
- **Déploiement:** Docker + Docker Compose / Nginx

---

## ✅ Prérequis

### Option 1 — Docker (Recommandé)
- Docker Desktop installé
- Docker Compose v2+

### Option 2 — Manuelle
- Node.js 18+
- PostgreSQL 15+
- npm 9+

---

## 🚀 Installation rapide (Docker)

```bash
# 1. Cloner / extraire le projet
cd leoni-mo-app

# 2. Lancer tous les services
docker-compose up -d

# 3. Initialiser la base de données et importer l'Excel
docker exec leoni_backend node src/utils/seed.js

# 4. Accéder à l'application
# Frontend: http://localhost:3000
# API:      http://localhost:5000/api
```

---

## 🛠 Installation manuelle

### 1. PostgreSQL
```sql
-- Créer la base de données
CREATE DATABASE leoni_mo;
```

### 2. Backend
```bash
cd backend

# Copier et configurer les variables d'environnement
cp .env.example .env
# Éditer .env avec vos paramètres PostgreSQL

# Installer les dépendances
npm install

# Initialiser la DB et importer le fichier Excel
node src/utils/seed.js /chemin/vers/MO_UPDATE.xlsx

# Démarrer le serveur
npm run dev       # développement
npm start         # production
```

### 3. Frontend
```bash
cd frontend

# Installer les dépendances
npm install

# Démarrer l'application React
npm start         # développement → http://localhost:3000
npm run build     # build production
```

---

## 🔑 Comptes par défaut

| Rôle | Email | Mot de passe |
|------|-------|--------------|
| Admin | admin@leoni.com | Admin@Leoni2025 |
| Technicien | tech@leoni.com | Tech@Leoni2025 |
| Opérateur | operateur@leoni.com | Oper@Leoni2025 |

> ⚠️ **Changer ces mots de passe en production !**

---

## 🎯 Fonctionnalités

### 👷 Interface Opérateur
- **Scanner** une référence câble (code-barres ou saisie manuelle)
- **Affichage** du mode opératoire en tableau style Excel
- **Filtre** par poste de travail
- **Réclamation** avec priorité (basse / normale / haute / critique)
- **Médias** : images et vidéos associées au mode opératoire
- **Historique** de ses propres réclamations + réponses technicien

### 🔧 Interface Technicien
- **Réception en temps réel** des nouvelles réclamations (WebSocket)
- **Tableau de bord** avec statistiques (ouvertes, résolues, par poste)
- **Suggestion IA** automatique basée sur les mots-clés du problème
- **Répondre** aux réclamations avec solution
- **Changer le statut** (ouverte → en cours → résolue)
- **Consultation** des modes opératoires

### 👨‍💼 Interface Admin
- **Dashboard** : KPIs, graphiques, réclamations récentes
- **Modes opératoires** : visualiser, modifier, changer statut (brouillon/validé/publié/obsolète)
- **Import Excel** : synchroniser MO_UPDATE.xlsx → PostgreSQL (drag & drop)
- **Médias** : uploader images et vidéos par poste/opération
- **Utilisateurs** : créer, modifier, activer/désactiver
- **Audit logs** : traçabilité complète de toutes les actions

### 🔐 Sécurité
- JWT tokens avec expiration 8h
- Verrouillage après 3 tentatives échouées (15min)
- Réinitialisation par OTP (email)
- Hash bcrypt (rounds=12)
- Rate limiting (API + auth)
- Helmet.js (headers sécurité)
- CORS configuré
- Gestion des rôles (Admin / Technicien / Opérateur)

### 🤖 Intelligence Artificielle
- **Analyse des réclamations** par mots-clés
- **Suggestions automatiques** selon le type de problème :
  - Fil cassé/coupé → procédure de remplacement
  - Mauvais encliquetage → vérification connecteur
  - Problème de couleur → vérification COL/repère
  - Longueur incorrecte → vérification spécification
  - Problème boîtier → vérification référence
  - Toufix/fixation → vérification couple

---

## 📁 Structure du projet

```
leoni-mo-app/
├── backend/
│   ├── src/
│   │   ├── controllers/
│   │   │   ├── authController.js        # Login, OTP reset
│   │   │   ├── modeOperatoireController.js  # Scan, import Excel
│   │   │   ├── reclamationController.js # CRUD + IA suggestion
│   │   │   └── userController.js        # Admin users
│   │   ├── middleware/
│   │   │   └── auth.js                  # JWT + roles + audit
│   │   ├── models/
│   │   │   └── db.js                    # PostgreSQL schema
│   │   ├── routes/
│   │   │   └── index.js                 # All REST routes
│   │   ├── utils/
│   │   │   └── seed.js                  # DB init + Excel import
│   │   └── server.js                    # Express + Socket.io
│   ├── uploads/                         # Médias uploadés
│   ├── .env.example
│   ├── Dockerfile
│   └── package.json
│
├── frontend/
│   ├── public/
│   │   └── index.html
│   ├── src/
│   │   ├── context/
│   │   │   ├── AuthContext.js           # Auth state global
│   │   │   └── SocketContext.js         # WebSocket + notifs
│   │   ├── pages/
│   │   │   ├── LoginPage.js             # Login + OTP reset
│   │   │   ├── OperatorPage.js          # Interface opérateur
│   │   │   ├── OperatorReclamationsPage.js
│   │   │   ├── TechnicienPage.js        # Interface technicien
│   │   │   ├── AdminDashboard.js        # Dashboard admin
│   │   │   ├── AdminMOPage.js           # Gestion MO
│   │   │   ├── AdminImportPage.js       # Import Excel + médias
│   │   │   └── AdminUsersPage.js        # Gestion utilisateurs
│   │   ├── components/shared/
│   │   │   ├── Sidebar.js               # Navigation latérale
│   │   │   └── TopBar.js                # Barre supérieure + notifs
│   │   ├── services/
│   │   │   └── api.js                   # Axios + toutes les APIs
│   │   ├── App.js                       # Routes + Layout
│   │   ├── index.js
│   │   └── index.css                    # Design system industriel
│   ├── Dockerfile
│   ├── nginx.conf
│   └── package.json
│
├── docker-compose.yml
└── README.md
```

---

## 🗄️ Modèle de base de données

```sql
users              -- Opérateurs, techniciens, admins
mode_operatoire    -- Données Excel (943 enregistrements Fiat 600)
cable_references   -- 408 références câbles (colonnes Excel)
media              -- Images et vidéos par poste/opération
reclamations       -- Réclamations opérateurs
audit_logs         -- Journal de traçabilité
otp_codes          -- Codes OTP pour reset mot de passe
```

---

## 🔌 API REST — Endpoints principaux

```
POST   /api/auth/login              # Connexion
GET    /api/auth/me                 # Profil utilisateur
POST   /api/auth/forgot-password    # Demander OTP
POST   /api/auth/reset-password     # Réinitialiser avec OTP

GET    /api/mo/postes               # Liste des postes
GET    /api/mo/references           # Références câbles
GET    /api/mo/scan?reference=X     # Scanner une référence
GET    /api/mo                      # Tous les MO (admin/tech)
PUT    /api/mo/:id                  # Modifier un MO (admin)
POST   /api/mo/import               # Importer Excel (admin)
GET    /api/mo/media                # Médias d'un poste

POST   /api/media/upload            # Uploader image/vidéo

POST   /api/reclamations            # Créer réclamation
GET    /api/reclamations            # Lister réclamations
PUT    /api/reclamations/:id        # Répondre (technicien)
GET    /api/reclamations/stats      # Statistiques

GET    /api/users                   # Liste utilisateurs (admin)
POST   /api/users                   # Créer utilisateur (admin)
PUT    /api/users/:id               # Modifier utilisateur (admin)
DELETE /api/users/:id               # Désactiver (admin)
GET    /api/audit-logs              # Journal d'audit (admin)
```

---

## ⚡ WebSocket Events

```javascript
// Client → Serveur
socket.emit('join', { role, userId })

// Serveur → Techniciens (room 'techniciens')
socket.on('new_reclamation', { reclamation, operateur })

// Serveur → Opérateur (room 'user_<id>')
socket.on('reclamation_resolved', { reclamation })
```

---

## 🔧 Variables d'environnement (.env)

```env
PORT=5000
DATABASE_URL=postgresql://postgres:password@localhost:5432/leoni_mo
JWT_SECRET=your_secret_key_here
JWT_EXPIRES_IN=8h
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your@email.com
SMTP_PASS=your_password
FRONTEND_URL=http://localhost:3000
MAX_LOGIN_ATTEMPTS=3
```

---

## 📱 Compatibilité
- ✅ Chrome, Firefox, Edge (dernières versions)
- ✅ Tablettes industrielles
- ✅ Responsive design
- ✅ Mode sombre (design industriel)

---

*Projet de fin d'études — Génie Logiciel — LEONI Câblages*
