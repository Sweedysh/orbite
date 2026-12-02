import { redirect } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit/hooks';
import { DEFAULT_THEME, themeColor } from '#lib/themes.js';
import { sessionUser } from '#lib/server/auth.js';

const PUBLIC = ['/connexion'];
const LOG = process.env.LOG_REQUESTS === 'true';

export const handle: Handle = async ({ event, resolve }) => {
	if (!LOG) return app({ event, resolve });
	const t = Date.now();
	let status = 500;
	try {
		const res = await app({ event, resolve });
		status = res.status;
		return res;
	} catch (e) {
		// redirect() lance une exception : on récupère son code pour le journal.
		status = (e as { status?: number })?.status ?? 500;
		throw e;
	} finally {
		console.log(`${new Date().toISOString()} ${event.getClientAddress()} ${event.request.method} ${event.url.pathname}${event.url.search} → ${status} (${Date.now() - t} ms)`);
	}
};

const app: Handle = async ({ event, resolve }) => {
	event.locals.user = sessionUser(event.cookies);
	const path = event.url.pathname;
	const isPublic = PUBLIC.some((p) => path.startsWith(p));
	if (!event.locals.user && !isPublic) redirect(303, '/connexion');
	if (event.locals.user && !event.locals.user.onboarded && !path.startsWith('/bienvenue') && !isPublic) redirect(303, '/bienvenue');
	return resolve(event, {
		transformPageChunk: ({ html }) => html.replace('%theme%', event.locals.user?.theme ?? DEFAULT_THEME).replace('%theme-color%', themeColor(event.locals.user?.theme ?? DEFAULT_THEME))
	});
};
