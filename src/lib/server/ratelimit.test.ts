import { beforeEach, describe, expect, it } from 'vitest';
import { _reset, blockedFor, clear, hit, type Rule } from './ratelimit.js';

const rule: Rule = { max: 3, windowMs: 60_000, lockMs: 120_000 };

describe('limiteur', () => {
	beforeEach(_reset);

	it('bloque après le maximum d’essais, puis se débloque', () => {
		const t = 1_000_000;
		hit('k', rule, t);
		hit('k', rule, t + 1);
		expect(blockedFor('k', t + 2)).toBe(0);
		hit('k', rule, t + 2);
		expect(blockedFor('k', t + 3)).toBe(120);
		expect(blockedFor('k', t + 2 + 120_001)).toBe(0);
	});

	it('oublie les essais trop anciens', () => {
		const t = 2_000_000;
		hit('k', rule, t);
		hit('k', rule, t + 1);
		hit('k', rule, t + 61_000);
		expect(blockedFor('k', t + 61_001)).toBe(0);
	});

	it('une connexion réussie efface le compteur', () => {
		hit('k', rule);
		hit('k', rule);
		clear('k');
		hit('k', rule);
		expect(blockedFor('k')).toBe(0);
	});
});
