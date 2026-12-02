export const THEMES = [
	{ id: 'royal', label: 'Bleu royal', icon: '🌌', color: '#0a1230' },
	{ id: 'pastel', label: 'Doux pastel', icon: '🌸', color: '#f6f3ee' }
] as const;

export const DEFAULT_THEME = 'royal';
export const themeColor = (id: string) => (THEMES.find((t) => t.id === id) ?? THEMES[0]).color;
