// Règles du jeu, sans accès à la base : faciles à tester et à ajuster.

export const SLOTS = ['casque', 'combinaison', 'propulseur', 'blaster', 'gadget'] as const;
export type Slot = (typeof SLOTS)[number];

export const SLOT_INFO: Record<Slot, { label: string; icon: string; names: string[] }> = {
	casque: { label: 'Casque', icon: '🪖', names: ['Casque', 'Visière', 'Heaume orbital'] },
	combinaison: { label: 'Combinaison', icon: '🥼', names: ['Combinaison', 'Armure', 'Exo-tenue'] },
	propulseur: { label: 'Propulseur', icon: '🚀', names: ['Propulseur', 'Jetpack', 'Réacteur'] },
	blaster: { label: 'Blaster', icon: '🔫', names: ['Blaster', 'Canon ionique', 'Rayon laser'] },
	gadget: { label: 'Gadget', icon: '📡', names: ['Radar', 'Drone', 'Bouclier'] }
};

export const RARITIES = ['commune', 'rare', 'epique', 'legendaire'] as const;
export type Rarity = (typeof RARITIES)[number];

export const RARITY_INFO: Record<Rarity, { label: string; mult: number; adj: string }> = {
	commune: { label: 'Commune', mult: 1, adj: '' },
	rare: { label: 'Rare', mult: 1.5, adj: 'stellaire' },
	epique: { label: 'Épique', mult: 2.2, adj: 'nébuleux' },
	legendaire: { label: 'Légendaire', mult: 3.2, adj: 'des étoiles' }
};

// ---------- Niveaux ----------

/** XP nécessaire pour passer du niveau n au niveau n+1. */
export const xpToNext = (level: number) => 100 * level;

export function levelFromXp(xp: number) {
	let level = 1;
	let rest = xp;
	while (rest >= xpToNext(level)) {
		rest -= xpToNext(level);
		level++;
	}
	return { level, into: rest, need: xpToNext(level) };
}

const TITLES = [
	'Cadet', 'Recrue', 'Pilote', 'Navigateur', 'Explorateur',
	'Commandant', 'Capitaine', 'Amiral', 'Légende stellaire'
];
export const titleFor = (level: number) => TITLES[Math.min(TITLES.length - 1, Math.floor((level - 1) / 3))];

/** XP gagnée pour une habitude complétée, selon la série en cours. */
export const xpForCheck = (streak: number) => 10 + Math.min(streak, 10);

// ---------- Puissance & expédition ----------

export type Item = { slot: Slot; rarity: Rarity; power: number; level: number };

/** Puissance d'un objet avec ses améliorations (+10 % par niveau). */
export const itemPower = (i: Pick<Item, 'power' | 'level'>) => Math.round(i.power * (1 + 0.1 * i.level));

export const heroPower = (level: number, equipped: Pick<Item, 'power' | 'level'>[]) =>
	5 * level + equipped.reduce((s, i) => s + itemPower(i), 0);

export const isBoss = (sector: number) => sector % 10 === 0;

export function alienHp(sector: number) {
	const hp = 30 * Math.pow(1.18, sector - 1);
	return Math.round(isBoss(sector) ? hp * 3 : hp);
}

const ALIENS = ['👾', '👽', '🦠', '🐙', '🛸', '🤖', '🐛', '🦑'];
const BOSSES = ['🪐', '🌑', '☄️', '🌋'];
export function alienFor(sector: number) {
	if (isBoss(sector)) return { icon: BOSSES[(sector / 10 - 1) % BOSSES.length], name: `Gardien de la planète ${sector / 10}` };
	return { icon: ALIENS[(sector * 7) % ALIENS.length], name: `Alien du secteur ${sector}` };
}

/**
 * Une mission = une habitude complétée. Le héros inflige sa puissance à l'alien.
 * Les dégâts en trop passent au secteur suivant. Rien n'avance sans habitude.
 */
