<script lang="ts">
	import type { Snippet } from 'svelte';
	import { alienFor, isBoss } from '#lib/game.js';
	import Burst from './Burst.svelte';
	import Alien from './Alien.svelte';
	import Starfield from './Starfield.svelte';
	import { play } from '#lib/sound.js';

	type Expedition = { sector: number; damage: number; hp: number; boss: boolean; icon: string; name: string };
	type Hit = {
		sector: number; damage: number; combo: number; final: boolean; cleared: number[];
		after: { sector: number; damage: number; hp: number };
	};
	let { expedition, power, avatar = '🧑‍🚀', attack, children }: {
		expedition: Expedition;
		power: number;
		avatar?: string;
		/** Rafale à jouer (id qui change à chaque attaque). */
		attack: { id: number; hits: Hit[]; startHp: number; startDamage: number } | null;
		children?: Snippet;
	} = $props();

	// Ce qui est affiché pendant la rafale (sinon : l'état réel venant du serveur).
	type View = { sector: number; damage: number; hp: number };
	let view = $state<View | null>(null);
	let phase = $state<'idle' | 'shot' | 'hit' | 'boom' | 'warp'>('idle');
	let combo = $state(0);
	let finalHit = $state(false);
	let quaking = $state(false);
	let banner = $state('');
	let pops = $state<{ id: number; value: number; final: boolean }[]>([]);
	let lastId = 0;
	let timers: ReturnType<typeof setTimeout>[] = [];
	const at = (ms: number, fn: () => void) => timers.push(setTimeout(fn, ms));

	function stop() {
		timers.forEach(clearTimeout);
		timers = [];
		view = null;
		phase = 'idle';
		combo = 0;
		finalHit = false;
		quaking = false;
		banner = '';
		pops = [];
	}

	$effect(() => {
		if (!attack || attack.id === lastId || !attack.hits.length) return;
		lastId = attack.id;
		stop();
		const hits = attack.hits;
		view = { sector: hits[0].sector, damage: attack.startDamage, hp: attack.startHp };
		let t = 0;
		hits.forEach((h, i) => {
			at(t, () => {
				phase = 'shot';
				combo = h.combo;
				finalHit = h.final;
				play(h.final ? 'final' : 'zap');
			});
			at(t + 160, () => {
				phase = 'hit';
				play('hit');
				pops = [...pops, { id: i, value: h.damage, final: h.final }];
				at(950, () => (pops = pops.filter((p) => p.id !== i)));
				if (h.final) {
					quaking = true;
					at(380, () => (quaking = false));
				}
				// Barre de vie : vide si l'alien tombe, sinon la valeur après la frappe.
				view = h.cleared.length ? { sector: h.sector, damage: 1, hp: 1 } : { ...h.after };
			});
			if (h.cleared.length) {
				const boss = h.cleared.some(isBoss);
				at(t + 380, () => {
					phase = 'boom';
					play('boom');
					banner = boss ? '🪐 Planète libérée!' : h.cleared.length > 1 ? `${h.cleared.length} secteurs libérés!` : `Secteur ${h.cleared[0]} libéré!`;
				});
				at(t + 900, () => {
					phase = 'warp';
					view = { ...h.after };
				});
				t += 1300;
			} else {
				t += h.final ? 600 : 340;
			}
		});
		at(t + 500, () => {
			view = null;
			phase = 'idle';
			combo = 0;
			finalHit = false;
		});
		at(t + 1600, () => (banner = ''));
		return () => timers.forEach(clearTimeout);
	});

	const shown = $derived(view ?? { sector: expedition.sector, damage: expedition.damage, hp: expedition.hp });
	const alien = $derived(alienFor(shown.sector));
	const boss = $derived(isBoss(shown.sector));
	const hpLeft = $derived(Math.max(0, 100 - (100 * shown.damage) / shown.hp));
	const busy = $derived(phase !== 'idle');
</script>

