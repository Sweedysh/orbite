import { fail, redirect } from '@sveltejs/kit';
import { destroyAllSessions, destroySession, hashPassword, verifyPassword } from '#lib/server/auth.js';
import { RULES, blockedFor, hit, waitMessage } from '#lib/server/ratelimit.js';
import { db } from '#lib/server/db.js';
import { THEMES } from '#lib/themes.js';
import { codesLeft } from '#lib/server/recovery.js';
import { ALL_AVATARS } from '#lib/avatars.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => ({ user: locals.user!, codesLeft: codesLeft(locals.user!.id) });

/** Vérifie le mot de passe actuel (avec limite d'essais). Renvoie un message d'erreur, ou null si c'est bon. */
function checkPassword(userId: number, username: string, pw: string) {
	const key = `login:user:${username.toLowerCase()}`;
	const wait = blockedFor(key);
	if (wait) return waitMessage(wait);
	const row = db.prepare('SELECT pass_hash FROM users WHERE id = ?').get(userId) as { pass_hash: string };
	if (verifyPassword(pw.slice(0, 200), row.pass_hash)) return null;
	hit(key, RULES.loginUser);
	return 'Mot de passe incorrect.';
}

export const actions: Actions = {
	password: async ({ request, locals, cookies }) => {
		const f = await request.formData();
		const u = locals.user!;
		const err = checkPassword(u.id, u.username, String(f.get('current') ?? ''));
		if (err) return fail(400, { section: 'password', error: err });
		const next = String(f.get('next') ?? '');
		if (next.length < 8 || next.length > 200) return fail(400, { section: 'password', error: 'Nouveau mot de passe : 8 à 200 caractères.' });
		db.prepare('UPDATE users SET pass_hash = ? WHERE id = ?').run(hashPassword(next), u.id);
		destroyAllSessions(u.id, cookies); // déconnecte les autres appareils
		return { section: 'password', saved: true };
	},
	disable: async ({ request, locals, cookies }) => {
		const u = locals.user!;
		const err = checkPassword(u.id, u.username, String((await request.formData()).get('current') ?? ''));
		if (err) return fail(400, { section: 'account', error: err });
		db.prepare('UPDATE users SET disabled = 1 WHERE id = ?').run(u.id);
		destroyAllSessions(u.id);
		destroySession(cookies);
		redirect(303, '/connexion?desactive');
	},
	delete: async ({ request, locals, cookies }) => {
		const f = await request.formData();
		const u = locals.user!;
		if (f.get('confirm') !== 'SUPPRIMER') return fail(400, { section: 'account', error: 'Écris SUPPRIMER en majuscules pour confirmer.' });
		const err = checkPassword(u.id, u.username, String(f.get('current') ?? ''));
		if (err) return fail(400, { section: 'account', error: err });
		// Supprime le compte et, en cascade, habitudes, coches, équipement, capsules, succès et sessions.
		db.prepare('DELETE FROM users WHERE id = ?').run(u.id);
		destroySession(cookies);
		redirect(303, '/connexion?supprime');
	},
	avatar: async ({ request, locals }) => {
		const a = String((await request.formData()).get('avatar'));
		if (ALL_AVATARS.includes(a)) {
			db.prepare('UPDATE users SET avatar = ? WHERE id = ?').run(a, locals.user!.id);
			locals.user!.avatar = a;
		}
	},
	theme: async ({ request, locals }) => {
		const id = String((await request.formData()).get('theme'));
		if (THEMES.some((t) => t.id === id)) {
			db.prepare('UPDATE users SET theme = ? WHERE id = ?').run(id, locals.user!.id);
			locals.user!.theme = id; // la page renvoyée s'affiche directement avec le nouveau thème
		}
	},
	save: async ({ request, locals }) => {
		const f = await request.formData();
		const name = String(f.get('name') ?? '').trim().slice(0, 40);
		const tz = String(f.get('tz') ?? '');
		try { new Intl.DateTimeFormat('en', { timeZone: tz }); } catch { return fail(400, { error: 'Fuseau horaire invalide.' }); }
		if (!name) return fail(400, { error: 'Ton prénom ne peut pas être vide.' });
		db.prepare('UPDATE users SET display_name = ?, tz = ? WHERE id = ?').run(name, tz, locals.user!.id);
		return { saved: true };
	}
};
