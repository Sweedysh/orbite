import { fail, redirect } from '@sveltejs/kit';
import { db } from '#lib/server/db.js';
import { RESERVED_USERNAMES, createSession, destroySession, hashPassword, registrationOpen, verifyPassword } from '#lib/server/auth.js';
import { DEFAULT_THEME } from '#lib/themes.js';
import { RULES, blockedFor, clear, hit, waitMessage } from '#lib/server/ratelimit.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, url }) => {
	if (locals.user) redirect(303, '/');
	const notice = url.searchParams.has('supprime')
		? 'Ton compte et toutes tes données ont été supprimés définitivement. Merci d’avoir essayé Orbite 🧑‍🚀'
		: url.searchParams.has('desactive')
			? 'Ton compte est désactivé. Reconnecte-toi quand tu veux pour le réactiver.'
			: null;
	return { canRegister: registrationOpen(), notice };
};

const validTz = (tz: string) => {
	try {
		new Intl.DateTimeFormat('en', { timeZone: tz });
		return tz;
	} catch {
		return 'America/Toronto';
	}
};

/** Adresse IP du visiteur (via l'en-tête du reverse proxy si configuré). */
function clientIp(getClientAddress: () => string) {
	try {
		return getClientAddress();
	} catch {
		return 'inconnue';
	}
}

// Hachage factice : une connexion avec un nom inconnu prend le même temps qu'avec un vrai nom,
// pour ne pas révéler quels comptes existent.
const DUMMY_HASH = hashPassword('pas-un-vrai-mot-de-passe');

export const actions: Actions = {
	login: async ({ request, cookies, url, getClientAddress }) => {
		const f = await request.formData();
		const username = String(f.get('username') ?? '').trim().slice(0, 60);
		const password = String(f.get('password') ?? '').slice(0, 200);
		const ip = clientIp(getClientAddress);
		const userKey = `login:user:${username.toLowerCase()}`;
		const ipKey = `login:ip:${ip}`;
		const wait = Math.max(blockedFor(userKey), blockedFor(ipKey));
		if (wait) return fail(429, { mode: 'login', username, error: waitMessage(wait) });

		const u = db.prepare('SELECT id, pass_hash, disabled FROM users WHERE username = ?').get(username) as { id: number; pass_hash: string; disabled: number } | undefined;
		const ok = verifyPassword(password, u?.pass_hash ?? DUMMY_HASH) && !!u;
		if (!ok) {
			hit(userKey, RULES.loginUser);
			hit(ipKey, RULES.loginIp);
			const now = Math.max(blockedFor(userKey), blockedFor(ipKey));
			return fail(now ? 429 : 400, { mode: 'login', username, error: now ? waitMessage(now) : 'Nom d’utilisateur ou mot de passe incorrect.' });
		}
		clear(userKey);
		createSession(u!.id, cookies, url.protocol === 'https:');
		// Se reconnecter réactive un compte désactivé.
		if (u!.disabled) {
			db.prepare('UPDATE users SET disabled = 0 WHERE id = ?').run(u!.id);
			redirect(303, '/?bon-retour');
		}
		redirect(303, '/');
	},
	register: async ({ request, cookies, url, getClientAddress }) => {
		if (!registrationOpen()) return fail(403, { mode: 'register', username: '', error: 'Les inscriptions sont fermées sur ce serveur.' });
		const ipKey = `register:ip:${clientIp(getClientAddress)}`;
		const wait = Math.max(blockedFor(ipKey), blockedFor('register:all'));
		if (wait) return fail(429, { mode: 'register', username: '', error: waitMessage(wait) });
		const f = await request.formData();
		const username = String(f.get('username') ?? '').trim();
		const password = String(f.get('password') ?? '');
		const name = String(f.get('name') ?? '').trim() || username;
		if (!/^[\p{L}\p{N}_.-]{3,30}$/u.test(username)) return fail(400, { mode: 'register', username, error: 'Nom d’utilisateur : 3 à 30 lettres ou chiffres.' });
		if (password.length < 8) return fail(400, { mode: 'register', username, error: 'Mot de passe : au moins 8 caractères.' });
		if (password.length > 200) return fail(400, { mode: 'register', username, error: 'Mot de passe : 200 caractères maximum.' });
		if (RESERVED_USERNAMES.includes(username.toLowerCase()) || db.prepare('SELECT 1 FROM users WHERE username = ?').get(username)) return fail(400, { mode: 'register', username, error: 'Ce nom d’utilisateur est déjà pris.' });
		const r = db.prepare('INSERT INTO users (username, pass_hash, display_name, tz, theme) VALUES (?, ?, ?, ?, ?)')
			.run(username, hashPassword(password), name.slice(0, 40), validTz(String(f.get('tz') ?? '')), DEFAULT_THEME);
		hit(ipKey, RULES.registerIp);
		hit('register:all', RULES.registerAll);
		createSession(Number(r.lastInsertRowid), cookies, url.protocol === 'https:');
		redirect(303, '/codes?nouveau');
	},
	logout: ({ cookies }) => {
		destroySession(cookies);
		redirect(303, '/connexion');
	}
};
