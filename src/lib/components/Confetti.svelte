<script lang="ts">
	// Confettis qui tombent sur tout l'écran (pour les grands moments seulement).
	let { count = 48 } = $props();
	const colors = ['#f5b83d', '#3358f0', '#34c88f', '#ff6b85', '#c28bff', '#5fb0ff', '#ffffff'];
	const pieces = $derived(Array.from({ length: count }, (_, i) => ({
		x: Math.random() * 100,
		delay: Math.random() * 0.6,
		dur: 1.6 + Math.random() * 1.4,
		rot: Math.random() * 720 - 360,
		drift: Math.random() * 80 - 40,
		w: 6 + Math.random() * 6,
		c: colors[i % colors.length],
		round: Math.random() < 0.3
	})));
</script>

<div class="confetti" aria-hidden="true">
	{#each pieces as p, i (i)}
		<i
			class:round={p.round}
			style="left:{p.x}%; --delay:{p.delay}s; --dur:{p.dur}s; --rot:{p.rot}deg; --drift:{p.drift}px; width:{p.w}px; height:{p.round ? p.w : p.w * 0.45}px; background:{p.c}"
		></i>
	{/each}
</div>

<style>
	.confetti { position: fixed; inset: 0; overflow: hidden; pointer-events: none; z-index: 40; }
	i { position: absolute; top: -20px; border-radius: 2px; animation: fall var(--dur) ease-in var(--delay) forwards; opacity: 0; }
	i.round { border-radius: 50%; }
	@keyframes fall {
		0% { transform: translate(0, 0) rotate(0); opacity: 1; }
		100% { transform: translate(var(--drift), 105vh) rotate(var(--rot)); opacity: 0.9; }
	}
</style>
