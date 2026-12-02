<script lang="ts">
	// Fond étoilé : deux couches d'étoiles qui scintillent, une planète et une étoile filante de temps en temps.
	const layer = (n: number, size: number) =>
		Array.from({ length: n }, () => `radial-gradient(${size}px ${size}px at ${(Math.random() * 100).toFixed(1)}% ${(Math.random() * 100).toFixed(1)}%, #fff 50%, transparent 51%)`).join(',');
	const small = layer(26, 1.2);
	const big = layer(10, 2);
</script>

<div class="stars" aria-hidden="true">
	<div class="layer a" style="background-image:{small}"></div>
	<div class="layer b" style="background-image:{big}"></div>
	<div class="planet"></div>
	<div class="shooting"></div>
</div>

<style>
	.stars { position: absolute; inset: 0; overflow: hidden; pointer-events: none; border-radius: inherit; }
	.layer { position: absolute; inset: 0; }
	.a { opacity: 0.55; animation: twinkle 4s ease-in-out infinite; }
	.b { opacity: 0.8; animation: twinkle 6s ease-in-out infinite reverse, drift 60s linear infinite; }
	.planet {
		position: absolute; right: -22px; top: -22px; width: 80px; height: 80px; border-radius: 50%;
		background: radial-gradient(circle at 35% 35%, #6f8cff, #2a3c9e 60%, #141f5c);
		box-shadow: 0 0 30px rgba(111, 140, 255, 0.35); opacity: 0.6;
		animation: drift 40s linear infinite alternate;
	}
	.shooting {
		position: absolute; top: 18%; left: -20%; width: 90px; height: 2px;
		background: linear-gradient(90deg, transparent, #fff);
		transform: rotate(-18deg); opacity: 0;
		animation: shoot 9s ease-in 2s infinite;
	}
	@keyframes twinkle { 50% { opacity: 0.25; } }
	@keyframes drift { to { transform: translateX(-14px); } }
	@keyframes shoot {
		0% { opacity: 0; transform: translate(0, 0) rotate(-18deg); }
		3% { opacity: 1; }
		9% { opacity: 0; transform: translate(560px, -180px) rotate(-18deg); }
		100% { opacity: 0; transform: translate(560px, -180px) rotate(-18deg); }
	}
</style>
