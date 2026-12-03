import { fail, redirect } from '@sveltejs/kit';
import { addTask, attack, check, claimBoss, completeTask, deleteTask, dashboard, devGrantXp, devResetAchievements, devResetAll, devResetDay, devStreak, devToolsEnabled, devWinWeek, openCapsule, relapse } from '#lib/server/player.js';
import { codesLeft } from '#lib/server/recovery.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => ({
	avatar: locals.appearance.avatar,
	codesLeft: codesLeft(locals.user!.id),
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
	devStreak: ({ locals }) => {
		if (!devToolsEnabled(locals.user!)) return fail(403);
		devStreak(locals.user!.id, locals.user!.tz);
		return { kind: 'dev' as const, message: 'Série de 6 jours ajoutée 🔥 Coche une habitude pour le palier!' };
	},
	devWinWeek: ({ locals }) => {
		if (!devToolsEnabled(locals.user!)) return fail(403);
		devWinWeek(locals.user!.id, locals.user!.tz);
		return { kind: 'dev' as const, message: 'Semaine remplie 🐲 Coche aujourd’hui pour finir le boss!' };
	},
	devXp: ({ locals }) => {
		if (!devToolsEnabled(locals.user!)) return fail(403);
		return { kind: 'check' as const, reward: devGrantXp(locals.user!.id, 100) };
	},
	attack: ({ locals }) => {
		const r = attack(locals.user!.id);
		return r ? { kind: 'attack' as const, attack: r } : fail(400);
	},
	bossClaim: ({ locals }) => {
		const r = claimBoss(locals.user!.id, locals.user!.tz);
		return r ? { kind: 'boss' as const, boss: r } : fail(400);
	},
	taskAdd: async ({ request, locals }) => {
		const err = addTask(locals.user!.id, String((await request.formData()).get('title') ?? ''));
		return err ? fail(400, { kind: 'taskError' as const, error: err }) : { kind: 'none' as const };
	},
	taskDone: async ({ request, locals }) => {
		const r = completeTask(locals.user!.id, locals.user!.tz, await habitId(request));
		return r ? { kind: 'check' as const, reward: r } : fail(404);
	},
	taskDelete: async ({ request, locals }) => {
		deleteTask(locals.user!.id, await habitId(request));
		return { kind: 'none' as const };
	},
	capsule: async ({ locals }) => {
		const r = openCapsule(locals.user!.id, locals.user!.tz);
		return r ? { kind: 'capsule' as const, capsule: r } : fail(400);
	}
};
