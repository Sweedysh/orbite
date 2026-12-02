<script lang="ts">
	// Petite explosion de particules, centrée sur le parent (qui doit être en position relative).
	let {
		count = 14,
		distance = 60,
		size = 7,
		colors = ['var(--warn)', 'var(--acc)', 'var(--ok)', '#ffffff'],
		duration = 700
	} = $props();
	const parts = $derived(Array.from({ length: count }, (_, i) => ({
		a: (360 / count) * i + Math.random() * 20,
		d: distance * (0.6 + Math.random() * 0.6),
		s: size * (0.6 + Math.random() * 0.8),
		c: colors[i % colors.length]
	})));
</script>

<span class="burst" aria-hidden="true" style="--dur:{duration}ms">
	{#each parts as p, i (i)}
		<i style="--a:{p.a}deg; --d:{p.d}px; --s:{p.s}px; --c:{p.c}"></i>
	{/each}
</span>

<style>
	.burst { position: absolute; left: 50%; top: 50%; width: 0; height: 0; pointer-events: none; z-index: 5; }
	i {
		position: absolute; left: calc(var(--s) / -2); top: calc(var(--s) / -2);
		width: var(--s); height: var(--s); border-radius: 50%; background: var(--c);
		box-shadow: 0 0 6px var(--c);
		animation: fly var(--dur) cubic-bezier(0.15, 0.7, 0.3, 1) forwards;
	}
	@keyframes fly {
		from { transform: rotate(var(--a)) translateX(0) scale(1); opacity: 1; }
		to { transform: rotate(var(--a)) translateX(var(--d)) scale(0.2); opacity: 0; }
	}
</style>
