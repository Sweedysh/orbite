import { redirect } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit/hooks';
import { sessionUser } from '#lib/server/auth.js';

const PUBLIC = ['/connexion'];

export const handle: Handle = async ({ event, resolve }) => {
	event.locals.user = sessionUser(event.cookies);
	const path = event.url.pathname;
	const isPublic = PUBLIC.some((p) => path.startsWith(p));
	if (!event.locals.user && !isPublic) redirect(303, '/connexion');
	if (event.locals.user && !event.locals.user.onboarded && !path.startsWith('/bienvenue') && !isPublic) redirect(303, '/bienvenue');
	return resolve(event, {
		transformPageChunk: ({ html }) => html.replace('%theme%', event.locals.user?.theme ?? 'pastel')
	});
};