<section class="space" class:quake={quaking} aria-label="Expédition">
	<Starfield />
	<div class="row between small top">
		<span>Secteur {shown.sector} {boss ? '· BOSS' : ''}</span>
		<span>⚡ Puissance {power}</span>
	</div>

	<!-- Un tap pendant la rafale la termine tout de suite. -->
	<button class="arena" onclick={() => busy && stop()} aria-label={busy ? 'Passer l’animation' : 'Arène'} tabindex={busy ? 0 : -1}>
		<span class="hero" class:lunge={phase === 'shot' || phase === 'hit'} class:power={finalHit && busy}>
			{avatar}<i class="jet l"></i><i class="jet r"></i>
		</span>

		{#if phase === 'shot' || phase === 'hit'}
			{#key combo}<span class="beam" class:mega={finalHit}></span>{/key}
		{/if}

		<span class="alien-wrap">
			{#key phase === 'warp' ? `w${shown.sector}` : 'same'}
				<span class="alien" class:boss class:hit={phase === 'hit'} class:boom={phase === 'boom'} class:warp={phase === 'warp'}><Alien seed={shown.sector} {boss} size={boss ? 78 : 58} label={alien.name} /></span>
			{/key}
			{#each pops as p (p.id)}
				<span class="dmg" class:final={p.final} style="--x:{((p.id * 37) % 40) - 20}px">-{p.value}</span>
			{/each}
			{#if phase === 'hit'}
				{#key combo}<Burst count={finalHit ? 18 : 10} distance={finalHit ? 60 : 34} size={finalHit ? 7 : 5} colors={['#ffd36b', '#ff8a8a', '#ffffff']} duration={450} />{/key}
			{/if}
			{#if phase === 'boom'}
				<span class="shock"></span>
				<Burst count={22} distance={90} size={8} colors={['#ffd36b', '#ff8a8a', '#c28bff', '#5fb0ff', '#ffffff']} duration={800} />
			{/if}
		</span>
	</button>

	{#if combo > 1 && busy}
		{#key combo}<div class="combo" class:final={finalHit} aria-hidden="true">{finalHit ? 'COUP FINAL!' : `COMBO ×${combo}`}</div>{/key}
	{/if}
	{#if banner}<div class="banner" role="status">{banner}</div>{/if}

	<div class="row between small">
		<span>{alien.name}</span>
		<span>{Math.max(0, Math.ceil(shown.hp - shown.damage))} PV</span>
	</div>
	<div class="hp"><i style="width:{hpLeft}%"></i><b style="width:{hpLeft}%"></b></div>
	{@render children?.()}
</section>

<style>
	.space { position: relative; overflow: hidden; background: var(--space); color: #fff; border-radius: var(--r); padding: 14px; margin-bottom: 12px; }
	.space > :not(:global(.stars)) { position: relative; }
	.space.quake { animation: quake 0.38s ease-out; }

	.arena { display: flex; align-items: center; justify-content: space-between; width: 100%; font-size: 46px; padding: 14px 14% 8px; height: 96px; background: none; border: 0; color: inherit; cursor: default; }
	.hero { position: relative; display: inline-block; animation: bob 3s ease-in-out infinite; }
	.hero.lunge { animation: lunge 0.32s ease-out; }
	.hero.power { filter: drop-shadow(0 0 10px #ffd36b); }
	.jet {
		position: absolute; top: 88%; width: 9px; height: 20px; margin-left: -4.5px;
		border-radius: 50% 50% 50% 50% / 30% 30% 70% 70%;
		background: radial-gradient(ellipse at 50% 15%, #fff 0 18%, #ffe08a 32%, #ff9d3d 58%, rgba(255, 90, 40, 0) 75%);
		filter: blur(0.4px) drop-shadow(0 0 4px rgba(255, 170, 60, 0.8));
		transform-origin: top center; animation: flame 0.16s ease-in-out infinite alternate;
	}
	.jet.l { left: 32%; }
	.jet.r { left: 68%; animation-delay: 0.08s; }
	.hero.lunge .jet { height: 30px; }

	.beam {
		position: absolute; left: calc(14% + 50px); right: calc(14% + 50px); top: 50%; height: 4px; margin-top: 4px;
		background: linear-gradient(90deg, rgba(95, 176, 255, 0), #5fb0ff 30%, #fff 60%, #ffd36b);
		border-radius: 4px; box-shadow: 0 0 12px #5fb0ff, 0 0 24px #5fb0ff;
		transform-origin: left center; animation: beam 0.3s ease-out forwards;
	}
	.beam.mega { height: 10px; margin-top: 1px; background: linear-gradient(90deg, rgba(255, 211, 107, 0), #ffd36b 25%, #fff 55%, #ff8a8a); box-shadow: 0 0 18px #ffd36b, 0 0 40px #ff8a8a; animation-duration: 0.5s; }

	.alien-wrap { position: relative; display: inline-grid; place-items: center; }
	.alien { display: inline-block; animation: bob 2.4s ease-in-out infinite reverse; }
	.alien.boss { font-size: 62px; filter: drop-shadow(0 0 10px rgba(255, 120, 120, 0.6)); }
	.alien.hit { animation: shake 0.3s linear; filter: brightness(2.2) drop-shadow(0 0 8px #fff); }
	.alien.boom { animation: explode 0.5s ease-in forwards; }
	.alien.warp { animation: warp 0.8s cubic-bezier(0.2, 1.4, 0.4, 1); }

	.dmg {
		position: absolute; top: -10px; margin-left: var(--x); font-size: 18px; font-weight: 900; color: #ffd36b;
		text-shadow: 0 2px 0 #7a2b00, 0 0 10px rgba(255, 211, 107, 0.8); animation: dmg 0.9s ease-out forwards; pointer-events: none;
	}
	.dmg.final { font-size: 28px; color: #fff; text-shadow: 0 2px 0 #b0003a, 0 0 16px #ff8a8a; }
	.shock { position: absolute; width: 20px; height: 20px; border-radius: 50%; border: 3px solid #fff; animation: shock 0.6s ease-out forwards; }

	.combo { position: absolute; left: 0; right: 0; top: 36px; text-align: center; font-weight: 900; font-size: 15px; letter-spacing: 0.12em; color: #5fb0ff; text-shadow: 0 0 10px #5fb0ff; pointer-events: none; animation: pop-in 0.35s cubic-bezier(0.2, 1.6, 0.4, 1); }
	.combo.final { color: #ffd36b; font-size: 20px; text-shadow: 0 0 14px #ffd36b, 0 2px 0 #7a4b00; }
	.banner { text-align: center; font-weight: 900; font-size: 18px; letter-spacing: 0.04em; margin: -4px 0 6px; color: #ffd36b; text-shadow: 0 0 12px rgba(255, 211, 107, 0.7); animation: pop-in 0.8s cubic-bezier(0.2, 1.5, 0.4, 1); }

	.hp { position: relative; height: 8px; background: rgba(255, 255, 255, 0.18); border-radius: 9px; overflow: hidden; margin: 6px 0 10px; }
	.hp i, .hp b { position: absolute; left: 0; top: 0; bottom: 0; border-radius: 9px; }
	.hp i { background: rgba(255, 255, 255, 0.7); transition: width 0.5s ease 0.35s; }
	.hp b { background: linear-gradient(90deg, #ff5f7e, #ff9a8a); transition: width 0.2s ease; }

	@keyframes bob { 50% { transform: translateY(-5px); } }
	@keyframes flame { from { transform: scaleY(0.75) scaleX(0.9); opacity: 0.85; } to { transform: scaleY(1.15) scaleX(1.05); opacity: 1; } }
	@keyframes lunge { 35% { transform: translateX(18px) rotate(7deg); } 100% { transform: translateX(0); } }
	@keyframes beam { 0% { transform: scaleX(0); opacity: 1; } 55% { transform: scaleX(1); opacity: 1; } 100% { transform: scaleX(1); opacity: 0; } }
	@keyframes shake { 0%, 100% { transform: translateX(0); } 25% { transform: translateX(-6px) rotate(-6deg); } 50% { transform: translateX(6px) rotate(5deg); } 75% { transform: translateX(-3px); } }
	@keyframes explode { 0% { transform: scale(1); } 30% { transform: scale(1.35) rotate(10deg); filter: brightness(3); } 100% { transform: scale(0.1) rotate(-40deg); opacity: 0; } }
	@keyframes warp { 0% { transform: scale(0) rotate(-180deg); opacity: 0; filter: blur(6px) brightness(3); } 60% { opacity: 1; filter: blur(0) brightness(1.6); } 100% { transform: scale(1) rotate(0); filter: none; } }
	@keyframes dmg { 0% { transform: translateY(0) scale(0.6); opacity: 0; } 20% { transform: translateY(-8px) scale(1.25); opacity: 1; } 100% { transform: translateY(-40px) scale(1); opacity: 0; } }
	@keyframes shock { to { transform: scale(7); opacity: 0; border-width: 1px; } }
	@keyframes pop-in { from { transform: scale(0.3); opacity: 0; } }
	@keyframes quake { 20% { transform: translate(-5px, 2px); } 40% { transform: translate(5px, -3px); } 60% { transform: translate(-3px, 2px); } 80% { transform: translate(2px, -1px); } }
</style>
