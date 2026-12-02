// Objectifs proposés à l'accueil. Pour en ajouter un : copie un bloc, change les textes.
// Chaque réponse est un choix cliquable ; `build` transforme les réponses en habitudes.

export type NewHabit = {
	name: string;
	icon: string;
	kind: 'build' | 'quit';
	target?: number; // nombre de fois par jour (ex. 8 verres d'eau)
	unit?: string;
	days?: string; // lundi → dimanche, '1' = prévu
	costPerDay?: number; // habitudes à arrêter : argent économisé par jour
	reasons?: string[];
};

export type Question = {
	id: string;
	label: string;
	hint?: string;
	multi?: boolean;
	options: { label: string; value: string }[];
};

export const CATEGORIES = [
	{ id: 'arreter', label: 'Arrêter', icon: '🚫' },
	{ id: 'sante', label: 'Santé', icon: '❤️' },
	{ id: 'corps', label: 'Corps', icon: '💪' },
	{ id: 'esprit', label: 'Esprit', icon: '🧠' },
	{ id: 'productivite', label: 'Productivité', icon: '🎯' }
] as const;
export type Category = (typeof CATEGORIES)[number]['id'];

export type Goal = {
	id: string;
	icon: string;
	label: string;
	category: Category;
	questions: Question[];
	build: (a: Record<string, string[]>) => NewHabit[];
};

const EVERY_DAY = '1111111';
const DAYS_PER_WEEK: Record<string, string> = { '3': '1010100', '5': '1111100', '7': EVERY_DAY };
const one = (a: Record<string, string[]>, id: string, fallback: string) => a[id]?.[0] ?? fallback;

const REASONS: Question = {
	id: 'why',
	label: 'Pourquoi tu le fais?',
	hint: 'On te le rappellera dans les moments durs.',
	multi: true,
	options: [
		{ label: '💰 L’argent', value: 'L’argent' },
		{ label: '❤️ Ma santé', value: 'Ma santé' },
		{ label: '👨‍👧 Ma famille', value: 'Ma famille' },
		{ label: '🧠 Avoir l’esprit clair', value: 'Avoir l’esprit clair' },
		{ label: '💪 Me prouver que je peux', value: 'Me prouver que je peux' }
	]
};

const frequency: Question = {
	id: 'freq',
	label: 'Combien de jours par semaine?',
	options: [
		{ label: '3 jours', value: '3' },
		{ label: '5 jours (semaine)', value: '5' },
		{ label: 'Tous les jours', value: '7' }
	]
};

