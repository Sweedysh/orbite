<script lang="ts">
	import { alienFor, isBoss } from '#lib/game.js';
	import Burst from './Burst.svelte';
	import Starfield from './Starfield.svelte';

	type Expedition = { sector: number; damage: number; hp: number; boss: boolean; icon: string; name: string };
	let { expedition, power, attack, avatar = '🧑‍🚀' }: {
		expedition: Expedition;
		power: number;
		avatar?: string;
		/** Nouvelle attaque à jouer (id qui change à chaque fois). */
		attack: { id: number; cleared: number[] } | null;
	} = $props();

	// Étapes de l'animation : idle → shot (tir) → hit (impact) → boom (alien vaincu) → warp (nouvel alien)
	let phase = $state<'idle' | 'shot' | 'hit' | 'boom' | 'warp'>('idle');
	let defeated = $state<{ icon: string; boss: boolean } | null>(null);
	let banner = $state('');
	let lastId = 0;
	let timers: ReturnType<typeof setTimeout>[] = [];

	const at = (ms: number, fn: () => void) => timers.push(setTimeout(fn, ms));

	$effect(() => {
		if (!attack || attack.id === lastId) return;
		lastId = attack.id;
		timers.forEach(clearTimeout);
		timers = [];
		const cleared = attack.cleared;
		phase = 'shot';
		defeated = cleared.length ? { icon: alienFor(cleared[0]).icon, boss: isBoss(cleared[0]) } : null;
		at(260, () => (phase = 'hit'));
		if (cleared.length) {
			const boss = cleared.some(isBoss);
			at(620, () => {
				phase = 'boom';
				banner = boss ? '🪐 Planète libérée!' : cleared.length > 1 ? `${cleared.length} secteurs libérés!` : `Secteur ${cleared[0]} libéré!`;
			});
			at(1250, () => { phase = 'warp'; defeated = null; });
			at(2300, () => { phase = 'idle'; banner = ''; });
		} else {
			at(900, () => (phase = 'idle'));
		}
		return () => timers.forEach(clearTimeout);
	});

	const hpLeft = $derived(Math.max(0, 100 - (100 * expedition.damage) / expedition.hp));
	// Pendant l'explosion, la barre de vie de l'alien vaincu est vide.
	const shownHp = $derived(defeated && phase !== 'warp' ? 0 : hpLeft);
	const shownIcon = $derived(defeated && (phase === 'shot' || phase === 'hit' || phase === 'boom') ? defeated.icon : expedition.icon);
</script>

