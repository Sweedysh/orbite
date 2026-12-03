import { redirect } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit/hooks';
import { themeColor } from '#lib/themes.js';
import { AVATAR_COOKIE, THEME_COOKIE, validAvatar, validTheme } from '#lib/appearance.js';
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
	event.locals.appearance = {
		theme: validTheme(event.cookies.get(THEME_COOKIE)),
		avatar: validAvatar(event.cookies.get(AVATAR_COOKIE))
	};
	const path = event.url.pathname;
	const isPublic = PUBLIC.some((p) => path.startsWith(p));
	if (!event.locals.user && !isPublic) redirect(303, '/connexion');
	if (event.locals.user && !event.locals.user.onboarded && !path.startsWith('/bienvenue') && !path.startsWith('/codes') && !isPublic) redirect(303, '/bienvenue');
	const res = await resolve(event, {
		transformPageChunk: ({ html }) => html.replace('%theme%', event.locals.appearance.theme).replace('%theme-color%', themeColor(event.locals.appearance.theme))
	});
	// En-têtes de sécurité : pas d'intégration dans un autre site, pas de devinette de type, etc.
	res.headers.set('X-Frame-Options', 'DENY');
	res.headers.set('X-Content-Type-Options', 'nosniff');
	res.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
	res.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
	if (event.url.protocol === 'https:') res.headers.set('Strict-Transport-Security', 'max-age=31536000');
	return res;
};