export function runMission(sector: number, damageDone: number, power: number) {
	let s = sector;
	let dmg = damageDone + power;
	const cleared: number[] = [];
	while (dmg >= alienHp(s)) {
		dmg -= alienHp(s);
		cleared.push(s);
		s++;
	}
	const stardust = cleared.reduce((sum, c) => sum + (isBoss(c) ? 50 : 5), 0);
	return { sector: s, damage: dmg, cleared, stardust };
}

// ---------- Capsules (coffre du jour) ----------

export type Tier = 'bronze' | 'argent' | 'or';
export const TIER_INFO: Record<Tier, { label: string; icon: string; weights: number[]; stardust: number }> = {
	bronze: { label: 'Capsule bronze', icon: '🥉', weights: [70, 25, 5, 0], stardust: 10 },
	argent: { label: 'Capsule argent', icon: '🥈', weights: [45, 40, 13, 2], stardust: 25 },
	or: { label: 'Capsule or', icon: '🥇', weights: [20, 45, 28, 7], stardust: 60 }
};

/** Niveau de la capsule selon la part des habitudes du jour complétées. */
export function tierFor(done: number, total: number): Tier | null {
	if (done === 0 || total === 0) return null;
	if (done >= total) return 'or';
	if (done / total >= 0.5) return 'argent';
	return 'bronze';
}

export function rollItem(tier: Tier, level: number, rnd: () => number = Math.random) {
	const w = TIER_INFO[tier].weights;
	let r = rnd() * w.reduce((a, b) => a + b, 0);
	let idx = 0;
	while (r >= w[idx]) r -= w[idx++];
	const rarity = RARITIES[idx];
	const slot = SLOTS[Math.floor(rnd() * SLOTS.length)];
	const info = SLOT_INFO[slot];
	const base = info.names[Math.floor(rnd() * info.names.length)];
	const adj = RARITY_INFO[rarity].adj;
	const power = Math.max(1, Math.round((4 + 1.5 * level) * RARITY_INFO[rarity].mult * (0.85 + rnd() * 0.3)));
	return { slot, rarity, power, name: adj ? `${base} ${adj}` : base };
}

/** Coût en poussière d'étoile pour améliorer un objet de son niveau actuel au suivant. */
export const upgradeCost = (level: number) => 20 * (level + 1);
/** Poussière récupérée en recyclant un objet. */
export const recycleValue = (rarity: Rarity) => ({ commune: 5, rare: 15, epique: 40, legendaire: 100 })[rarity];

// ---------- Séries ----------

/** Jours planifiés : chaîne de 7 caractères, lundi → dimanche, '1' = prévu. */
export function isScheduled(days: string, date: string) {
	const dow = (new Date(date + 'T12:00:00Z').getUTCDay() + 6) % 7; // 0 = lundi
	return days[dow] === '1';
}

export function addDays(date: string, n: number) {
	const d = new Date(date + 'T12:00:00Z');
	d.setUTCDate(d.getUTCDate() + n);
	return d.toISOString().slice(0, 10);
}

const weekKey = (date: string) => {
	const d = new Date(date + 'T12:00:00Z');
	const dow = (d.getUTCDay() + 6) % 7;
	return addDays(date, -dow); // lundi de la semaine
};

/**
 * Série en cours : jours planifiés réussis d'affilée. Aujourd'hui compte s'il est fait,
 * sinon on part d'hier. Un oubli par semaine est pardonné (« jour de grâce »).
 */
export function computeStreak(done: Set<string>, days: string, today: string, createdDay: string) {
	let streak = done.has(today) ? 1 : 0;
	const graceUsed = new Set<string>();
	let d = addDays(today, -1);
	for (let i = 0; i < 730 && d >= createdDay; i++, d = addDays(d, -1)) {
		if (!isScheduled(days, d)) continue;
		if (done.has(d)) streak++;
		else if (!graceUsed.has(weekKey(d))) graceUsed.add(weekKey(d));
		else break;
	}
	return streak;
}

export function bestStreak(done: Set<string>, days: string, from: string, to: string) {
	let best = 0, cur = 0;
	for (let d = from; d <= to; d = addDays(d, 1)) {
		if (!isScheduled(days, d)) continue;
		if (done.has(d)) best = Math.max(best, ++cur);
		else if (d !== to) cur = 0;
	}
	return best;
}

