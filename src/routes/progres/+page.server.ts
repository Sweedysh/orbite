import { archiveHabit, progress } from '#lib/server/player.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => ({ habits: progress(locals.user!.id, locals.user!.tz) });

export const actions: Actions = {
	archive: async ({ request, locals }) => {
		archiveHabit(locals.user!.id, Number((await request.formData()).get('id')));
	}
};
