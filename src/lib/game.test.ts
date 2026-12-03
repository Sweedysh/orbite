import { describe, expect, it } from 'vitest';
import * as G from './game.js';

describe('niveaux', () => {
	it('monte de niveau avec l’XP', () => {
		expect(G.levelFromXp(0)).toEqual({ level: 1, into: 0, need: 100 });
		expect(G.levelFromXp(100).level).toBe(2);
		expect(G.levelFromXp(299)).toEqual({ level: 2, into: 199, need: 200 });
	});
});

describe('expédition', () => {
	it('chaque mission fait des dégâts, le surplus passe au secteur suivant', () => {
		const r = G.runMission(1, 0, 40);
		expect(r.cleared).toEqual([1]);
		expect(r.sector).toBe(2);
		expect(r.damage).toBe(10);
		expect(r.stardust).toBe(5);
	});
	it('les gardiens (tous les 10 secteurs) sont 3× plus solides', () => {
		expect(G.alienHp(10)).toBeGreaterThan(G.alienHp(11));
	});
});

describe('capsules', () => {
	it('le niveau dépend de la part complétée', () => {
		expect(G.tierFor(0, 4)).toBeNull();
		expect(G.tierFor(1, 4)).toBe('bronze');
		expect(G.tierFor(2, 4)).toBe('argent');
		expect(G.tierFor(4, 4)).toBe('or');
	});
	it('un objet tiré a toujours une puissance positive', () => {
		for (let i = 0; i < 200; i++) expect(G.rollItem('or', 1).power).toBeGreaterThan(0);
	});
});

describe('séries', () => {
	const days = (...d: string[]) => new Set(d);
	it('compte les jours d’affilée, aujourd’hui inclus', () => {
		expect(G.computeStreak(days('2026-12-01', '2026-11-30', '2026-11-29'), '1111111', '2026-12-01', '2026-11-01')).toBe(3);
	});
	it('aujourd’hui pas encore fait ne casse pas la série', () => {
		expect(G.computeStreak(days('2026-11-30', '2026-11-29'), '1111111', '2026-12-01', '2026-11-01')).toBe(2);
	});
	it('un oubli par semaine est pardonné, pas deux', () => {
		// 2026-11-30 = lundi. Oubli le mercredi 25 (semaine du 23) : pardonné.
		const d = days('2026-11-30', '2026-11-29', '2026-11-28', '2026-11-27', '2026-11-26', '2026-11-24', '2026-11-23');
		expect(G.computeStreak(d, '1111111', '2026-12-01', '2026-11-01')).toBe(7);
		d.delete('2026-11-24'); // deuxième oubli la même semaine : la série s'arrête
		expect(G.computeStreak(d, '1111111', '2026-12-01', '2026-11-01')).toBe(5);
	});
	it('les jours non prévus ne comptent pas', () => {
		// lundi-mercredi-vendredi ; 2026-11-27 = vendredi, 25 = mercredi, 23 = lundi
		expect(G.computeStreak(days('2026-11-27', '2026-11-25', '2026-11-23'), '1010100', '2026-11-28', '2026-11-01')).toBe(3);
	});
});

describe('attaque', () => {
	it('une frappe par charge, avec combo et coup final', () => {
		const a = G.planAttack(1, 0, 10, 3);
		expect(a.hits.map((h) => h.damage)).toEqual([10, 11, 18]); // 10, +10 %, puis ×1,2 ×1,5
		expect(a.hits.at(-1)!.final).toBe(true);
	});
	it('les dégâts en trop passent aux secteurs suivants', () => {
		const a = G.planAttack(1, 0, 100, 1);
		expect(a.cleared.length).toBeGreaterThan(1);
		expect(a.sector).toBe(a.hits[0].after.sector);
	});
	it('sans charge, rien ne se passe', () => {
		expect(G.planAttack(5, 3, 50, 0)).toMatchObject({ hits: [], sector: 5, damage: 3, stardust: 0 });
	});
});

describe('paliers et boss', () => {
	it('paliers à 7, 30, 100 et 365 jours', () => {
		expect(G.MILESTONES.map((m) => m.days)).toEqual([7, 30, 100, 365]);
		expect(G.milestoneFor(30)?.rarity).toBe('epique');
		expect(G.milestoneFor(8)).toBeNull();
	});
	it('objet de rareté imposée', () => {
		expect(G.rollItemOf('legendaire', 3).rarity).toBe('legendaire');
	});
	it('boss : lundi de la semaine et objectif de 80 %', () => {
		expect(G.mondayOf('2026-12-03')).toBe('2026-11-30');
		expect(G.bossTarget(10)).toBe(8);
		expect(G.bossTarget(0)).toBe(1);
		expect(G.weeklyBoss('2026-11-30')).toEqual(G.weeklyBoss('2026-11-30'));
	});
});
