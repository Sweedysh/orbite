<script lang="ts">
	// Créature dessinée en SVG, générée à partir d'une « graine » (numéro de secteur, semaine…).
	// Même graine = même créature. Les boss ont des cornes, une couronne et un halo.
	let { seed, boss = false, size = 56, label = '' }: { seed: number; boss?: boolean; size?: number; label?: string } = $props();

	function rng(n: number) {
		let a = (n * 2654435761) >>> 0;
		return () => {
			a = (a + 0x6d2b79f5) >>> 0;
			let t = a;
			t = Math.imul(t ^ (t >>> 15), t | 1);
			t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
			return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
		};
	}

	const a = $derived.by(() => {
		const r = rng(seed * 7 + (boss ? 999 : 0));
		// Pas de bleu (190° à 260°) : l'alien doit ressortir sur le fond de l'espace.
		const h0 = Math.floor(r() * 290);
		const hue = h0 >= 190 ? (h0 + 70) % 360 : h0;
		return {
			id: `al${seed}${boss ? 'b' : ''}`,
			shape: Math.floor(r() * 4), // 0 goutte, 1 pieuvre, 2 insecte, 3 cyclope
			hue,
			eyes: boss ? 1 + Math.floor(r() * 3) : 1 + Math.floor(r() * 3),
			antennae: Math.floor(r() * 3),
			mouth: Math.floor(r() * 3),
			spots: r() < 0.5,
			body: `hsl(${hue} 70% 58%)`,
			dark: `hsl(${hue} 65% 32%)`,
			light: `hsl(${hue} 90% 80%)`
		};
	});

	const eyesX = $derived(a.eyes === 1 ? [50] : a.eyes === 2 ? [40, 60] : [34, 50, 66]);
	const eyeR = $derived(a.eyes === 1 ? 11 : a.eyes === 2 ? 8 : 6.5);
</script>

