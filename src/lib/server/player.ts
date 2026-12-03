import { db, tx } from './db';
import * as G from '#lib/game.js';
import type { NewHabit } from '#lib/goals.js';

export const ACHIEVEMENTS: Record<string, { icon: string; label: string; hint: string }> = {
	first_check: { icon: '🌱', label: 'Premier pas', hint: 'Compléter une habitude' },
	perfect_day: { icon: '💯', label: 'Journée parfaite', hint: 'Tout compléter en une journée' },
	streak_7: { icon: '🔥', label: 'Série de 7', hint: '7 jours d’affilée' },
	streak_30: { icon: '🏔️', label: 'Série de 30', hint: '30 jours d’affilée' },
	streak_100: { icon: '💎', label: 'Série de 100', hint: '100 jours d’affilée' },
	level_5: { icon: '⭐', label: 'Niveau 5', hint: 'Atteindre le niveau 5' },
	level_10: { icon: '🌟', label: 'Niveau 10', hint: 'Atteindre le niveau 10' },
	boss_1: { icon: '🪐', label: 'Première planète', hint: 'Vaincre un gardien' },
	sector_50: { icon: '🌌', label: 'Secteur 50', hint: 'Atteindre le secteur 50' },
	legendary: { icon: '👑', label: 'Légendaire', hint: 'Trouver un objet légendaire' },
	quit_7: { icon: '🛡️', label: '7 jours sans', hint: '7 journées sans une mauvaise habitude' },
	saved_50: { icon: '💰', label: '50 $ économisés', hint: 'Économiser 50 $' },
	capsules_10: { icon: '🎁', label: 'Collectionneur', hint: 'Ouvrir 10 capsules' }
};

/** Date du jour (AAAA-MM-JJ) dans le fuseau de l'utilisateur. */
export const todayIn = (tz: string) => new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(new Date());

type HabitRow = {
	id: number; name: string; icon: string; kind: 'build' | 'quit'; target: number; unit: string | null;
	days: string; cost_per_day: number; reasons: string; quit_since: string | null; created_day: string;
};
type UserRow = { id: number; xp: number; stardust: number; sector: number; sector_dmg: number; tz: string };
type ItemRow = { id: number; slot: G.Slot; name: string; rarity: G.Rarity; power: number; level: number; equipped: number };

const getUser = (id: number) => db.prepare('SELECT id, xp, stardust, sector, sector_dmg, tz FROM users WHERE id = ?').get(id) as UserRow;
const activeHabits = (userId: number) =>
	db.prepare('SELECT * FROM habits WHERE user_id = ? AND archived = 0 ORDER BY kind DESC, id').all(userId) as HabitRow[];
const doneDays = (habitId: number, target: number) =>
	new Set(
		(db.prepare('SELECT day FROM checks WHERE habit_id = ? AND count >= ?').all(habitId, target) as { day: string }[]).map((r) => r.day)
	);
const equippedItems = (userId: number) =>
	db.prepare('SELECT * FROM items WHERE user_id = ? AND equipped = 1').all(userId) as ItemRow[];

