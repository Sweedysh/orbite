import { randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
import type { Cookies } from '@sveltejs/kit';
import { db } from './db';

const COOKIE = 'orbite_session';
const DAYS_30 = 30 * 24 * 3600 * 1000;

export function hashPassword(pw: string) {
	const salt = randomBytes(16);
	return `${salt.toString('hex')}:${scryptSync(pw, salt, 64).toString('hex')}`;
}

export function verifyPassword(pw: string, stored: string) {
	const [salt, hash] = stored.split(':');
	const a = Buffer.from(hash, 'hex');
	const b = scryptSync(pw, Buffer.from(salt, 'hex'), 64);
	return a.length === b.length && timingSafeEqual(a, b);
}

const sha = (t: string) => createHash('sha256').update(t).digest('hex');

export function createSession(userId: number, cookies: Cookies, secure: boolean) {
	const token = randomBytes(32).toString('base64url');
	db.prepare('INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)').run(sha(token), userId, Date.now() + DAYS_30);
	cookies.set(COOKIE, token, { path: '/', httpOnly: true, sameSite: 'lax', secure, maxAge: DAYS_30 / 1000 });
}

export function sessionUser(cookies: Cookies) {
	const token = cookies.get(COOKIE);
	if (!token) return null;
	const row = db
		.prepare(
			`SELECT u.id, u.username, u.display_name, u.tz, u.theme, u.avatar, u.role, u.onboarded, s.expires_at
			 FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id = ? AND u.disabled = 0`
		)
		.get(sha(token)) as
		| { id: number; username: string; display_name: string; tz: string; theme: string; avatar: string; role: string; onboarded: number; expires_at: number }
		| undefined;
	if (!row || row.expires_at < Date.now()) return null;
	// Prolonge la session si elle est à moins de 15 jours de l'expiration.
	if (row.expires_at - Date.now() < DAYS_30 / 2) {
		db.prepare('UPDATE sessions SET expires_at = ? WHERE id = ?').run(Date.now() + DAYS_30, sha(token));
	}
	return { id: row.id, username: row.username, displayName: row.display_name, tz: row.tz, theme: row.theme, avatar: row.avatar, role: row.role, onboarded: !!row.onboarded };
}

export function destroySession(cookies: Cookies) {
	const token = cookies.get(COOKIE);
	if (token) db.prepare('DELETE FROM sessions WHERE id = ?').run(sha(token));
	cookies.delete(COOKIE, { path: '/' });
}

/** Noms réservés : personne ne peut s'inscrire avec. */
export const RESERVED_USERNAMES = ['debug', 'admin', 'administrateur', 'root', 'system', 'orbite', 'support'];

/** Déconnecte toutes les sessions d'un utilisateur (changement de mot de passe, désactivation…). */
export function destroyAllSessions(userId: number, exceptCookies?: Cookies) {
	const keep = exceptCookies?.get(COOKIE);
	if (keep) db.prepare('DELETE FROM sessions WHERE user_id = ? AND id != ?').run(userId, sha(keep));
	else db.prepare('DELETE FROM sessions WHERE user_id = ?').run(userId);
}

export const registrationOpen = () => {
	const setting = process.env.ALLOW_REGISTRATION ?? 'true';
	if (setting === 'true') return true;
	// « first » : seul le tout premier compte peut être créé.
	const { n } = db.prepare('SELECT COUNT(*) n FROM users').get() as { n: number };
	return setting === 'first' && n === 0;
};
