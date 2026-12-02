import { describe, expect, it } from 'vitest';
import { CATEGORIES, GOALS } from './goals.js';

describe('objectifs', () => {
	it('ont des identifiants uniques et une catégorie connue', () => {
		const ids = GOALS.map((g) => g.id);
		expect(new Set(ids).size).toBe(ids.length);
		for (const g of GOALS) expect(CATEGORIES.map((c) => c.id)).toContain(g.category);
	});

	it('chaque catégorie a des objectifs', () => {
		for (const c of CATEGORIES) expect(GOALS.some((g) => g.category === c.id)).toBe(true);
	});

	it('créent des habitudes valides, avec ou sans réponses', () => {
		for (const g of GOALS) {
			const empty = g.build({});
			const first = g.build(Object.fromEntries(g.questions.map((q) => [q.id, [q.options[0].value]])));
			const last = g.build(Object.fromEntries(g.questions.map((q) => [q.id, [q.options.at(-1)!.value]])));
			for (const h of [...empty, ...first, ...last]) {
				expect(h.name.length, g.id).toBeGreaterThan(0);
				expect(['build', 'quit']).toContain(h.kind);
				expect(Number.isFinite(h.costPerDay ?? 0), g.id).toBe(true);
				if (h.days) expect(h.days).toMatch(/^[01]{7}$/);
			}
			expect(first.length, g.id).toBeGreaterThan(0);
		}
	});
});
