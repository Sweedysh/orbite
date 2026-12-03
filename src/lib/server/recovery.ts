import { createHash, randomInt } from 'node:crypto';
import { db, tx } from './db';

// Codes de récupération : 8 codes à usage unique, du type « K7QM-2XRP ».
// Pas de 0/O ni 1/I/L pour éviter les confusions. Environ 40 bits d'aléatoire par code,
// et les essais sont limités (même limiteur que la connexion).
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const CODE_COUNT = 8;

const normalize = (code: string) => code.toUpperCase().replace(/[^A-Z0-9]/g, '');
const hash = (code: string) => createHash('sha256').update(normalize(code)).digest('hex');

function newCode() {
	let c = '';
	for (let i = 0; i < 8; i++) c += ALPHABET[randomInt(ALPHABET.length)];
	return `${c.slice(0, 4)}-${c.slice(4)}`;
}

/** Remplace tous les codes de l'utilisateur et renvoie les nouveaux (à montrer une seule fois). */
export function generateCodes(userId: number) {
	const codes = Array.from({ length: CODE_COUNT }, newCode);
	tx(() => {
		db.prepare('DELETE FROM recovery_codes WHERE user_id = ?').run(userId);
		const ins = db.prepare('INSERT INTO recovery_codes (user_id, code_hash) VALUES (?, ?)');
		for (const c of codes) ins.run(userId, hash(c));
	});
	return codes;
}

export const codesLeft = (userId: number) =>
	(db.prepare('SELECT COUNT(*) n FROM recovery_codes WHERE user_id = ? AND used_at IS NULL').get(userId) as { n: number }).n;

/** Utilise un code s'il est valide et pas encore utilisé. */
export function useCode(userId: number, code: string) {
	const r = db.prepare(`UPDATE recovery_codes SET used_at = datetime('now') WHERE user_id = ? AND code_hash = ? AND used_at IS NULL`)
		.run(userId, hash(code));
	return Number(r.changes) > 0;
}