<svg width={size} height={size} viewBox="0 0 100 100" role={label ? 'img' : undefined} aria-label={label || undefined} aria-hidden={label ? undefined : 'true'} class="alien-svg">
	<defs>
		<radialGradient id="{a.id}-b" cx="38%" cy="30%" r="75%">
			<stop offset="0" stop-color={a.light} />
			<stop offset="0.5" stop-color={a.body} />
			<stop offset="1" stop-color={a.dark} />
		</radialGradient>
		<radialGradient id="{a.id}-g" cx="50%" cy="50%" r="50%">
			<stop offset="0" stop-color={boss ? '#ff6b6b' : a.light} stop-opacity="0.55" />
			<stop offset="1" stop-color={boss ? '#ff6b6b' : a.light} stop-opacity="0" />
		</radialGradient>
	</defs>

	{#if boss}<circle cx="50" cy="55" r="48" fill="url(#{a.id}-g)" />{/if}

	<!-- antennes -->
	{#if a.antennae > 0 && !boss}
		{#each a.antennae === 1 ? [50] : [38, 62] as x (x)}
			<path d="M{x} 30 Q{x + (x < 50 ? -8 : 8)} 14 {x + (x < 50 ? -6 : 6)} 8" stroke={a.dark} stroke-width="3" fill="none" stroke-linecap="round" />
			<circle cx={x + (x < 50 ? -6 : 6)} cy="8" r="4.5" fill={a.light} stroke={a.dark} stroke-width="1.5" />
		{/each}
	{/if}

	<!-- cornes et couronne des boss -->
	{#if boss}
		<path d="M24 34 L14 10 L34 26Z" fill="#e8e1d4" stroke="#7a6a55" stroke-width="2" stroke-linejoin="round" />
		<path d="M76 34 L86 10 L66 26Z" fill="#e8e1d4" stroke="#7a6a55" stroke-width="2" stroke-linejoin="round" />
		<path d="M36 22 L40 10 L46 18 L50 6 L54 18 L60 10 L64 22Z" fill="#f5b83d" stroke="#9a6a10" stroke-width="1.8" stroke-linejoin="round" />
		<circle cx="50" cy="13" r="2.4" fill="#ff5f7e" />
	{/if}

	<!-- corps -->
	{#if a.shape === 0}
		<path d="M50 22 C74 22 84 44 82 62 C80 80 68 90 50 90 C32 90 20 80 18 62 C16 44 26 22 50 22Z" fill="url(#{a.id}-b)" stroke={a.dark} stroke-width="2.5" />
	{:else if a.shape === 1}
		{#each [22, 36, 50, 64, 78] as x, i (x)}
			<path d="M{x} 66 Q{x + (i % 2 ? 6 : -6)} 82 {x + (i % 2 ? -2 : 2)} 94" stroke={a.dark} stroke-width="8" fill="none" stroke-linecap="round" />
			<path d="M{x} 66 Q{x + (i % 2 ? 6 : -6)} 82 {x + (i % 2 ? -2 : 2)} 94" stroke={a.body} stroke-width="5" fill="none" stroke-linecap="round" />
		{/each}
		<path d="M50 20 C76 20 86 40 84 58 C82 72 70 72 50 72 C30 72 18 72 16 58 C14 40 24 20 50 20Z" fill="url(#{a.id}-b)" stroke={a.dark} stroke-width="2.5" />
	{:else if a.shape === 2}
		{#each [[30, 62, 12, 74], [30, 72, 14, 86], [70, 62, 88, 74], [70, 72, 86, 86]] as [x1, y1, x2, y2], i (i)}
			<path d="M{x1} {y1} L{x2} {y2}" stroke={a.dark} stroke-width="4" stroke-linecap="round" />
		{/each}
		<ellipse cx="50" cy="58" rx="30" ry="34" fill="url(#{a.id}-b)" stroke={a.dark} stroke-width="2.5" />
		<path d="M50 26 L50 92" stroke={a.dark} stroke-width="2" opacity="0.35" />
	{:else}
		<path d="M50 18 C70 18 78 34 78 52 L78 78 C78 88 70 92 50 92 C30 92 22 88 22 78 L22 52 C22 34 30 18 50 18Z" fill="url(#{a.id}-b)" stroke={a.dark} stroke-width="2.5" />
		<path d="M30 92 L30 84 M44 92 L44 86 M56 92 L56 86 M70 92 L70 84" stroke={a.dark} stroke-width="4" stroke-linecap="round" />
	{/if}

	<!-- taches -->
	{#if a.spots}
		<circle cx="30" cy="66" r="4" fill={a.dark} opacity="0.3" />
		<circle cx="70" cy="60" r="3" fill={a.dark} opacity="0.3" />
		<circle cx="62" cy="76" r="2.5" fill={a.dark} opacity="0.3" />
	{/if}

	<!-- yeux -->
	{#each eyesX as x (x)}
		<circle cx={x} cy="48" r={eyeR} fill="#fff" stroke={a.dark} stroke-width="1.8" />
		<circle cx={x + 1.5} cy="49" r={eyeR * 0.5} fill={boss ? '#c4001d' : '#14112b'} />
		<circle cx={x - eyeR * 0.25} cy={48 - eyeR * 0.35} r={eyeR * 0.22} fill="#fff" />
	{/each}
	{#if boss}
		<path d="M{eyesX[0] - eyeR - 3} {48 - eyeR - 4} L{eyesX[eyesX.length - 1] + eyeR + 3} {48 - eyeR - 4}" stroke={a.dark} stroke-width="4" stroke-linecap="round" transform="rotate(0)" />
	{/if}

	<!-- bouche -->
	{#if boss}
		<path d="M36 66 Q50 58 64 66 L60 70 L56 66 L52 70 L48 66 L44 70 L40 66Z" fill="#2a0010" stroke={a.dark} stroke-width="1.5" stroke-linejoin="round" />
	{:else if a.mouth === 0}
		<path d="M40 64 Q50 72 60 64" stroke={a.dark} stroke-width="3" fill="none" stroke-linecap="round" />
	{:else if a.mouth === 1}
		<ellipse cx="50" cy="66" rx="6" ry="4.5" fill="#2a0a1f" />
	{:else}
		<path d="M40 64 Q50 70 60 64" stroke={a.dark} stroke-width="3" fill="none" stroke-linecap="round" />
		<path d="M45 66 L46 70 L48 66.6Z M55 66 L54 70 L52 66.6Z" fill="#fff" />
	{/if}
</svg>

<style>
	.alien-svg { display: block; overflow: visible; filter: drop-shadow(0 3px 6px rgba(0, 0, 0, 0.35)); }
</style>
