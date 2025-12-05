# 🛡️ NIRD Quest - La Forge des Rebelles Numériques

Une plateforme communautaire gamifiée pour transformer la transition numérique en aventure collective.

[![Node.js](https://img.shields.io/badge/Node.js-14+-green.svg)](https://nodejs.org/)
[![License](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](https://github.com)

---

## 🎮 Fonctionnalités

### ✨ Nouvelles Fonctionnalités (v2.0)
- 🔔 **Notifications en temps réel** - Restez informé de vos activités
- 📊 **Graphiques de progression** - Visualisez votre évolution avec Chart.js
- 🌙 **Mode sombre/clair** - Adaptez l'interface à votre environnement
- ⏳ **Loading spinners** - Feedback visuel lors des chargements
- 🔥 **Streaks quotidiennes** - Maintenez votre série de connexions

### 🎯 Fonctionnalités Principales
- 📈 **Système de progression** - Niveaux, XP et badges
- ⚔️ **Quêtes gamifiées** - Missions principales, quotidiennes et communautaires
- 🌍 **Simulateur d'impact** - Calculez vos économies CO₂ et financières
- 👥 **Communauté** - Partagez vos succès et découvertes
- 🔨 **La Forge** - Bibliothèque de ressources open source
- 🔐 **Authentification** - Système sécurisé avec JWT

---

## 🚀 Démarrage Rapide

### Prérequis
- Node.js v14 ou supérieur
- npm ou yarn

### Installation

```bash
# 1. Cloner le dépôt
git clone <url-du-repo>
cd nird-quest

# 2. Installer les dépendances
npm install

# 3. Configurer l'environnement (optionnel)
cp .env.example .env

# 4. Démarrer le serveur
npm start
```

🌐 **Ouvrir [http://localhost:3000](http://localhost:3000)**

### Utilisation

1. **Créer un compte** - Inscription rapide avec email et mot de passe
2. **Explorer les quêtes** - Découvrez les missions NIRD disponibles
3. **Compléter des défis** - Gagnez de l'XP et débloquez des badges
4. **Utiliser le simulateur** - Calculez votre impact sur 5 ans
5. **Rejoindre la communauté** - Partagez vos réussites
6. **Accéder à La Forge** - Ressources et outils open source

---

## 🛠️ Stack Technique

### Frontend
- HTML5 / CSS3 / JavaScript Vanilla
- Chart.js v4.4.0 pour les graphiques
- Design responsive mobile-first

### Backend
- Node.js + Express.js
- SQLite pour la persistance
- JWT pour l'authentification
- bcrypt pour la sécurité

### Architecture
- API REST
- Single Page Application (SPA)
- Variables CSS pour les thèmes

---

## 📁 Structure du Projet

```
nird-quest/
├── index.html          # Page principale
├── style.css           # Styles et thèmes
├── script.js           # Logique frontend
├── api.js              # Client API
├── server.js           # Serveur Express
├── database/
│   ├── db.js           # Configuration DB
│   └── init.sql        # Schéma SQL
├── routes/
│   ├── auth.js         # Routes authentification
│   ├── quests.js       # Routes quêtes
│   ├── community.js    # Routes communauté
│   ├── forge.js        # Routes forge
│   ├── simulator.js    # Routes simulateur
│   └── user.js         # Routes utilisateur
├── middleware/
│   └── auth.js         # Middleware JWT
└── package.json
```

---

## 🎯 Système de Progression

### Niveaux & XP
- **Niveau 1** : Rebelle Débutant (0-100 XP)
- **Niveau 2** : Écocitoyen Numérique (100-300 XP)
- **Niveau 3** : Maître du Libre (300-600 XP)
- **Niveau 5+** : Forgeron NIRD (1000+ XP)

### Gains d'XP
- Compléter une quête facile : **50-100 XP**
- Compléter une quête difficile : **150-200 XP**
- Utiliser le simulateur : **25 XP**
- Télécharger une ressource : **15 XP**
- Partager un post : **10 XP**

### Badges
- 🐧 **Pingouin Rebelle** - Installer Linux
- 💡 **Économiseur** - Audit de sobriété numérique
- ♻️ **Reconditionneur** - Atelier de réemploi
- 🔨 **Forgeron** - Contribuer 5 ressources
- 👥 **Mentor** - Aider 10 établissements

---

## 🎨 Thèmes

### Mode Sombre (défaut)
Thème optimisé pour une utilisation prolongée avec fond sombre et contrastes adaptés.

### Mode Clair
Thème lumineux pour environnements bien éclairés.

**Basculer** : Cliquez sur l'icône 🌙/☀️ dans le header.

---

## 📊 API Endpoints

### Authentification
- `POST /api/auth/register` - Inscription
- `POST /api/auth/login` - Connexion
- `POST /api/auth/logout` - Déconnexion

### Utilisateur
- `GET /api/user/profile` - Profil utilisateur
- `GET /api/user/badges` - Badges obtenus
- `GET /api/user/activity` - Activités récentes

### Quêtes
- `GET /api/quests` - Liste des quêtes
- `POST /api/quests/:id/start` - Démarrer une quête
- `POST /api/quests/:id/complete` - Compléter une quête

### Communauté
- `GET /api/community/posts` - Posts de la communauté
- `POST /api/community/posts` - Créer un post
- `GET /api/community/leaderboard` - Classement

### Forge
- `GET /api/forge/resources` - Ressources disponibles
- `POST /api/forge/resources` - Partager une ressource

### Simulateur
- `POST /api/simulator/calculate` - Calculer l'impact

---

## 🔧 Configuration

### Variables d'Environnement

Créez un fichier `.env` :

```env
PORT=3000
JWT_SECRET=votre_secret_jwt_super_securise
DATABASE_PATH=./database/nird.db
```

### Base de Données

SQLite est utilisé par défaut. La base de données est automatiquement créée au premier démarrage.

Pour réinitialiser :
```bash
rm database/nird.db
npm start
```

---

## 🧪 Tests

### Tester l'API

```bash
# Health check
curl http://localhost:3000/api/health

# Inscription
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"test","email":"test@example.com","password":"password123"}'

# Connexion
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"test","password":"password123"}'
```

---

## 🐛 Dépannage

### Port déjà utilisé
```bash
# Tuer le processus existant
pkill -f "node server.js"
npm start
```

### Erreurs de base de données
```bash
# Réinitialiser la base
rm database/nird.db
npm start
```

### Cache navigateur
Vider le cache avec `Ctrl + Shift + R` (ou `Cmd + Shift + R` sur Mac)

---

## 🤝 Contribution

Les contributions sont les bienvenues !

1. Fork le projet
2. Créez votre branche (`git checkout -b feature/amazing-feature`)
3. Committez vos changements (`git commit -m 'Add amazing feature'`)
4. Push vers la branche (`git push origin feature/amazing-feature`)
5. Ouvrez une Pull Request

---

## 📜 Licence

Ce projet est sous licence MIT. Voir le fichier [LICENSE](LICENSE) pour plus de détails.

---

## 🙏 Remerciements

- **Collectif NIRD** - Pour l'initiative et la vision
- **Lycée Carnot de Bruay-la-Buissière** - Pionnier de la démarche
- **Communauté du logiciel libre** - Pour l'inspiration
- **Nuit de l'Info 2025** - Pour le challenge

---

## 🎯 Message

> "Face au Goliath numérique, soyons le village résistant qui montre qu'une autre voie est possible : un numérique **inclusif**, **responsable** et **durable**."

🛡️ **Rejoins la résistance numérique. Deviens un Rebelle NIRD !** 🐧

---

**Développé avec ❤️ pour la Nuit de l'Info 2025**
