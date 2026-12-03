import { equip, hangar, recycleAll, upgrade } from '#lib/server/player.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => ({ ...hangar(locals.user!.id), avatar: locals.appearance.avatar });

const id = async (r: Request) => Number((await r.formData()).get('id'));

export const actions: Actions = {
	upgrade: async ({ request, locals }) => ({ ok: upgrade(locals.user!.id, await id(request)) }),
	equip: async ({ request, locals }) => equip(locals.user!.id, await id(request)),
	recycle: ({ locals }) => ({ dust: recycleAll(locals.user!.id) })
};
