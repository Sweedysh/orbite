import { describe, expect, it } from 'vitest';

process.env.DB_PATH = ':memory:';
const { db } = await import('./db.js');
const { codesLeft, generateCodes, useCode } = await import('./recovery.js');

describe('codes de récupération', () => {
	const id = Number(db.prepare(`INSERT INTO users (username, pass_hash, display_name) VALUES ('t', 'x', 't')`).run().lastInsertRowid);

	it('8 codes lisibles et différents', () => {
		const c = generateCodes(id);
		expect(c).toHaveLength(8);
		expect(new Set(c).size).toBe(8);
		for (const x of c) expect(x).toMatch(/^[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/);
		expect(codesLeft(id)).toBe(8);
	});

	it('un code ne sert qu’une fois, peu importe la casse et les tirets', () => {
		const [c] = generateCodes(id);
		expect(useCode(id, c.toLowerCase().replace('-', ' '))).toBe(true);
		expect(useCode(id, c)).toBe(false);
		expect(codesLeft(id)).toBe(7);
		expect(useCode(id, 'AAAA-AAAA')).toBe(false);
	});

	it('régénérer invalide les anciens codes', () => {
		const old = generateCodes(id);
		generateCodes(id);
		expect(useCode(id, old[0])).toBe(false);
	});
});
