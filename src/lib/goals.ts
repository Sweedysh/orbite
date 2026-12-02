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

export type Goal = {
	id: string;
	icon: string;
	label: string;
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
		icon: '📚',
		label: 'Lire plus',
		questions: [
			{
				id: 'pages',
				label: 'Combien de pages par jour?',
				options: [
					{ label: '5 pages', value: '5' },
					{ label: '10 pages', value: '10' },
					{ label: '20 pages', value: '20' }
				]
			}
		],
		build: (a) => [{ name: `Lire ${one(a, 'pages', '10')} pages`, icon: '📚', kind: 'build' }]
	},
	{
		id: 'calm',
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

export const ICONS = ['✨', '🏃', '💧', '📚', '🧘', '🥗', '😴', '📵', '🎸', '✍️', '🧹', '💊', '🌱', '🦷', '💼', '🙏'];
