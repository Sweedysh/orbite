import { json } from '@sveltejs/kit';
import { exportData } from '#lib/server/player.js';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = ({ locals }) =>
	json(exportData(locals.user!.id), {
		headers: { 'content-disposition': `attachment; filename="orbite-${locals.user!.username}.json"` }
	});
