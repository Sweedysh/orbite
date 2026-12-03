import { codesLeft, generateCodes } from '#lib/server/recovery.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, url }) => {
	const user = locals.user!;
	// Nouveau compte (ou aucun code) : on génère tout de suite. Les codes ne sont montrés qu'une fois.
	const fresh = codesLeft(user.id) === 0 ? generateCodes(user.id) : null;
	return { codes: fresh, left: codesLeft(user.id), isNew: url.searchParams.has('nouveau'), onboarded: user.onboarded };
};

export const actions: Actions = {
	regenerate: ({ locals }) => ({ codes: generateCodes(locals.user!.id) })
};
