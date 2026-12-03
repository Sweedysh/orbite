import { fail, redirect } from '@sveltejs/kit';
import { check, dashboard, devGrantXp, devResetAchievements, devResetAll, devResetDay, devToolsEnabled, openCapsule, relapse } from '#lib/server/player.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => ({
	avatar: locals.user!.avatar,
	devTools: devToolsEnabled(locals.user!),
	...dashboard(locals.user!.id, locals.user!.tz)
});

const habitId = async (request: Request) => Number((await request.formData()).get('id'));

export const actions: Actions = {
	plus: async ({ request, locals }) => {
		const r = check(locals.user!.id, locals.user!.tz, await habitId(request), 1);
		return r ? { kind: 'check' as const, reward: r.reward } : fail(404);
	},
	minus: async ({ request, locals }) => {
		check(locals.user!.id, locals.user!.tz, await habitId(request), -1);
		return { kind: 'none' as const };
	},
	relapse: async ({ request, locals }) => {
		relapse(locals.user!.id, await habitId(request));
		return { kind: 'relapse' as const };
	},
	devResetDay: ({ locals }) => {
		if (!devToolsEnabled(locals.user!)) return fail(403);
		devResetDay(locals.user!.id, locals.user!.tz);
		return { kind: 'dev' as const, message: 'Journée remise à zéro 🔄' };
	},
	devResetAchievements: ({ locals }) => {
		if (!devToolsEnabled(locals.user!)) return fail(403);
		devResetAchievements(locals.user!.id);
		return { kind: 'dev' as const, message: 'Succès remis à zéro 🏆' };
	},
	devResetAll: async ({ request, locals }) => {
		if (!devToolsEnabled(locals.user!)) return fail(403);
		const habits = (await request.formData()).get('habits') === '1';
		devResetAll(locals.user!.id, habits);
		if (habits) redirect(303, '/bienvenue');
		return { kind: 'dev' as const, message: 'Progression remise à zéro 💥' };
	},
	devXp: ({ locals }) => {
		if (!devToolsEnabled(locals.user!)) return fail(403);
		return { kind: 'check' as const, reward: devGrantXp(locals.user!.id, 100) };
	},
	capsule: async ({ locals }) => {
		const r = openCapsule(locals.user!.id, locals.user!.tz);
		return r ? { kind: 'capsule' as const, capsule: r } : fail(400);
	}
};