export const GOALS: Goal[] = [
	{
		id: 'smoke',
		category: 'arreter',
		icon: '🚭',
		label: 'Arrêter de fumer',
		questions: [
			{
				id: 'perDay',
				label: 'Tu fumes combien de cigarettes par jour?',
				options: [
					{ label: '1–5', value: '3' },
					{ label: '6–10', value: '8' },
					{ label: '11–20', value: '15' },
					{ label: '20+', value: '25' }
				]
			},
			{
				id: 'pack',
				label: 'Prix d’un paquet de 20?',
				options: [
					{ label: '12 $', value: '12' },
					{ label: '15 $', value: '15' },
					{ label: '18 $', value: '18' },
					{ label: '20 $', value: '20' }
				]
			},
			REASONS
		],
		build: (a) => [
			{
				name: 'Journée sans fumer',
				icon: '🚭',
				kind: 'quit',
				costPerDay: (Number(one(a, 'perDay', '8')) / 20) * Number(one(a, 'pack', '15')),
				reasons: a.why ?? []
			}
		]
	},
	{
		id: 'alcohol',
		category: 'arreter',
		icon: '🍺',
		label: 'Moins d’alcool',
		questions: [
			{
				id: 'spend',
				label: 'Combien tu dépenses en alcool par semaine?',
				options: [
					{ label: 'Moins de 20 $', value: '15' },
					{ label: '20–50 $', value: '35' },
					{ label: '50–100 $', value: '75' },
					{ label: '100 $+', value: '120' }
				]
			},
			REASONS
		],
		build: (a) => [
			{ name: 'Journée sans alcool', icon: '🍺', kind: 'quit', costPerDay: Number(one(a, 'spend', '35')) / 7, reasons: a.why ?? [] }
		]
	},
	{
		id: 'move',
		category: 'corps',
		icon: '🏃',
		label: 'Bouger plus',
		questions: [
			{
				id: 'what',
				label: 'Qu’est-ce qui te tente?',
				options: [
					{ label: '🚶 Marcher', value: 'walk' },
					{ label: '🏃 Courir', value: 'run' },
					{ label: '🏋️ Entraînement', value: 'gym' },
					{ label: '🧘 Étirements', value: 'stretch' }
				]
			},
			{
				id: 'mins',
				label: 'Combien de temps?',
				options: [
					{ label: '10 min', value: '10' },
					{ label: '20 min', value: '20' },
					{ label: '30 min', value: '30' },
					{ label: '45 min', value: '45' }
				]
			},
			frequency
		],
		build: (a) => {
			const what = one(a, 'what', 'walk');
			const names: Record<string, [string, string]> = {
				walk: ['Marcher', '🚶'], run: ['Courir', '🏃'], gym: ['Entraînement', '🏋️'], stretch: ['Étirements', '🧘']
			};
			const [n, icon] = names[what];
			return [{ name: `${n} ${one(a, 'mins', '20')} min`, icon, kind: 'build', days: DAYS_PER_WEEK[one(a, 'freq', '7')] }];
		}
	},
	{
		id: 'sleep',
		category: 'sante',
		icon: '😴',
		label: 'Mieux dormir',
		questions: [
			{
				id: 'how',
				label: 'Ce qui t’aiderait le plus?',
				multi: true,
				options: [
					{ label: '📵 Pas d’écran avant le lit', value: 'screen' },
					{ label: '🛏️ Me coucher à heure fixe', value: 'bed' },
					{ label: '☕ Pas de café après 14 h', value: 'coffee' }
				]
			}
		],
		build: (a) => {
			const map: Record<string, NewHabit> = {
				screen: { name: 'Pas d’écran 30 min avant le lit', icon: '📵', kind: 'build' },
				bed: { name: 'Couché à l’heure', icon: '🛏️', kind: 'build' },
				coffee: { name: 'Pas de café après 14 h', icon: '☕', kind: 'build' }
			};
			return (a.how?.length ? a.how : ['bed']).map((k) => map[k]);
		}
	},
	{
		id: 'water',
		category: 'sante',
		icon: '💧',
		label: 'Boire plus d’eau',
		questions: [
			{
				id: 'glasses',
				label: 'Combien de verres par jour?',
				options: [
					{ label: '4 verres', value: '4' },
					{ label: '6 verres', value: '6' },
					{ label: '8 verres', value: '8' }
				]
			}
		],
		build: (a) => [{ name: 'Eau', icon: '💧', kind: 'build', target: Number(one(a, 'glasses', '8')), unit: 'verres' }]
	},
	{
		id: 'read',
		category: 'esprit',
		icon: '📚',
		label: 'Lire un livre',
		questions: [
			{
				id: 'amount',
				label: 'Combien par jour? (pas besoin de finir le livre!)',
				options: [
					{ label: '⏱️ 10 minutes', value: '10 minutes' },
					{ label: '⏱️ 20 minutes', value: '20 minutes' },
					{ label: '📄 10 pages', value: '10 pages' },
					{ label: '📄 20 pages', value: '20 pages' },
					{ label: '📖 Un chapitre', value: 'un chapitre' }
				]
			},
			frequency
		],
		build: (a) => [{ name: `Lire ${one(a, 'amount', '10 minutes')}`, icon: '📚', kind: 'build', days: DAYS_PER_WEEK[one(a, 'freq', '7')] }]
	},
	{
		id: 'calm',
		category: 'esprit',
		icon: '🧘',
		label: 'Méditer / moins de stress',
		questions: [
			{
				id: 'mins',
				label: 'Combien de temps?',
				options: [
					{ label: '3 min', value: '3' },
					{ label: '5 min', value: '5' },
					{ label: '10 min', value: '10' }
				]
			}
		],
		build: (a) => [{ name: `Respirer ${one(a, 'mins', '5')} min`, icon: '🧘', kind: 'build' }]
	},
	{
		id: 'screen',
		category: 'productivite',
		icon: '📱',
		label: 'Moins d’écran',
		questions: [
			{
				id: 'limit',
				label: 'Ta limite de réseaux sociaux par jour?',
				options: [
					{ label: '30 min', value: '30' },
					{ label: '1 h', value: '60' },
					{ label: '2 h', value: '120' }
				]
			}
		],
		build: (a) => {
			const m = Number(one(a, 'limit', '60'));
			return [{ name: `Réseaux sociaux < ${m >= 60 ? m / 60 + ' h' : m + ' min'}`, icon: '📱', kind: 'build' }];
		}
	},
	{
		id: 'food',
		category: 'sante',
		icon: '🥗',
		label: 'Mieux manger',
		questions: [
			{
				id: 'how',
				label: 'Par quoi tu veux commencer?',
				multi: true,
				options: [
					{ label: '🥦 Légumes à chaque repas', value: 'veg' },
					{ label: '🍬 Pas de sucreries', value: 'sugar' },
					{ label: '🍳 Cuisiner maison', value: 'cook' }
				]
			}
		],
		build: (a) => {
			const map: Record<string, NewHabit> = {
				veg: { name: 'Légumes à chaque repas', icon: '🥦', kind: 'build' },
				sugar: { name: 'Pas de sucreries', icon: '🍬', kind: 'build' },
				cook: { name: 'Repas maison', icon: '🍳', kind: 'build' }
			};
			return (a.how?.length ? a.how : ['veg']).map((k) => map[k]);
		}
	}
];


