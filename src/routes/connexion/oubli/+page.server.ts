import { fail, redirect } from '@sveltejs/kit';
import { db } from '#lib/server/db.js';
import { createSession, destroyAllSessions, hashPassword } from '#lib/server/auth.js';
import { useCode } from '#lib/server/recovery.js';
import { RULES, blockedFor, hit, waitMessage } from '#lib/server/ratelimit.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => {
	if (locals.user) redirect(303, '/');
};

export const actions: Actions = {
	default: async ({ request, cookies, url, getClientAddress }) => {
		const f = await request.formData();
		const username = String(f.get('username') ?? '').trim().slice(0, 60);
		const code = String(f.get('code') ?? '').slice(0, 40);
		const next = String(f.get('next') ?? '');
		let ip = 'inconnue';
		try { ip = getClientAddress(); } catch { /* pas d'en-tête de proxy */ }
		const userKey = `login:user:${username.toLowerCase()}`;
		const ipKey = `login:ip:${ip}`;
		const wait = Math.max(blockedFor(userKey), blockedFor(ipKey));
		if (wait) return fail(429, { username, error: waitMessage(wait) });
		if (next.length < 8 || next.length > 200) return fail(400, { username, error: 'Nouveau mot de passe : 8 à 200 caractères.' });

		const u = db.prepare('SELECT id FROM users WHERE username = ?').get(username) as { id: number } | undefined;
		if (!u || !useCode(u.id, code)) {
			hit(userKey, RULES.loginUser);
			hit(ipKey, RULES.loginIp);
			return fail(400, { username, error: 'Nom d’utilisateur ou code incorrect (ou code déjà utilisé).' });
		}
		db.prepare('UPDATE users SET pass_hash = ?, disabled = 0 WHERE id = ?').run(hashPassword(next), u.id);
		destroyAllSessions(u.id); // déconnecte tous les appareils
		createSession(u.id, cookies, url.protocol === 'https:');
		redirect(303, '/?recupere');
	}
};
