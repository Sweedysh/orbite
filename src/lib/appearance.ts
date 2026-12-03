// Apparence (thème, astronaute) : gardée sur l'appareil dans un témoin (cookie), jamais en base.
// Le serveur lit seulement ce témoin pour afficher la page directement avec les bonnes couleurs.
import { ALL_AVATARS, DEFAULT_AVATAR } from './avatars.js';
import { DEFAULT_THEME, THEMES } from './themes.js';

export const THEME_COOKIE = 'orbite_theme';
export const AVATAR_COOKIE = 'orbite_avatar';

export const validTheme = (t: string | undefined | null) => (THEMES.some((x) => x.id === t) ? (t as string) : DEFAULT_THEME);
export const validAvatar = (a: string | undefined | null) => (a && ALL_AVATARS.includes(a) ? a : DEFAULT_AVATAR);

/** Côté navigateur : enregistre un choix pour 1 an sur cet appareil. */
export function saveChoice(name: string, value: string) {
	const secure = location.protocol === 'https:' ? '; secure' : '';
	document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=31536000; samesite=lax${secure}`;
}
