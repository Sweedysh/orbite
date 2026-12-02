import { fail } from '@sveltejs/kit';
import { check, dashboard, openCapsule, relapse } from '#lib/server/player.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => ({
	name: locals.user!.displayName,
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
	capsule: async ({ locals }) => {
		const r = openCapsule(locals.user!.id, locals.user!.tz);
		return r ? { kind: 'capsule' as const, capsule: r } : fail(400);
	}
};
