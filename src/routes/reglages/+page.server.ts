import { fail } from '@sveltejs/kit';
import { db } from '#lib/server/db.js';
import { THEMES } from '#lib/themes.js';
import { ALL_AVATARS } from '#lib/avatars.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => ({ user: locals.user! });

export const actions: Actions = {
	avatar: async ({ request, locals }) => {
		const a = String((await request.formData()).get('avatar'));
		if (ALL_AVATARS.includes(a)) db.prepare('UPDATE users SET avatar = ? WHERE id = ?').run(a, locals.user!.id);
	},
	theme: async ({ request, locals }) => {
		const id = String((await request.formData()).get('theme'));
		if (THEMES.some((t) => t.id === id)) db.prepare('UPDATE users SET theme = ? WHERE id = ?').run(id, locals.user!.id);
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