// ---------- Fabriques pour les objectifs simples ----------

/** Objectif « à arrêter » : chrono + argent économisé, avec une question sur la dépense. */
function quit(
	id: string, icon: string, label: string, habit: string,
	spend?: { label: string; per: 'jour' | 'semaine' | 'mois'; options: [string, number][] }
): Goal {
	const div = { jour: 1, semaine: 7, mois: 30 };
	return {
		id, icon, label, category: 'arreter',
		questions: [
			...(spend ? [{ id: 'spend', label: spend.label, options: spend.options.map(([l, v]) => ({ label: l, value: String(v) })) }] : []),
			REASONS
		],
		build: (a) => [{
			name: habit, icon, kind: 'quit', reasons: a.why ?? [],
			costPerDay: spend ? Number(one(a, 'spend', String(spend.options[1][1]))) / div[spend.per] : 0
		}]
	};
}

/** Objectif « à prendre » avec une seule question à choix qui donne le nom de l'habitude. */
function simple(
	id: string, icon: string, label: string, category: Category,
	q?: { label: string; options: [string, string][] }, withFreq = false
): Goal {
	return {
		id, icon, label, category,
		questions: [
			...(q ? [{ id: 'pick', label: q.label, options: q.options.map(([l, v]) => ({ label: l, value: v })) }] : []),
			...(withFreq ? [frequency] : [])
		],
		build: (a) => [{
			name: q ? one(a, 'pick', q.options[0][1]) : label, icon, kind: 'build',
			days: withFreq ? DAYS_PER_WEEK[one(a, 'freq', '7')] : EVERY_DAY
		}]
	};
}

const money = (...v: number[]): [string, number][] => v.map((n) => [`${n} $`, n]);

