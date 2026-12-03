export const THEMES = [
	{ id: 'royal', label: 'Bleu royal', icon: '🌌', color: '#0a1230' },
	{ id: 'nebuleuse', label: 'Nébuleuse', icon: '🪐', color: '#140a24' },
	{ id: 'aurore', label: 'Aurore', icon: '🌌', color: '#061a1c' },
	{ id: 'supernova', label: 'Supernova', icon: '☄️', color: '#0d0b0a' },
	{ id: 'pixel', label: 'Pixel rétro', icon: '👾', color: '#14141f' },
	{ id: 'pastel', label: 'Doux pastel', icon: '🌸', color: '#f6f3ee' }
] as const;

export const DEFAULT_THEME = 'royal';
export const themeColor = (id: string) => (THEMES.find((t) => t.id === id) ?? THEMES[0]).color;
