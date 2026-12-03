// Astronautes : 3 silhouettes × 6 couleurs de peau (emoji standard Unicode).
export const PEOPLE = [
	{ id: 'neutre', label: 'Neutre', base: '\u{1F9D1}' },
	{ id: 'femme', label: 'Femme', base: '\u{1F469}' },
	{ id: 'homme', label: 'Homme', base: '\u{1F468}' }
] as const;

export const TONES = [
	{ id: '', label: 'Jaune (par défaut)', swatch: '#ffcc4d' },
	{ id: '\u{1F3FB}', label: 'Peau très claire', swatch: '#f7dece' },
	{ id: '\u{1F3FC}', label: 'Peau claire', swatch: '#e0bb95' },
	{ id: '\u{1F3FD}', label: 'Peau intermédiaire', swatch: '#bf8f68' },
	{ id: '\u{1F3FE}', label: 'Peau mate', swatch: '#9b643d' },
	{ id: '\u{1F3FF}', label: 'Peau foncée', swatch: '#594539' }
] as const;

const ROCKET = '‍\u{1F680}';
export const avatarOf = (person: string, tone: string) => {
	const p = PEOPLE.find((x) => x.id === person) ?? PEOPLE[0];
	const t = TONES.find((x) => x.id === tone) ?? TONES[0];
	return p.base + t.id + ROCKET;
};

export const ALL_AVATARS = PEOPLE.flatMap((p) => TONES.map((t) => avatarOf(p.id, t.id)));
export const DEFAULT_AVATAR = ALL_AVATARS[0];

/** Retrouve la silhouette et la couleur d'un avatar enregistré. */
export function parseAvatar(a: string) {
	for (const p of PEOPLE) for (const t of TONES) if (avatarOf(p.id, t.id) === a) return { person: p.id as string, tone: t.id as string };
	return { person: 'neutre', tone: '' };
}
