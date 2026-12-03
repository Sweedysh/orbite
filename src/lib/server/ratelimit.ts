// Limiteur simple en mémoire (un seul processus Node). Remis à zéro au redémarrage, ce qui est acceptable.

type Bucket = { hits: number[]; lockedUntil: number };
const buckets = new Map<string, Bucket>();

/** Nettoie de temps en temps pour que la mémoire ne grossisse pas. */
let lastSweep = Date.now();
function sweep(now: number) {
	if (now - lastSweep < 10 * 60_000) return;
	lastSweep = now;
	for (const [k, b] of buckets) if (b.lockedUntil < now && b.hits.every((t) => now - t > 3_600_000)) buckets.delete(k);
}

export type Rule = { max: number; windowMs: number; lockMs: number };

export const RULES = {
	/** Mauvais mots de passe pour un même compte. */
	loginUser: { max: 5, windowMs: 15 * 60_000, lockMs: 15 * 60_000 },
	/** Mauvais mots de passe depuis une même adresse IP, tous comptes confondus. */
	loginIp: { max: 20, windowMs: 15 * 60_000, lockMs: 30 * 60_000 },
	/** Créations de compte depuis une même adresse IP. */
	registerIp: { max: 3, windowMs: 60 * 60_000, lockMs: 60 * 60_000 },
	/** Créations de compte au total sur le serveur (protège contre les robots qui changent d'IP). */
	registerAll: { max: 30, windowMs: 60 * 60_000, lockMs: 15 * 60_000 }
} satisfies Record<string, Rule>;

/** RATE_LIMITS=off désactive les limites (serveur de test seulement, pour les tests automatiques). */
const disabled = () => process.env.RATE_LIMITS === 'off';

/** Secondes d'attente restantes si la clé est bloquée, sinon 0. */
export function blockedFor(key: string, now = Date.now()) {
	if (disabled()) return 0;
	const b = buckets.get(key);
	return b && b.lockedUntil > now ? Math.ceil((b.lockedUntil - now) / 1000) : 0;
}

/** Compte un événement (ex. un échec). Bloque la clé si la limite est dépassée. */
export function hit(key: string, rule: Rule, now = Date.now()) {
	sweep(now);
	const b = buckets.get(key) ?? { hits: [], lockedUntil: 0 };
	b.hits = b.hits.filter((t) => now - t < rule.windowMs);
	b.hits.push(now);
	if (b.hits.length >= rule.max) {
		b.lockedUntil = now + rule.lockMs;
		b.hits = [];
	}
	buckets.set(key, b);
}

export function clear(key: string) {
	buckets.delete(key);
}

export const waitMessage = (s: number) =>
	`Trop d’essais. Réessaie dans ${s >= 60 ? `${Math.ceil(s / 60)} minute${s >= 120 ? 's' : ''}` : `${s} secondes`}.`;

/** Réinitialise tout (tests). */
export const _reset = () => buckets.clear();
