<script lang="ts">
	// Icônes d'équipement en SVG, colorées selon la rareté.
	import type { Rarity, Slot } from '#lib/game.js';
	let { slot, rarity = 'commune', size = 40 }: { slot: Slot; rarity?: Rarity; size?: number } = $props();

	const COLORS: Record<Rarity, [string, string, string]> = {
		commune: ['#d9dde8', '#9aa3b8', '#5d6680'],
		rare: ['#a9d4ff', '#4a9be8', '#1d5b9e'],
		epique: ['#e2c2ff', '#a666e0', '#5d2a94'],
		legendaire: ['#fff0b8', '#f5b83d', '#a86a0a']
	};
	const c = $derived(COLORS[rarity]);
	const id = $derived(`g-${slot}-${rarity}`);
</script>

<svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" class="gear" class:shiny={rarity === 'legendaire'}>
	<defs>
		<linearGradient id={id} x1="0" y1="0" x2="0.4" y2="1">
			<stop offset="0" stop-color={c[0]} />
			<stop offset="0.55" stop-color={c[1]} />
			<stop offset="1" stop-color={c[2]} />
		</linearGradient>
	</defs>
	{#if slot === 'casque'}
		<path d="M10 36 C10 18 20 8 32 8 C44 8 54 18 54 36 L54 46 C54 52 50 56 44 56 L20 56 C14 56 10 52 10 46Z" fill="url(#{id})" stroke={c[2]} stroke-width="2.5" />
		<path d="M18 30 C18 22 24 18 32 18 C40 18 46 22 46 30 L46 38 C46 42 42 44 38 44 L26 44 C22 44 18 42 18 38Z" fill="#1b2a5e" stroke={c[2]} stroke-width="2" />
		<path d="M23 26 Q28 22 34 23" stroke="#9fc0ff" stroke-width="3" fill="none" stroke-linecap="round" opacity="0.8" />
		<circle cx="54" cy="34" r="4" fill={c[1]} stroke={c[2]} stroke-width="1.5" />
	{:else if slot === 'combinaison'}
		<path d="M20 10 L26 8 Q32 14 38 8 L44 10 L56 22 L50 30 L46 26 L46 56 L18 56 L18 26 L14 30 L8 22Z" fill="url(#{id})" stroke={c[2]} stroke-width="2.5" stroke-linejoin="round" />
		<rect x="25" y="28" width="14" height="10" rx="2" fill="#1b2a5e" stroke={c[2]} stroke-width="1.5" />
		<circle cx="29" cy="33" r="1.8" fill="#ff5f7e" /><circle cx="35" cy="33" r="1.8" fill="#4ade80" />
		<path d="M32 40 L32 56" stroke={c[2]} stroke-width="2" opacity="0.5" />
	{:else if slot === 'propulseur'}
		<rect x="14" y="10" width="14" height="34" rx="6" fill="url(#{id})" stroke={c[2]} stroke-width="2.5" />
		<rect x="36" y="10" width="14" height="34" rx="6" fill="url(#{id})" stroke={c[2]} stroke-width="2.5" />
		<rect x="26" y="18" width="12" height="16" rx="3" fill={c[2]} />
		<path d="M16 46 L21 60 L26 46Z M38 46 L43 60 L48 46Z" fill="#ffb347" />
		<path d="M18 46 L21 54 L24 46Z M40 46 L43 54 L46 46Z" fill="#fff3b0" />
	{:else if slot === 'blaster'}
		<path d="M8 22 L44 22 L50 18 L58 18 L58 32 L50 32 L44 28 L30 28 L26 46 C25 50 22 52 18 52 L14 52 L18 28 L8 28Z" fill="url(#{id})" stroke={c[2]} stroke-width="2.5" stroke-linejoin="round" />
		<rect x="22" y="14" width="14" height="8" rx="2" fill={c[1]} stroke={c[2]} stroke-width="1.5" />
		<circle cx="58" cy="25" r="3.5" fill="#5fb0ff" />
		<circle cx="58" cy="25" r="7" fill="#5fb0ff" opacity="0.3" />
	{:else}
		<path d="M32 8 L54 18 L54 34 C54 46 44 54 32 58 C20 54 10 46 10 34 L10 18Z" fill="url(#{id})" stroke={c[2]} stroke-width="2.5" stroke-linejoin="round" />
		<circle cx="32" cy="32" r="9" fill="#1b2a5e" stroke={c[2]} stroke-width="2" />
		<path d="M32 26 L32 38 M26 32 L38 32" stroke="#5fb0ff" stroke-width="2.5" stroke-linecap="round" />
	{/if}
</svg>

<style>
	.gear { display: block; filter: drop-shadow(0 2px 3px rgba(0, 0, 0, 0.35)); }
	.gear.shiny { animation: shine 2.4s ease-in-out infinite; }
	@keyframes shine { 50% { filter: drop-shadow(0 0 8px #f5b83d) brightness(1.15); } }
</style>