<section class="space" aria-label="Expédition">
	<Starfield />
	<div class="row between small top">
		<span>Secteur {expedition.sector} {expedition.boss ? '· BOSS' : ''}</span>
		<span>⚡ Puissance {power}</span>
	</div>

	<div class="arena" aria-hidden="true">
		<span class="hero" class:lunge={phase === 'shot' || phase === 'hit'}>
			{avatar}<i class="jet l"></i><i class="jet r"></i>
		</span>

		{#if phase === 'shot' || phase === 'hit'}
			<span class="beam" class:fire={phase === 'shot'}></span>
		{/if}

		<span class="alien-wrap">
			{#key phase === 'warp' ? expedition.sector : 'same'}
				<span
					class="alien"
					class:boss={defeated ? defeated.boss : expedition.boss}
					class:hit={phase === 'hit'}
					class:boom={phase === 'boom'}
					class:warp={phase === 'warp'}
				>{shownIcon}</span>
			{/key}
			{#if phase === 'hit'}
				<span class="dmg">-{power}</span>
				<Burst count={10} distance={34} size={5} colors={['#ffd36b', '#ff8a8a', '#ffffff']} duration={450} />
			{/if}
			{#if phase === 'boom'}
				<span class="shock"></span>
				<Burst count={22} distance={90} size={8} colors={['#ffd36b', '#ff8a8a', '#c28bff', '#5fb0ff', '#ffffff']} duration={800} />
			{/if}
		</span>
	</div>

	{#if banner}<div class="banner" role="status">{banner}</div>{/if}

	<div class="row between small">
		<span>{expedition.name}</span>
		<span>{Math.ceil(expedition.hp - expedition.damage)} PV</span>
	</div>
	<div class="hp"><i style="width:{shownHp}%"></i><b style="width:{shownHp}%"></b></div>
	<p class="small tip">Chaque habitude complétée = une attaque. Ton astronaute n’avance que quand toi tu avances.</p>
</section>

<style>
	.space { position: relative; overflow: hidden; background: var(--space); color: #fff; border-radius: var(--r); padding: 14px; margin-bottom: 12px; }
	.space > :not(:global(.stars)) { position: relative; }
	.arena { display: flex; align-items: center; justify-content: space-between; font-size: 46px; padding: 14px 14% 8px; height: 96px; }

	.hero { position: relative; display: inline-block; animation: bob 3s ease-in-out infinite; transition: transform 0.2s; }
	.hero.lunge { animation: lunge 0.5s ease-out; }
	/* Deux jets de propulsion sous l'astronaute (l'emoji ne montre que le buste, de face). */
	.jet {
		position: absolute; top: 88%; width: 9px; height: 20px; margin-left: -4.5px;
		border-radius: 50% 50% 50% 50% / 30% 30% 70% 70%;
		background: radial-gradient(ellipse at 50% 15%, #fff 0 18%, #ffe08a 32%, #ff9d3d 58%, rgba(255, 90, 40, 0) 75%);
		filter: blur(0.4px) drop-shadow(0 0 4px rgba(255, 170, 60, 0.8));
		transform-origin: top center;
		animation: flame 0.16s ease-in-out infinite alternate;
	}
	.jet.l { left: 32%; }
	.jet.r { left: 68%; animation-delay: 0.08s; }
	.hero.lunge .jet { height: 30px; }
	.beam {
		position: absolute; left: calc(14% + 50px); right: calc(14% + 50px); top: 50%; height: 4px; margin-top: 4px;
		background: linear-gradient(90deg, rgba(95, 176, 255, 0), #5fb0ff 30%, #fff 60%, #ffd36b);
		border-radius: 4px; box-shadow: 0 0 12px #5fb0ff, 0 0 24px #5fb0ff;
		transform-origin: left center; animation: beam 0.45s ease-out forwards;
	}

	.alien-wrap { position: relative; display: inline-grid; place-items: center; }
	.alien { display: inline-block; animation: bob 2.4s ease-in-out infinite reverse; }
	.alien.boss { font-size: 62px; filter: drop-shadow(0 0 10px rgba(255, 120, 120, 0.6)); }
	.alien.hit { animation: shake 0.35s linear; filter: brightness(2.2) drop-shadow(0 0 8px #fff); }
	.alien.boom { animation: explode 0.6s ease-in forwards; }
	.alien.warp { animation: warp 0.9s cubic-bezier(0.2, 1.4, 0.4, 1); }

	.dmg {
		position: absolute; top: -10px; font-size: 20px; font-weight: 900; color: #ffd36b;
		text-shadow: 0 2px 0 #7a2b00, 0 0 10px rgba(255, 211, 107, 0.8);
		animation: dmg 0.9s ease-out forwards;
	}
	.shock { position: absolute; width: 20px; height: 20px; border-radius: 50%; border: 3px solid #fff; animation: shock 0.6s ease-out forwards; }

	.banner {
		text-align: center; font-weight: 900; font-size: 18px; letter-spacing: 0.04em; margin: -4px 0 6px;
		color: #ffd36b; text-shadow: 0 0 12px rgba(255, 211, 107, 0.7);
		animation: banner 1s cubic-bezier(0.2, 1.5, 0.4, 1);
	}

	.hp { position: relative; height: 8px; background: rgba(255, 255, 255, 0.18); border-radius: 9px; overflow: hidden; margin-top: 6px; }
	.hp i, .hp b { position: absolute; left: 0; top: 0; bottom: 0; border-radius: 9px; }
	/* Barre blanche « fantôme » qui suit en retard, comme dans les jeux de combat. */
	.hp i { background: rgba(255, 255, 255, 0.7); transition: width 0.6s ease 0.5s; }
	.hp b { background: linear-gradient(90deg, #ff5f7e, #ff9a8a); transition: width 0.3s ease 0.25s; }
	.tip { opacity: 0.75; margin: 10px 0 0; }

	@keyframes bob { 50% { transform: translateY(-5px); } }
	@keyframes flame { from { transform: scaleY(0.75) scaleX(0.9); opacity: 0.85; } to { transform: scaleY(1.15) scaleX(1.05); opacity: 1; } }
	@keyframes lunge { 30% { transform: translateX(22px) rotate(8deg); } 100% { transform: translateX(0); } }
	@keyframes beam { 0% { transform: scaleX(0); opacity: 1; } 55% { transform: scaleX(1); opacity: 1; } 100% { transform: scaleX(1); opacity: 0; } }
	@keyframes shake {
		0%, 100% { transform: translateX(0); }
		20% { transform: translateX(-6px) rotate(-6deg); }
		40% { transform: translateX(6px) rotate(5deg); }
		60% { transform: translateX(-4px); }
		80% { transform: translateX(3px); }
	}
	@keyframes explode { 0% { transform: scale(1); } 30% { transform: scale(1.35) rotate(10deg); filter: brightness(3); } 100% { transform: scale(0.1) rotate(-40deg); opacity: 0; } }
	@keyframes warp {
		0% { transform: scale(0) rotate(-180deg); opacity: 0; filter: blur(6px) brightness(3); }
		60% { opacity: 1; filter: blur(0) brightness(1.6); }
		100% { transform: scale(1) rotate(0); filter: none; }
	}
	@keyframes dmg { 0% { transform: translateY(0) scale(0.6); opacity: 0; } 20% { transform: translateY(-8px) scale(1.25); opacity: 1; } 100% { transform: translateY(-38px) scale(1); opacity: 0; } }
	@keyframes shock { to { transform: scale(7); opacity: 0; border-width: 1px; } }
	@keyframes banner { from { transform: scale(0.4); opacity: 0; } }
</style>
