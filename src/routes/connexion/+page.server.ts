import { fail, redirect } from '@sveltejs/kit';
import { db } from '#lib/server/db.js';
import { createSession, destroySession, hashPassword, registrationOpen, verifyPassword } from '#lib/server/auth.js';
import { DEFAULT_THEME } from '#lib/themes.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => {
	if (locals.user) redirect(303, '/');
	return { canRegister: registrationOpen() };
};

const validTz = (tz: string) => {
	try {
		new Intl.DateTimeFormat('en', { timeZone: tz });
		return tz;
	} catch {
		return 'America/Toronto';
	}
};

export const actions: Actions = {
	login: async ({ request, cookies, url }) => {
		const f = await request.formData();
		const username = String(f.get('username') ?? '').trim();
		const password = String(f.get('password') ?? '');
		const u = db.prepare('SELECT id, pass_hash FROM users WHERE username = ?').get(username) as { id: number; pass_hash: string } | undefined;
		if (!u || !verifyPassword(password, u.pass_hash)) return fail(400, { mode: 'login', username, error: 'Nom d’utilisateur ou mot de passe incorrect.' });
		createSession(u.id, cookies, url.protocol === 'https:');
		redirect(303, '/');
	},
	register: async ({ request, cookies, url }) => {
		if (!registrationOpen()) return fail(403, { mode: 'register', username: '', error: 'Les inscriptions sont fermées sur ce serveur.' });
		const f = await request.formData();
		const username = String(f.get('username') ?? '').trim();
		const password = String(f.get('password') ?? '');
		const name = String(f.get('name') ?? '').trim() || username;
		if (!/^[\p{L}\p{N}_.-]{3,30}$/u.test(username)) return fail(400, { mode: 'register', username, error: 'Nom d’utilisateur : 3 à 30 lettres ou chiffres.' });
		if (password.length < 8) return fail(400, { mode: 'register', username, error: 'Mot de passe : au moins 8 caractères.' });
		if (db.prepare('SELECT 1 FROM users WHERE username = ?').get(username)) return fail(400, { mode: 'register', username, error: 'Ce nom d’utilisateur est déjà pris.' });
		const r = db.prepare('INSERT INTO users (username, pass_hash, display_name, tz, theme) VALUES (?, ?, ?, ?, ?)')
			.run(username, hashPassword(password), name.slice(0, 40), validTz(String(f.get('tz') ?? '')), DEFAULT_THEME);
		createSession(Number(r.lastInsertRowid), cookies, url.protocol === 'https:');
		redirect(303, '/bienvenue');
	},
	logout: ({ cookies }) => {
		destroySession(cookies);
		redirect(303, '/connexion');
	}
};