const MORE_GOALS: Goal[] = [
	// --- À arrêter ---
	quit('porn', '🔞', 'Pornographie', 'Journée sans pornographie'),
	quit('junk', '🍔', 'Malbouffe', 'Journée sans malbouffe', { label: 'Combien tu dépenses en malbouffe par semaine?', per: 'semaine', options: money(15, 30, 60, 100) }),
	quit('energy', '⚡', 'Boissons énergisantes', 'Journée sans boisson énergisante', { label: 'Combien par jour?', per: 'jour', options: [['1 canette', 3.5], ['2 canettes', 7], ['3+ canettes', 11]] }),
	quit('soda', '🥤', 'Boissons gazeuses / sucrées', 'Journée sans boisson sucrée', { label: 'Combien par jour?', per: 'jour', options: [['1', 2.5], ['2', 5], ['3+', 8]] }),
	quit('vape', '💨', 'Vapoteuse', 'Journée sans vapoter', { label: 'Combien tu dépenses par semaine?', per: 'semaine', options: money(10, 20, 35, 50) }),
	quit('cannabis', '🌿', 'Cannabis', 'Journée sans cannabis', { label: 'Combien tu dépenses par semaine?', per: 'semaine', options: money(15, 30, 60, 100) }),
	quit('gambling', '🎰', 'Jeux d’argent / paris', 'Journée sans jeux d’argent', { label: 'Combien tu dépenses par semaine?', per: 'semaine', options: money(20, 50, 100, 250) }),
	quit('shopping', '🛍️', 'Achats impulsifs', 'Journée sans achat impulsif', { label: 'Combien par mois en achats impulsifs?', per: 'mois', options: money(50, 100, 250, 500) }),
	quit('caffeine', '☕', 'Trop de café / caféine', 'Journée sans café', { label: 'Combien de cafés par jour?', per: 'jour', options: [['1–2', 4], ['3–4', 8], ['5+', 12]] }),
	quit('gaming', '🎮', 'Jeux vidéo excessifs', 'Journée sans jeux vidéo'),
	quit('nails', '💅', 'Se ronger les ongles', 'Journée sans me ronger les ongles'),
	quit('snooze', '⏰', 'Bouton « snooze »', 'Levé sans snooze'),

	// --- Santé ---
	simple('wake', '🌅', 'Se lever tôt', 'sante', { label: 'À quelle heure?', options: [['5 h 30', 'Levé à 5 h 30'], ['6 h', 'Levé à 6 h'], ['6 h 30', 'Levé à 6 h 30'], ['7 h', 'Levé à 7 h']] }),
	simple('sleep8', '🛌', 'Dormir 7 à 8 h', 'sante', { label: 'Combien d’heures?', options: [['7 h', 'Dormir 7 h'], ['7 h 30', 'Dormir 7 h 30'], ['8 h', 'Dormir 8 h']] }),
	simple('vitamins', '💊', 'Vitamines / médicaments', 'sante', { label: 'Quoi?', options: [['Vitamines', 'Prendre mes vitamines'], ['Médicaments', 'Prendre mes médicaments']] }),
	simple('floss', '🦷', 'Fil dentaire', 'sante'),
	simple('skincare', '🧴', 'Routine de soins', 'sante', { label: 'Quand?', options: [['Le matin', 'Soins du matin'], ['Le soir', 'Soins du soir']] }),
	simple('fasting', '⏳', 'Jeûne intermittent', 'sante', { label: 'Quel jeûne?', options: [['14:10', 'Jeûne 14 h'], ['16:8', 'Jeûne 16 h'], ['18:6', 'Jeûne 18 h']] }, true),

	// --- Corps ---
	simple('steps', '🚶', '10 000 pas', 'corps', { label: 'Combien de pas?', options: [['6 000', '6 000 pas'], ['8 000', '8 000 pas'], ['10 000', '10 000 pas'], ['12 000', '12 000 pas']] }),
	simple('cold', '🚿', 'Douche froide', 'corps', { label: 'Combien de temps?', options: [['30 s', 'Douche froide 30 s'], ['1 min', 'Douche froide 1 min'], ['2 min', 'Douche froide 2 min']] }),
	simple('outside', '🌳', 'Sortir dehors', 'corps', { label: 'Combien de temps?', options: [['15 min', 'Dehors 15 min'], ['30 min', 'Dehors 30 min'], ['1 h', 'Dehors 1 h']] }),

	// --- Esprit ---
	simple('journal', '📓', 'Journal', 'esprit', { label: 'Quoi écrire?', options: [['3 lignes', 'Écrire 3 lignes'], ['1 page', 'Écrire 1 page']] }),
	simple('gratitude', '🙏', 'Gratitude', 'esprit', { label: 'Combien de choses?', options: [['1 chose', '1 chose positive'], ['3 choses', '3 gratitudes']] }),
	simple('language', '🗣️', 'Apprendre une langue', 'esprit', { label: 'Combien de temps?', options: [['10 min', 'Langue 10 min'], ['20 min', 'Langue 20 min'], ['30 min', 'Langue 30 min']] }, true),
	simple('music', '🎸', 'Pratiquer un instrument', 'esprit', { label: 'Combien de temps?', options: [['15 min', 'Instrument 15 min'], ['30 min', 'Instrument 30 min'], ['1 h', 'Instrument 1 h']] }, true),
	simple('call', '☎️', 'Appeler un proche', 'esprit', undefined, true),

	// --- Productivité ---
	simple('focus', '🎯', 'Travail concentré', 'productivite', { label: 'Combien de blocs de 25 min?', options: [['1 bloc', '1 bloc concentré'], ['2 blocs', '2 blocs concentrés'], ['4 blocs', '4 blocs concentrés']] }, true),
	simple('morning', '📵', 'Pas de téléphone le matin', 'productivite', { label: 'Pendant combien de temps?', options: [['30 min', 'Pas de téléphone 30 min au réveil'], ['1 h', 'Pas de téléphone 1 h au réveil']] }),
	simple('bed', '🛏️', 'Faire son lit', 'productivite'),
	simple('tidy', '🧹', 'Ranger 10 minutes', 'productivite'),
	simple('save', '💰', 'Épargner / dépenses', 'productivite', { label: 'Quoi?', options: [['Noter mes dépenses', 'Noter mes dépenses'], ['Aucune dépense inutile', 'Aucune dépense inutile']] })
];
GOALS.push(...MORE_GOALS);

export const ICONS = ['✨', '🏃', '💧', '📚', '🧘', '🥗', '😴', '📵', '🎸', '✍️', '🧹', '💊', '🌱', '🦷', '💼', '🙏', '🌅', '🚿', '🌳', '🗣️', '🎯', '💰', '☎️', '🛏️', '🔞', '🍔', '⚡', '🥤', '🎮', '☕'];
