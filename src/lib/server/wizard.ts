import { GOALS, type NewHabit } from '#lib/goals.js';

/** Transforme les réponses de l'assistant en habitudes, en ignorant tout ce qui n'est pas prévu. */
export function habitsFromPayload(raw: unknown): NewHabit[] {
	let p: { goals?: unknown; answers?: unknown };
	try {
		p = JSON.parse(String(raw ?? '{}'));
	} catch {
		return [];
	}
	const ids = Array.isArray(p.goals) ? p.goals.filter((g): g is string => typeof g === 'string').slice(0, 3) : [];
	const answers = (p.answers && typeof p.answers === 'object' ? p.answers : {}) as Record<string, Record<string, unknown>>;
	return ids.flatMap((id) => {
		const goal = GOALS.find((g) => g.id === id);
		if (!goal) return [];
		const a: Record<string, string[]> = {};
		for (const q of goal.questions) {
			const allowed = new Set(q.options.map((o) => o.value));
			const given = answers[id]?.[q.id];
			a[q.id] = Array.isArray(given) ? given.filter((v): v is string => typeof v === 'string' && allowed.has(v)) : [];
		}
		return goal.build(a);
	});
}
