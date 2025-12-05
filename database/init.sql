-- NIRD Quest Database Schema

-- Users table
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    xp INTEGER DEFAULT 0,
    level INTEGER DEFAULT 1,
    avatar TEXT DEFAULT '🧑',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    last_login DATETIME
);

-- Badges table
CREATE TABLE IF NOT EXISTS badges (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    emoji TEXT NOT NULL,
    description TEXT NOT NULL,
    required_xp INTEGER DEFAULT 0
);

-- User badges (earned badges)
CREATE TABLE IF NOT EXISTS user_badges (
    user_id INTEGER NOT NULL,
    badge_id TEXT NOT NULL,
    earned_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, badge_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (badge_id) REFERENCES badges(id) ON DELETE CASCADE
);

-- Quests table
CREATE TABLE IF NOT EXISTS quests (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    difficulty TEXT NOT NULL CHECK(difficulty IN ('facile', 'moyen', 'difficile')),
    category TEXT NOT NULL,
    reward_xp INTEGER NOT NULL,
    badge_id TEXT,
    type TEXT NOT NULL CHECK(type IN ('main', 'daily', 'community')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (badge_id) REFERENCES badges(id)
);

-- User quests (completion tracking)
CREATE TABLE IF NOT EXISTS user_quests (
    user_id INTEGER NOT NULL,
    quest_id TEXT NOT NULL,
    status TEXT DEFAULT 'active' CHECK(status IN ('active', 'completed')),
    completed_at DATETIME,
    PRIMARY KEY (user_id, quest_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (quest_id) REFERENCES quests(id) ON DELETE CASCADE
);

-- Community posts
CREATE TABLE IF NOT EXISTS posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    content TEXT NOT NULL,
    is_solution BOOLEAN DEFAULT 0,
    likes INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Post likes tracking
CREATE TABLE IF NOT EXISTS post_likes (
    user_id INTEGER NOT NULL,
    post_id INTEGER NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, post_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE
);

-- La Forge resources
CREATE TABLE IF NOT EXISTS forge_resources (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    category TEXT NOT NULL CHECK(category IN ('guides', 'outils', 'configurations', 'scripts')),
    description TEXT NOT NULL,
    author_id INTEGER NOT NULL,
    file_url TEXT,
    likes INTEGER DEFAULT 0,
    downloads INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Resource likes tracking
CREATE TABLE IF NOT EXISTS resource_likes (
    user_id INTEGER NOT NULL,
    resource_id INTEGER NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, resource_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (resource_id) REFERENCES forge_resources(id) ON DELETE CASCADE
);

-- Simulator results (for tracking and stats)
CREATE TABLE IF NOT EXISTS simulator_results (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    computers INTEGER NOT NULL,
    age INTEGER NOT NULL,
    usage INTEGER NOT NULL,
    actions_enabled TEXT, -- JSON array of enabled actions
    money_saved INTEGER,
    co2_saved INTEGER,
    devices_saved INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Insert default badges
INSERT OR IGNORE INTO badges (id, name, emoji, description, required_xp) VALUES
    ('pingouin-rebelle', 'Pingouin Rebelle', '🐧', 'Installer Linux sur au moins une machine', 0),
    ('economiseur', 'Économiseur', '💡', 'Réaliser un audit de sobriété numérique', 0),
    ('reconditionneur', 'Reconditionneur', '♻️', 'Organiser un atelier de réemploi', 0),
    ('forgeron', 'Forgeron', '🔨', 'Contribuer 5 ressources à La Forge', 0),
    ('mentor', 'Mentor', '👥', 'Aider 10 autres établissements', 0),
    ('pionnier', 'Pionnier', '⭐', 'Être parmi les 10 premiers inscrits', 0);

-- Insert main quests
INSERT OR IGNORE INTO quests (id, title, description, difficulty, category, reward_xp, badge_id, type) VALUES
    ('install-linux', '🐧 Premier Pas vers le Libre', 'Installe Linux sur au moins une machine de ton établissement', 'facile', 'linux', 100, 'pingouin-rebelle', 'main'),
    ('audit-sobriete', '💡 Audit de Sobriété', 'Réalise un audit énergétique de ton parc informatique', 'moyen', 'sobriete', 150, 'economiseur', 'main'),
    ('atelier-reemploi', '♻️ Atelier de Réemploi', 'Organise un atelier de reconditionnement avec les élèves', 'difficile', 'reemploi', 200, 'reconditionneur', 'main'),
    ('contribuer-forge', '🔨 Partage tes Outils', 'Contribue une ressource à La Forge des communs', 'facile', 'forge', 80, NULL, 'main'),
    ('formation-libre', '📚 Formation au Libre', 'Suis ou crée une formation sur les logiciels libres', 'moyen', 'formation', 120, NULL, 'main'),
    ('calculer-impact', '🌍 Mesure ton Impact', 'Utilise le simulateur pour calculer ton impact NIRD', 'facile', 'impact', 50, NULL, 'main');

-- Insert daily quests
INSERT OR IGNORE INTO quests (id, title, description, difficulty, category, reward_xp, badge_id, type) VALUES
    ('daily-share', '📢 Partage Quotidien', 'Partage une réussite NIRD avec la communauté', 'facile', 'community', 25, NULL, 'daily'),
    ('daily-help', '🤝 Entraide', 'Aide un autre établissement en commentant une publication', 'facile', 'community', 30, NULL, 'daily'),
    ('daily-resource', '📥 Découverte', 'Télécharge une ressource de La Forge', 'facile', 'forge', 20, NULL, 'daily');
