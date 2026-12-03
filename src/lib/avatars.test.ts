import { expect, it } from 'vitest';
import { ALL_AVATARS, DEFAULT_AVATAR, avatarOf, parseAvatar } from './avatars.js';

it('18 astronautes différents, dont celui par défaut', () => {
	expect(new Set(ALL_AVATARS).size).toBe(18);
	expect(DEFAULT_AVATAR).toBe('🧑‍🚀');
	expect(avatarOf('femme', '\u{1F3FE}')).toBe('👩🏾‍🚀');
	expect(parseAvatar('👨🏻‍🚀')).toEqual({ person: 'homme', tone: '\u{1F3FB}' });
});