export function createHabits(userId: number, habits: NewHabit[], day: string) {
	const ins = db.prepare(
		`INSERT INTO habits (user_id, name, icon, kind, target, unit, days, cost_per_day, reasons, quit_since, created_day)
		 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
	);
	for (const h of habits) {
		ins.run(
			userId, h.name.slice(0, 60), h.icon, h.kind, Math.max(1, Math.min(50, h.target ?? 1)), h.unit ?? null,
			/^[01]{7}$/.test(h.days ?? '') && h.days !== '0000000' ? h.days! : '1111111',
			Math.max(0, h.costPerDay ?? 0), JSON.stringify(h.reasons ?? []),
			h.kind === 'quit' ? new Date().toISOString() : null, day
		);
	}
}

/** Équipement de départ : un objet commun par emplacement. */
export function giveStarterGear(userId: number) {
	const ins = db.prepare('INSERT INTO items (user_id, slot, name, rarity, power, equipped) VALUES (?, ?, ?, ?, ?, 1)');
	for (const slot of G.SLOTS) ins.run(userId, slot, `${G.SLOT_INFO[slot].names[0]} de base`, 'commune', 2);
}

function habitStatus(h: HabitRow, today: string) {
	const done = doneDays(h.id, h.target);
	const todayCount = (db.prepare('SELECT count FROM checks WHERE habit_id = ? AND day = ?').get(h.id, today) as { count: number } | undefined)?.count ?? 0;
	return {
		done,
		todayCount,
		scheduled: G.isScheduled(h.days, today),
		streak: G.computeStreak(done, h.days, today, h.created_day)
	};
}

function dayCompletion(userId: number, day: string) {
	const habits = activeHabits(userId).filter((h) => G.isScheduled(h.days, day) && h.created_day <= day);
	let doneCount = 0;
	for (const h of habits) {
		const c = db.prepare('SELECT count FROM checks WHERE habit_id = ? AND day = ?').get(h.id, day) as { count: number } | undefined;
		if ((c?.count ?? 0) >= h.target) doneCount++;
	}
	return { done: doneCount, total: habits.length };
}

function capsuleState(userId: number, today: string) {
	const claimed = (day: string) => !!db.prepare('SELECT 1 FROM capsules WHERE user_id = ? AND day = ?').get(userId, day);
	const t = dayCompletion(userId, today);
	const todayTier = G.tierFor(t.done, t.total);
	const yesterday = G.addDays(today, -1);
	const y = dayCompletion(userId, yesterday);
	const yTier = G.tierFor(y.done, y.total);
	// Capsule ouvrable : celle d'hier (journée terminée) ou celle d'aujourd'hui si elle est déjà en or.
	let claimable: { day: string; tier: G.Tier } | null = null;
	if (yTier && !claimed(yesterday)) claimable = { day: yesterday, tier: yTier };
	else if (todayTier === 'or' && !claimed(today)) claimable = { day: today, tier: 'or' };
	return { claimable, today: { tier: todayTier, ...t, claimed: claimed(today) } };
}

export function dashboard(userId: number, tz: string) {
	const today = todayIn(tz);
	const u = getUser(userId);
	const lvl = G.levelFromXp(u.xp);
	const equipped = equippedItems(userId);
	const power = G.heroPower(lvl.level, equipped);
	const habits = activeHabits(userId).map((h) => {
		const s = habitStatus(h, today);
		const cleanDays = h.kind === 'quit' ? s.done.size : 0;
		return {
			id: h.id, name: h.name, icon: h.icon, kind: h.kind, target: h.target, unit: h.unit,
			reasons: JSON.parse(h.reasons) as string[], quitSince: h.quit_since,
			saved: Math.round(cleanDays * h.cost_per_day), cleanDays,
			todayCount: s.todayCount, scheduled: s.scheduled, streak: s.streak,
			doneToday: s.todayCount >= h.target, xpNext: G.xpForCheck(s.streak)
		};
	});
	const alien = G.alienFor(u.sector);
	return {
		today,
		level: lvl.level, title: G.titleFor(lvl.level), xpInto: lvl.into, xpNeed: lvl.need,
		stardust: u.stardust, power,
		expedition: { sector: u.sector, damage: u.sector_dmg, hp: G.alienHp(u.sector), boss: G.isBoss(u.sector), ...alien },
		capsule: capsuleState(userId, today),
		habits
	};
}

function unlock(userId: number, codes: string[]) {
	const ins = db.prepare('INSERT OR IGNORE INTO achievements (user_id, code) VALUES (?, ?)');
	return codes.filter((c) => Number(ins.run(userId, c).changes) > 0).map((c) => ({ code: c, ...ACHIEVEMENTS[c] }));
}

/** Ajoute (ou retire, delta = -1) une coche pour aujourd'hui. Récompense une seule fois par jour et par habitude. */
export function check(userId: number, tz: string, habitId: number, delta: 1 | -1) {
	return tx(() => {
		const today = todayIn(tz);
		const h = db.prepare('SELECT * FROM habits WHERE id = ? AND user_id = ? AND archived = 0').get(habitId, userId) as HabitRow | undefined;
		if (!h) return null;
		const row = db.prepare('SELECT count, rewarded, xp FROM checks WHERE habit_id = ? AND day = ?').get(h.id, today) as
			| { count: number; rewarded: number; xp: number } | undefined;
		const before = row?.count ?? 0;
		const count = Math.max(0, Math.min(h.target, before + delta));
		if (count === before) return { reward: null };
		db.prepare(
			`INSERT INTO checks (habit_id, day, count) VALUES (?, ?, ?)
			 ON CONFLICT (habit_id, day) DO UPDATE SET count = excluded.count`
		).run(h.id, today, count);

		const u = getUser(userId);
		// Retrait le jour même : on reprend l'XP (pas les dégâts déjà faits, pour rester simple).
		if (delta < 0 && before >= h.target && row?.xp) {
			db.prepare('UPDATE users SET xp = MAX(0, xp - ?) WHERE id = ?').run(row.xp, userId);
			db.prepare('UPDATE checks SET xp = 0 WHERE habit_id = ? AND day = ?').run(h.id, today);
			return { reward: null };
		}
		if (count < h.target) return { reward: null };

		const streak = G.computeStreak(doneDays(h.id, h.target), h.days, today, h.created_day);
		const xp = G.xpForCheck(streak - 1);
		const levelBefore = G.levelFromXp(u.xp).level;
		const levelAfter = G.levelFromXp(u.xp + xp).level;
		db.prepare('UPDATE checks SET xp = ? WHERE habit_id = ? AND day = ?').run(xp, h.id, today);

		// La mission (dégâts sur l'alien) n'est donnée qu'une fois par habitude et par jour.
		let mission: ReturnType<typeof G.runMission> | null = null;
		if (!row?.rewarded) {
			const power = G.heroPower(levelAfter, equippedItems(userId));
			mission = G.runMission(u.sector, u.sector_dmg, power);
			db.prepare('UPDATE users SET sector = ?, sector_dmg = ?, stardust = stardust + ? WHERE id = ?')
				.run(mission.sector, mission.damage, mission.stardust, userId);
			db.prepare('UPDATE checks SET rewarded = 1 WHERE habit_id = ? AND day = ?').run(h.id, today);
		}
		db.prepare('UPDATE users SET xp = xp + ? WHERE id = ?').run(xp, userId);

		const codes = ['first_check'];
		if (streak >= 7) codes.push('streak_7');
		if (streak >= 30) codes.push('streak_30');
		if (streak >= 100) codes.push('streak_100');
		if (levelAfter >= 5) codes.push('level_5');
		if (levelAfter >= 10) codes.push('level_10');
		if (mission?.cleared.some(G.isBoss)) codes.push('boss_1');
		if ((mission?.sector ?? 0) >= 50) codes.push('sector_50');
		const day = dayCompletion(userId, today);
		if (day.total > 0 && day.done === day.total) codes.push('perfect_day');
		if (h.kind === 'quit') {
			const clean = doneDays(h.id, 1).size;
			if (streak >= 7) codes.push('quit_7');
			if (clean * h.cost_per_day >= 50) codes.push('saved_50');
		}

		return {
			reward: {
				xp, streak, mission,
				levelUp: levelAfter > levelBefore ? { level: levelAfter, title: G.titleFor(levelAfter) } : null,
				perfect: day.total > 0 && day.done === day.total,
				achievements: unlock(userId, codes)
			}
		};
	});
}

export function relapse(userId: number, habitId: number) {
	db.prepare(`UPDATE habits SET quit_since = ? WHERE id = ? AND user_id = ? AND kind = 'quit'`).run(new Date().toISOString(), habitId, userId);
	db.prepare('INSERT INTO relapses (habit_id) SELECT id FROM habits WHERE id = ? AND user_id = ?').run(habitId, userId);
}

export function openCapsule(userId: number, tz: string) {
	return tx(() => {
		const today = todayIn(tz);
		const { claimable } = capsuleState(userId, today);
		if (!claimable) return null;
		const lvl = G.levelFromXp(getUser(userId).xp).level;
		const roll = G.rollItem(claimable.tier, lvl);
		const current = db.prepare('SELECT * FROM items WHERE user_id = ? AND slot = ? AND equipped = 1').get(userId, roll.slot) as ItemRow | undefined;
		// On équipe automatiquement si c'est mieux : moins de temps passé à gérer l'inventaire.
		const better = !current || roll.power > G.itemPower(current);
		if (better && current) db.prepare('UPDATE items SET equipped = 0 WHERE id = ?').run(current.id);
		const r = db.prepare('INSERT INTO items (user_id, slot, name, rarity, power, equipped) VALUES (?, ?, ?, ?, ?, ?)')
			.run(userId, roll.slot, roll.name, roll.rarity, roll.power, better ? 1 : 0);
		const dust = G.TIER_INFO[claimable.tier].stardust;
		db.prepare('UPDATE users SET stardust = stardust + ? WHERE id = ?').run(dust, userId);
		db.prepare('INSERT INTO capsules (user_id, day, tier, item_id) VALUES (?, ?, ?, ?)').run(userId, claimable.day, claimable.tier, Number(r.lastInsertRowid));
		const codes: string[] = [];
		if (roll.rarity === 'legendaire') codes.push('legendary');
		const { n } = db.prepare('SELECT COUNT(*) n FROM capsules WHERE user_id = ?').get(userId) as { n: number };
		if (n >= 10) codes.push('capsules_10');
		return { tier: claimable.tier, item: { ...roll, equipped: better }, replaced: better ? current?.name ?? null : null, stardust: dust, achievements: unlock(userId, codes) };
	});
}

export function hangar(userId: number) {
	const u = getUser(userId);
	const avatar = (db.prepare('SELECT avatar FROM users WHERE id = ?').get(userId) as { avatar: string }).avatar;
	const lvl = G.levelFromXp(u.xp).level;
	const items = db.prepare('SELECT * FROM items WHERE user_id = ? ORDER BY equipped DESC, power DESC').all(userId) as ItemRow[];
	const equipped = items.filter((i) => i.equipped);
	const got = new Map(
		(db.prepare('SELECT code, at FROM achievements WHERE user_id = ?').all(userId) as { code: string; at: string }[]).map((a) => [a.code, a.at])
	);
	return {
		avatar, level: lvl, title: G.titleFor(lvl), stardust: u.stardust, power: G.heroPower(lvl, equipped), sector: u.sector,
		slots: G.SLOTS.map((s) => {
			const i = equipped.find((e) => e.slot === s);
			return { slot: s, ...G.SLOT_INFO[s], item: i ? { ...i, total: G.itemPower(i), cost: G.upgradeCost(i.level) } : null };
		}),
		spare: items.filter((i) => !i.equipped).map((i) => ({ ...i, total: G.itemPower(i), value: G.recycleValue(i.rarity) })),
		achievements: Object.entries(ACHIEVEMENTS).map(([code, a]) => ({ code, ...a, at: got.get(code) ?? null }))
	};
}

export function upgrade(userId: number, itemId: number) {
	return tx(() => {
		const i = db.prepare('SELECT * FROM items WHERE id = ? AND user_id = ? AND equipped = 1').get(itemId, userId) as ItemRow | undefined;
		if (!i) return false;
		const cost = G.upgradeCost(i.level);
		const r = db.prepare('UPDATE users SET stardust = stardust - ? WHERE id = ? AND stardust >= ?').run(cost, userId, cost);
		if (!r.changes) return false;
		db.prepare('UPDATE items SET level = level + 1 WHERE id = ?').run(i.id);
		return true;
	});
}

export function equip(userId: number, itemId: number) {
	tx(() => {
		const i = db.prepare('SELECT * FROM items WHERE id = ? AND user_id = ?').get(itemId, userId) as ItemRow | undefined;
		if (!i) return;
		db.prepare('UPDATE items SET equipped = 0 WHERE user_id = ? AND slot = ?').run(userId, i.slot);
		db.prepare('UPDATE items SET equipped = 1 WHERE id = ?').run(i.id);
	});
}

/** Recycle tous les objets non équipés en poussière d'étoile. */
export function recycleAll(userId: number) {
	return tx(() => {
		const spare = db.prepare('SELECT rarity FROM items WHERE user_id = ? AND equipped = 0').all(userId) as { rarity: G.Rarity }[];
		const dust = spare.reduce((s, i) => s + G.recycleValue(i.rarity), 0);
		db.prepare('DELETE FROM items WHERE user_id = ? AND equipped = 0').run(userId);
		db.prepare('UPDATE users SET stardust = stardust + ? WHERE id = ?').run(dust, userId);
		return dust;
	});
}

export function progress(userId: number, tz: string) {
	const today = todayIn(tz);
	const from = G.addDays(today, -34);
	return activeHabits(userId).map((h) => {
		const s = habitStatus(h, today);
		const start = h.created_day > from ? h.created_day : from;
		const cells: { day: string; state: 'done' | 'miss' | 'off' | 'future' | 'before' }[] = [];
		// Grille de 5 semaines, alignée sur le lundi.
		const monday = G.addDays(from, -((new Date(from + 'T12:00:00Z').getUTCDay() + 6) % 7));
		for (let d = monday; cells.length < 42; d = G.addDays(d, 1)) {
			const state = d > today ? 'future' : d < h.created_day ? 'before' : s.done.has(d) ? 'done' : !G.isScheduled(h.days, d) ? 'off' : 'miss';
			cells.push({ day: d, state });
		}
		let scheduled = 0, hit = 0;
		for (let d = start; d <= today; d = G.addDays(d, 1)) {
			if (!G.isScheduled(h.days, d)) continue;
			scheduled++;
			if (s.done.has(d)) hit++;
		}
		return {
			id: h.id, name: h.name, icon: h.icon, kind: h.kind, days: h.days, streak: s.streak,
			best: G.bestStreak(s.done, h.days, h.created_day, today),
			rate: scheduled ? Math.round((100 * hit) / scheduled) : 0, total: s.done.size, cells
		};
	});
}

export function archiveHabit(userId: number, habitId: number) {
	db.prepare('UPDATE habits SET archived = 1 WHERE id = ? AND user_id = ?').run(habitId, userId);
}

export function exportData(userId: number) {
	const q = (sql: string) => db.prepare(sql).all(userId);
	return {
		exportedAt: new Date().toISOString(),
		user: db.prepare('SELECT username, display_name, tz, xp, stardust, sector, created_at FROM users WHERE id = ?').get(userId),
		habits: q('SELECT * FROM habits WHERE user_id = ?'),
		checks: q('SELECT c.* FROM checks c JOIN habits h ON h.id = c.habit_id WHERE h.user_id = ?'),
		relapses: q('SELECT r.* FROM relapses r JOIN habits h ON h.id = r.habit_id WHERE h.user_id = ?'),
		items: q('SELECT * FROM items WHERE user_id = ?'),
		capsules: q('SELECT * FROM capsules WHERE user_id = ?'),
		achievements: q('SELECT * FROM achievements WHERE user_id = ?')
	};
}

// ---------- Outils de test (actifs seulement si DEV_TOOLS=true) ----------

/** Outils de test : sur le serveur de test (DEV_TOOLS=true) ou pour le compte « debug » (n'agissent que sur ce compte). */
export const devToolsEnabled = (user: { role: string }) => process.env.DEV_TOOLS === 'true' || user.role === 'debug';

/** Efface les coches et la capsule du jour (l'XP et l'équipement gagnés restent). */
export function devResetDay(userId: number, tz: string) {
	const today = todayIn(tz);
	tx(() => {
		db.prepare('DELETE FROM checks WHERE day = ? AND habit_id IN (SELECT id FROM habits WHERE user_id = ?)').run(today, userId);
		db.prepare('DELETE FROM capsules WHERE user_id = ? AND day IN (?, ?)').run(userId, today, G.addDays(today, -1));
	});
}

/** Efface les succès pour pouvoir les débloquer à nouveau. */
export function devResetAchievements(userId: number) {
	db.prepare('DELETE FROM achievements WHERE user_id = ?').run(userId);
}

/** Donne de l'XP d'un coup (pour voir la montée de niveau). */
export function devGrantXp(userId: number, amount: number) {
	return tx(() => {
		const before = G.levelFromXp(getUser(userId).xp).level;
		db.prepare('UPDATE users SET xp = xp + ? WHERE id = ?').run(amount, userId);
		const after = G.levelFromXp(getUser(userId).xp).level;
		const codes = [...(after >= 5 ? ['level_5'] : []), ...(after >= 10 ? ['level_10'] : [])];
		return {
			xp: amount, streak: 0, mission: null, perfect: false,
			levelUp: after > before ? { level: after, title: G.titleFor(after) } : null,
			achievements: unlock(userId, codes)
		};
	});
}

/**
 * Efface toute la progression du joueur : XP, niveau, secteur, poussière, équipement,
 * capsules, succès, coches et rechutes. Avec `habits`, efface aussi les habitudes
 * et renvoie à l'accueil (comme un nouveau compte).
 */
export function devResetAll(userId: number, habits: boolean) {
	tx(() => {
		const mine = 'SELECT id FROM habits WHERE user_id = ?';
		db.prepare(`DELETE FROM checks WHERE habit_id IN (${mine})`).run(userId);
		db.prepare(`DELETE FROM relapses WHERE habit_id IN (${mine})`).run(userId);
		for (const t of ['capsules', 'achievements', 'items']) db.prepare(`DELETE FROM ${t} WHERE user_id = ?`).run(userId);
		db.prepare('UPDATE users SET xp = 0, stardust = 0, sector = 1, sector_dmg = 0 WHERE id = ?').run(userId);
		if (habits) {
			db.prepare('DELETE FROM habits WHERE user_id = ?').run(userId);
			db.prepare('UPDATE users SET onboarded = 0 WHERE id = ?').run(userId);
		} else {
			db.prepare(`UPDATE habits SET quit_since = ? WHERE user_id = ? AND kind = 'quit'`).run(new Date().toISOString(), userId);
			db.prepare('UPDATE habits SET created_day = ? WHERE user_id = ?').run(todayIn(getTz(userId)), userId);
			giveStarterGear(userId);
		}
	});
}
const getTz = (userId: number) => (db.prepare('SELECT tz FROM users WHERE id = ?').get(userId) as { tz: string }).tz;
