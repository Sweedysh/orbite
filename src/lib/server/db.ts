import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const dir = process.env.DATA_DIR ?? './data';
mkdirSync(dir, { recursive: true });

export const db = new DatabaseSync(process.env.DB_PATH ?? join(dir, 'orbite.db'));
db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

// Migrations : on ajoute toujours à la fin, on ne modifie jamais une étape existante.
const MIGRATIONS = [
	`CREATE TABLE users (
		id INTEGER PRIMARY KEY,
		username TEXT NOT NULL UNIQUE COLLATE NOCASE,
		pass_hash TEXT NOT NULL,
		display_name TEXT NOT NULL,
		tz TEXT NOT NULL DEFAULT 'America/Toronto',
		theme TEXT NOT NULL DEFAULT 'pastel',
		onboarded INTEGER NOT NULL DEFAULT 0,
		xp INTEGER NOT NULL DEFAULT 0,
		stardust INTEGER NOT NULL DEFAULT 0,
		sector INTEGER NOT NULL DEFAULT 1,
		sector_dmg INTEGER NOT NULL DEFAULT 0,
		created_at TEXT NOT NULL DEFAULT (datetime('now'))
	);
	CREATE TABLE sessions (
		id TEXT PRIMARY KEY,
		user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		expires_at INTEGER NOT NULL
	);
	CREATE TABLE habits (
		id INTEGER PRIMARY KEY,
		user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		name TEXT NOT NULL,
		icon TEXT NOT NULL,
		kind TEXT NOT NULL CHECK (kind IN ('build','quit')),
		target INTEGER NOT NULL DEFAULT 1,
		unit TEXT,
		days TEXT NOT NULL DEFAULT '1111111',
		cost_per_day REAL NOT NULL DEFAULT 0,
		reasons TEXT NOT NULL DEFAULT '[]',
		quit_since TEXT,
		created_day TEXT NOT NULL,
		archived INTEGER NOT NULL DEFAULT 0
	);
	CREATE TABLE checks (
		habit_id INTEGER NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
		day TEXT NOT NULL,
		count INTEGER NOT NULL DEFAULT 0,
		rewarded INTEGER NOT NULL DEFAULT 0,
		xp INTEGER NOT NULL DEFAULT 0,
		PRIMARY KEY (habit_id, day)
	);
	CREATE TABLE relapses (
		id INTEGER PRIMARY KEY,
		habit_id INTEGER NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
		at TEXT NOT NULL DEFAULT (datetime('now'))
	);
	CREATE TABLE items (
		id INTEGER PRIMARY KEY,
		user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		slot TEXT NOT NULL,
		name TEXT NOT NULL,
		rarity TEXT NOT NULL,
		power INTEGER NOT NULL,
		level INTEGER NOT NULL DEFAULT 0,
		equipped INTEGER NOT NULL DEFAULT 0
	);
	CREATE TABLE capsules (
		user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		day TEXT NOT NULL,
		tier TEXT NOT NULL,
		item_id INTEGER,
		PRIMARY KEY (user_id, day)
	);
	CREATE TABLE achievements (
		user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		code TEXT NOT NULL,
		at TEXT NOT NULL DEFAULT (datetime('now')),
		PRIMARY KEY (user_id, code)
	);`,
	// v2 : le thème Bleu royal devient le thème par défaut.
	`UPDATE users SET theme = 'royal' WHERE theme = 'pastel';`,
	// v3 : choix de l'astronaute (silhouette + couleur de peau).
	`ALTER TABLE users ADD COLUMN avatar TEXT NOT NULL DEFAULT '🧑‍🚀';`,
	// v4 : rôle (« debug » = outils de test) et compte désactivé.
	`ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'user';
	 ALTER TABLE users ADD COLUMN disabled INTEGER NOT NULL DEFAULT 0;`,
	// v5 : charges d'attaque, paliers de séries, boss de la semaine, tâches ponctuelles.
	`ALTER TABLE users ADD COLUMN charges INTEGER NOT NULL DEFAULT 0;
	 CREATE TABLE streak_rewards (
		habit_id INTEGER NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
		days INTEGER NOT NULL,
		at TEXT NOT NULL DEFAULT (datetime('now')),
		PRIMARY KEY (habit_id, days)
	 );
	 CREATE TABLE weekly_boss (
		user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		week TEXT NOT NULL,
		at TEXT NOT NULL DEFAULT (datetime('now')),
		PRIMARY KEY (user_id, week)
	 );
	 CREATE TABLE tasks (
		id INTEGER PRIMARY KEY,
		user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		title TEXT NOT NULL,
		done_day TEXT,
		created_at TEXT NOT NULL DEFAULT (datetime('now'))
	 );
	 CREATE INDEX tasks_user ON tasks (user_id, done_day);`,
	// v6 : codes de récupération (mot de passe oublié, sans courriel).
	`CREATE TABLE recovery_codes (
		user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		code_hash TEXT NOT NULL,
		used_at TEXT,
		PRIMARY KEY (user_id, code_hash)
	 );`,
	// v7 : l'apparence (thème, astronaute) est gardée sur l'appareil, plus en base.
	`ALTER TABLE users DROP COLUMN theme;
	 ALTER TABLE users DROP COLUMN avatar;`
];

const { user_version } = db.prepare('PRAGMA user_version').get() as { user_version: number };
for (let v = user_version; v < MIGRATIONS.length; v++) {
	db.exec('BEGIN');
	db.exec(MIGRATIONS[v]);
	db.exec(`PRAGMA user_version = ${v + 1}`);
	db.exec('COMMIT');
}

export function tx<T>(fn: () => T): T {
	db.exec('BEGIN IMMEDIATE');
	try {
		const r = fn();
		db.exec('COMMIT');
		return r;
	} catch (e) {
		db.exec('ROLLBACK');
		throw e;
	}
}