// ---------- Attaque déclenchée par le joueur ----------

/** Nombre maximal de charges ⚡ en réserve. */
export const MAX_CHARGES = 30;

/**
 * Prépare une rafale : une frappe par charge. Chaque frappe successive gagne +10 % (combo, max +50 %),
 * et la dernière d'une rafale d'au moins 3 charges est un coup final ×1,5.
 */
export function planAttack(sector: number, damageDone: number, power: number, charges: number) {
	let s = sector;
	let dmg = damageDone;
	let stardust = 0;
	const hits: {
		sector: number; damage: number; combo: number; final: boolean;
		cleared: number[]; after: { sector: number; damage: number; hp: number };
	}[] = [];
	for (let i = 0; i < charges; i++) {
		const final = i === charges - 1 && charges >= 3;
		const d = Math.round(power * (1 + 0.1 * Math.min(i, 5)) * (final ? 1.5 : 1));
		const r = runMission(s, dmg, d);
		hits.push({ sector: s, damage: d, combo: i + 1, final, cleared: r.cleared, after: { sector: r.sector, damage: r.damage, hp: alienHp(r.sector) } });
		s = r.sector;
		dmg = r.damage;
		stardust += r.stardust;
	}
	return { hits, sector: s, damage: dmg, stardust, cleared: hits.flatMap((h) => h.cleared) };
}

// ---------- Paliers de séries ----------

export const MILESTONES = [
	{ days: 7, rarity: 'rare', stardust: 50, label: '1 semaine' },
	{ days: 30, rarity: 'epique', stardust: 150, label: '1 mois' },
	{ days: 100, rarity: 'legendaire', stardust: 300, label: '100 jours' },
	{ days: 365, rarity: 'legendaire', stardust: 1000, label: '1 an' }
] as const satisfies readonly { days: number; rarity: Rarity; stardust: number; label: string }[];

export const milestoneFor = (streak: number) => MILESTONES.find((m) => m.days === streak) ?? null;

/** Objet de rareté imposée (récompenses de paliers et de boss). */
export function rollItemOf(rarity: Rarity, level: number, rnd: () => number = Math.random) {
	const slot = SLOTS[Math.floor(rnd() * SLOTS.length)];
	const info = SLOT_INFO[slot];
	const base = info.names[Math.floor(rnd() * info.names.length)];
	const adj = RARITY_INFO[rarity].adj;
	const power = Math.max(1, Math.round((4 + 1.5 * level) * RARITY_INFO[rarity].mult * (0.85 + rnd() * 0.3)));
	return { slot, rarity, power, name: adj ? `${base} ${adj}` : base };
}

// ---------- Boss de la semaine ----------

const WEEKLY_BOSSES = [
	{ icon: '🐲', name: 'Dragon de Saturne' },
	{ icon: '🦑', name: 'Kraken stellaire' },
	{ icon: '🤖', name: 'Mécha-Titan' },
	{ icon: '👁️', name: 'Œil du Vide' },
	{ icon: '🦂', name: 'Scorpion d’Andromède' },
	{ icon: '🐙', name: 'Pieuvre de la nébuleuse' }
];

/** Lundi de la semaine (AAAA-MM-JJ). */
export const mondayOf = (date: string) => addDays(date, -((new Date(date + 'T12:00:00Z').getUTCDay() + 6) % 7));

export function weeklyBoss(monday: string) {
	const weekNo = Math.floor(new Date(monday + 'T12:00:00Z').getTime() / (7 * 86400000));
	return WEEKLY_BOSSES[((weekNo % WEEKLY_BOSSES.length) + WEEKLY_BOSSES.length) % WEEKLY_BOSSES.length];
}

/** Le boss tombe quand 80 % des habitudes prévues de la semaine sont réussies. */
export const bossTarget = (scheduled: number) => Math.max(1, Math.ceil(scheduled * 0.8));
