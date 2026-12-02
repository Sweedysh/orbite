import { fail, redirect } from '@sveltejs/kit';
import { ICONS } from '#lib/goals.js';
import { createHabits, todayIn } from '#lib/server/player.js';
import { habitsFromPayload } from '#lib/server/wizard.js';
import type { Actions } from './$types';

export const actions: Actions = {
	goal: async ({ request, locals }) => {
		const habits = habitsFromPayload((await request.formData()).get('payload'));
		if (!habits.length) return fail(400, { error: 'Choisis au moins un objectif.' });
		createHabits(locals.user!.id, habits, todayIn(locals.user!.tz));
		redirect(303, '/');
	},
	custom: async ({ request, locals }) => {
		const f = await request.formData();
		const name = String(f.get('name') ?? '').trim();
		if (!name) return fail(400, { error: 'Donne un nom à ton habitude.' });
		const icon = String(f.get('icon'));
		const kind = f.get('kind') === 'quit' ? 'quit' : 'build';
		createHabits(locals.user!.id, [{
			name, kind,
			icon: ICONS.includes(icon) ? icon : '✨',
			days: String(f.get('days') ?? ''),
			target: Number(f.get('target')) || 1,
			costPerDay: Number(f.get('cost')) || 0
		}], todayIn(locals.user!.tz));
		redirect(303, '/');
	}
};
