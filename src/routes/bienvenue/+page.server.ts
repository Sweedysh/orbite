import { fail, redirect } from '@sveltejs/kit';
import { db, tx } from '#lib/server/db.js';
import { createHabits, giveStarterGear, todayIn } from '#lib/server/player.js';
import { habitsFromPayload } from '#lib/server/wizard.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => {
	if (locals.user?.onboarded) redirect(303, '/');
	return { name: locals.user!.displayName };
};

export const actions: Actions = {
	default: async ({ request, locals }) => {
		const user = locals.user!;
		const habits = habitsFromPayload((await request.formData()).get('payload'));
		if (!habits.length) return fail(400, { error: 'Choisis au moins un objectif.' });
		tx(() => {
			createHabits(user.id, habits, todayIn(user.tz));
			giveStarterGear(user.id);
			db.prepare('UPDATE users SET onboarded = 1 WHERE id = ?').run(user.id);
		});
		redirect(303, '/?bienvenue');
	}
};
