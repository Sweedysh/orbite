<script lang="ts">
	import Burst from './Burst.svelte';
	import Confetti from './Confetti.svelte';
	import { play } from '#lib/sound.js';

	type Achievement = { code: string; icon: string; label: string; hint: string };
	let { item, remaining = 0, onnext }: { item: Achievement; remaining?: number; onnext: () => void } = $props();
	$effect(() => {
		void item.code;
		const t = setTimeout(() => play('achievement'), 350);
		return () => clearTimeout(t);
	});
</script>

{#key item.code}
	<Confetti count={30} />
	<button class="overlay" onclick={onnext} aria-live="assertive">
		<span class="halo" aria-hidden="true"></span>
		<div class="kicker">SUCCÈS DÉBLOQUÉ</div>
		<div class="medal-wrap">
			<span class="ring" aria-hidden="true"></span>
			<div class="medal" aria-hidden="true">
				<span class="face">{item.icon}</span>
				<span class="sheen"></span>
			</div>
			<Burst count={18} distance={95} size={7} duration={900} colors={['#f5b83d', '#ffe39a', '#ffffff']} />
		</div>
		<div class="ttl">{item.label}</div>
		<p class="hint">{item.hint}</p>
		<span class="btn">{remaining ? `Suivant (${remaining})` : 'Super!'}</span>
	</button>
{/key}

<style>
	.overlay { position: fixed; inset: 0; z-index: 35; border: 0; background: rgba(8, 12, 36, 0.92); color: #fff; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 30px; gap: 6px; overflow: hidden; animation: fade 0.25s ease-out; }
	.overlay > :not(.halo) { position: relative; }
	.halo { position: absolute; left: 50%; top: 45%; width: 520px; height: 520px; margin: -260px 0 0 -260px; border-radius: 50%; background: radial-gradient(circle, rgba(245, 184, 61, 0.35), transparent 65%); animation: pulse 2.4s ease-in-out infinite; }
	.kicker { font-weight: 800; letter-spacing: 0.25em; font-size: 13px; color: #ffe39a; animation: drop 0.5s ease-out both; }
	.medal-wrap { position: relative; display: grid; place-items: center; margin: 18px 0 10px; }
	.ring { position: absolute; width: 150px; height: 150px; border-radius: 50%; border: 3px dashed rgba(245, 184, 61, 0.6); animation: spin 8s linear infinite; }
	.medal {
		position: relative; width: 120px; height: 120px; border-radius: 50%; display: grid; place-items: center; overflow: hidden;
		background: radial-gradient(circle at 35% 30%, #ffe39a, #f5b83d 45%, #b97a12 100%);
		box-shadow: 0 0 0 6px rgba(255, 227, 154, 0.25), 0 10px 40px rgba(245, 184, 61, 0.5), inset 0 -6px 12px rgba(0, 0, 0, 0.25);
		animation: flip 0.9s cubic-bezier(0.2, 1.3, 0.4, 1) both;
	}
	.face { font-size: 60px; filter: drop-shadow(0 3px 2px rgba(0, 0, 0, 0.3)); }
	.sheen { position: absolute; inset: 0; background: linear-gradient(115deg, transparent 35%, rgba(255, 255, 255, 0.75) 50%, transparent 65%); transform: translateX(-130%); animation: sheen 2.4s ease-in-out 0.9s infinite; }
	.ttl { font-size: 24px; font-weight: 900; animation: drop 0.5s ease-out 0.35s both; }
	.hint { opacity: 0.75; margin: 0; animation: drop 0.5s ease-out 0.45s both; }
	.btn { max-width: 320px; margin-top: 16px; animation: drop 0.5s ease-out 0.6s both; }
	@keyframes fade { from { opacity: 0; } }
	@keyframes pulse { 50% { transform: scale(1.12); opacity: 0.7; } }
	@keyframes spin { to { transform: rotate(360deg); } }
	@keyframes flip {
		0% { transform: translateY(-160px) rotateY(0) scale(0.4); opacity: 0; }
		60% { transform: translateY(8px) rotateY(540deg) scale(1.1); opacity: 1; }
		100% { transform: translateY(0) rotateY(720deg) scale(1); }
	}
	@keyframes sheen { 0%, 60% { transform: translateX(-130%); } 100% { transform: translateX(130%); } }
	@keyframes drop { from { transform: translateY(-12px); opacity: 0; } }
</style>
