<script lang="ts">
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import { TIER_INFO, RARITY_INFO, SLOT_INFO } from '#lib/game.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	// Ce qui s'affiche après une action (récompense, capsule…) ; on le ferme d'un tap.
	let shown = $state<typeof form>(null);
	$effect(() => { shown = form; });
	const reward = $derived(shown?.kind === 'check' ? shown.reward : null);
	const capsule = $derived(shown?.kind === 'capsule' ? shown.capsule : null);
	$effect(() => {
		// Les petites récompenses disparaissent seules ; les grandes attendent un tap.
		if (reward && !reward.levelUp && !reward.achievements.length) {
			const t = setTimeout(() => (shown = null), 2600);
			return () => clearTimeout(t);
		}
	});

	let craving = $state<(typeof data.habits)[number] | null>(null);
	let breath = $state(0);
	function startBreath() {
		breath = 60;
		const t = setInterval(() => { if (--breath <= 0) clearInterval(t); }, 1000);
	}

	const scheduled = $derived(data.habits.filter((h) => h.kind === 'build' && h.scheduled));
	const offToday = $derived(data.habits.filter((h) => h.kind === 'build' && !h.scheduled));
	const quits = $derived(data.habits.filter((h) => h.kind === 'quit'));
	const dateLabel = $derived(
		new Date(data.today + 'T12:00:00').toLocaleDateString('fr-CA', { weekday: 'long', day: 'numeric', month: 'long' })
	);
	const hpLeft = $derived(Math.max(0, 100 - (100 * data.expedition.damage) / data.expedition.hp));

	function since(iso: string | null) {
		if (!iso) return '';
		const ms = Date.now() - new Date(iso).getTime();
		const d = Math.floor(ms / 86400000);
		const h = Math.floor((ms % 86400000) / 3600000);
		return d > 0 ? `${d} j ${h} h` : `${h} h`;
	}
	const tierNext = $derived.by(() => {
		const t = data.capsule.today;
		if (!t.total) return '';
		if (t.tier === 'or') return 'Capsule or assurée 🥇';
		const forSilver = Math.ceil(t.total / 2) - t.done;
		if (t.tier !== 'argent' && forSilver > 0 && t.done > 0) return `Encore ${forSilver} pour l’argent 🥈`;
		if (t.done === 0) return 'Complète une habitude pour gagner une capsule';
		return `Encore ${t.total - t.done} pour l’or 🥇`;
	});
</script>

<header class="row between top">
	<div>
		<div class="mut small date">{dateLabel}</div>
		<h1>Salut {data.name} 👋</h1>
	</div>
	<a class="dust" href="/hangar" title="Poussière d’étoile">✨ {data.stardust}</a>
</header>

{#if page.url.searchParams.has('bienvenue')}
	<div class="card intro">
		<b>Comment ça marche 🧑‍🚀</b>
		<ol class="small">
			<li>Chaque habitude cochée = <b>de l’XP</b> et <b>une attaque</b> de ton astronaute.</li>
			<li>Chaque jour, tu gagnes une <b>capsule</b> avec de l’équipement. Fais tout pour l’or.</li>
			<li>Rien n’avance si tu n’agis pas dans la vraie vie. Coche, puis ferme l’app 😉</li>
		</ol>
	</div>
{/if}

<section class="card level">
	<div class="row between small"><b>Niveau {data.level} · {data.title}</b><span class="mut">{data.xpInto} / {data.xpNeed} XP</span></div>
	<div class="bar"><i style="width:{(100 * data.xpInto) / data.xpNeed}%"></i></div>
</section>

<section class="space" aria-label="Expédition">
	<div class="row between small">
		<span>Secteur {data.expedition.sector} {data.expedition.boss ? '· BOSS' : ''}</span>
		<span>⚡ Puissance {data.power}</span>
	</div>
	<div class="arena" aria-hidden="true">
		<span class="hero">🧑‍🚀</span>
		<span class="vs">✦</span>
		<span class="alien" class:boss={data.expedition.boss}>{data.expedition.icon}</span>
	</div>
	<div class="row between small"><span>{data.expedition.name}</span><span>{Math.ceil(data.expedition.hp - data.expedition.damage)} PV</span></div>
	<div class="hp"><i style="width:{hpLeft}%"></i></div>
	<p class="small tip">Chaque habitude complétée = une attaque. Ton astronaute n’avance que quand toi tu avances.</p>
</section>

{#if data.capsule.claimable}
	<form method="POST" action="?/capsule" use:enhance class="capsule ready">
		<span class="big" aria-hidden="true">{TIER_INFO[data.capsule.claimable.tier].icon}</span>
		<div>
			<b>{TIER_INFO[data.capsule.claimable.tier].label} à ouvrir</b>
			<div class="small mut">{data.capsule.claimable.day === data.today ? 'Journée parfaite!' : 'Gagnée hier'}</div>
		</div>
		<button class="btn">Ouvrir</button>
	</form>
{:else if data.capsule.today.total}
	<div class="capsule">
		<span class="big" aria-hidden="true">🎁</span>
		<div>
			<b>Capsule du jour : {data.capsule.today.tier ? TIER_INFO[data.capsule.today.tier].label.replace('Capsule ', '') : 'aucune'}</b>
			<div class="small mut">{data.capsule.today.claimed ? 'Déjà ouverte. À demain!' : tierNext}</div>
		</div>
	</div>
{/if}

{#each quits as h (h.id)}
	<section class="quit">
		<div class="small mut">{h.icon} {h.name.replace('Journée ', '')} depuis</div>
		<div class="timer">{since(h.quitSince)}</div>
		<div class="row between small stats">
			<span>💰 <b>{h.saved} $</b> économisés</span>
			<span>🔥 <b>{h.streak}</b> jour{h.streak > 1 ? 's' : ''}</span>
		</div>
		<div class="row actions">
			<form method="POST" action={h.doneToday ? '?/minus' : '?/plus'} use:enhance>
				<input type="hidden" name="id" value={h.id} />
				<button class="chip" class:on={h.doneToday}>{h.doneToday ? '✓ Journée réussie' : `Aujourd’hui, j’ai tenu (+${h.xpNext} XP)`}</button>
			</form>
			<button class="chip" onclick={() => (craving = h)}>😤 J’ai une envie</button>
			<form method="POST" action="?/relapse" use:enhance={({ cancel }) => { if (!confirm('Pas grave, ça arrive. On remet le chrono à zéro? Ton XP, ton équipement et ton record restent.')) cancel(); }}>
				<input type="hidden" name="id" value={h.id} />
				<button class="chip">J’ai rechuté</button>
			</form>
		</div>
	</section>
{/each}

<div class="row between section-title">
	<h2>À faire aujourd’hui</h2>
	<span class="mut small">{scheduled.filter((h) => h.doneToday).length} / {scheduled.length}</span>
</div>

{#each scheduled as h (h.id)}
	<div class="habit" class:done={h.doneToday}>
		<span class="ico" aria-hidden="true">{h.icon}</span>
		<div class="info">
			<b>{h.name}</b>
			<div class="small">
				{#if h.target > 1}<span class="mut">{h.todayCount} / {h.target} {h.unit ?? ''}</span> ·{/if}
				<span class="xp">+{h.xpNext} XP</span>
				{#if h.streak}<span> · 🔥 {h.streak}</span>{/if}
			</div>
		</div>
		{#if h.target > 1 && h.todayCount > 0}
			<form method="POST" action="?/minus" use:enhance>
				<input type="hidden" name="id" value={h.id} />
				<button class="check small-btn" aria-label="Retirer un">−</button>
			</form>
		{/if}
		<form method="POST" action={h.doneToday ? '?/minus' : '?/plus'} use:enhance>
			<input type="hidden" name="id" value={h.id} />
			<button class="check" class:on={h.doneToday} aria-label={h.doneToday ? `Annuler ${h.name}` : `Compléter ${h.name}`}>
				{h.doneToday ? '✓' : h.target > 1 ? '+1' : ''}
			</button>
		</form>
	</div>
{:else}
	{#if !quits.length}<p class="mut">Rien de prévu aujourd’hui. <a href="/ajouter">Ajouter une habitude</a></p>{/if}
{/each}

{#if offToday.length}
	<details class="off">
		<summary class="mut small">Pas prévu aujourd’hui ({offToday.length})</summary>
		{#each offToday as h (h.id)}<div class="habit muted"><span class="ico">{h.icon}</span><b>{h.name}</b></div>{/each}
	</details>
{/if}

<!-- Récompense après une habitude -->
{#if reward}
	{#if reward.levelUp}
		<button class="overlay" onclick={() => (shown = null)}>
			<div class="confetti" aria-hidden="true">🎉✨🎊</div>
			<div class="kicker">NIVEAU SUPÉRIEUR</div>
			<div class="lvl">{reward.levelUp.level}</div>
			<div class="ttl">{reward.levelUp.title}</div>
			{#each reward.achievements as a (a.code)}<p>Succès débloqué : {a.icon} {a.label}</p>{/each}
			<span class="btn">Continuer</span>
		</button>
	{:else}
		<button class="toast" onclick={() => (shown = null)} aria-live="polite">
			<b>+{reward.xp} XP</b>
			{#if reward.mission}· 💥 attaque!{/if}
			{#if reward.mission?.cleared.length}· 🌟 secteur{reward.mission.cleared.length > 1 ? 's' : ''} {reward.mission.cleared.join(', ')} libéré{reward.mission.cleared.length > 1 ? 's' : ''}{/if}
			{#if reward.mission?.stardust}· ✨ +{reward.mission.stardust}{/if}
			{#if reward.perfect}<div>💯 Journée parfaite! Capsule or à ouvrir.</div>{/if}
			{#each reward.achievements as a (a.code)}<div>🏆 Succès : {a.icon} {a.label}</div>{/each}
		</button>
	{/if}
{/if}

<!-- Ouverture de capsule -->
{#if capsule}
	<button class="overlay" onclick={() => (shown = null)}>
		<div class="kicker">{TIER_INFO[capsule.tier].label.toUpperCase()}</div>
		<div class="item-ico" aria-hidden="true">{SLOT_INFO[capsule.item.slot].icon}</div>
		<div class="ttl rarity-{capsule.item.rarity}">{capsule.item.name}</div>
		<p>{RARITY_INFO[capsule.item.rarity].label} · ⚡ {capsule.item.power} · ✨ +{capsule.stardust}</p>
		<p class="small">{capsule.item.equipped ? (capsule.replaced ? `Équipé automatiquement (remplace « ${capsule.replaced} »)` : 'Équipé automatiquement') : 'Moins bon que ton équipement actuel : rangé au hangar.'}</p>
		{#each capsule.achievements as a (a.code)}<p>🏆 Succès : {a.icon} {a.label}</p>{/each}
		<span class="btn">Continuer</span>
	</button>
{/if}

<!-- Moment difficile -->
{#if craving}
	<div class="overlay soft" role="dialog" aria-modal="true" aria-label="J’ai une envie">
		<div class="kicker">TU PEUX LE FAIRE</div>
		<p>Une envie dure en général <b>3 à 5 minutes</b>. Elle va passer.</p>
		{#if craving.reasons.length}
			<p>Tu le fais pour :</p>
			<ul class="reasons">{#each craving.reasons as r (r)}<li>{r}</li>{/each}</ul>
		{/if}
		<p>Déjà <b>{craving.saved} $</b> économisés et <b>{craving.cleanDays}</b> journée{craving.cleanDays > 1 ? 's' : ''} réussie{craving.cleanDays > 1 ? 's' : ''}.</p>
		{#if breath > 0}
			<div class="breath" aria-live="polite"><span class="circle"></span><b>{breath % 8 < 4 ? 'Inspire…' : 'Expire…'}</b> <span class="mut">{breath} s</span></div>
		{:else}
			<button class="btn" onclick={startBreath}>🫁 Respirer 1 minute avec moi</button>
		{/if}
		<button class="btn ghost light" onclick={() => { craving = null; breath = 0; }}>Ça va mieux</button>
	</div>
{/if}

<style>
	.top { margin-bottom: 14px; }
	.date { text-transform: capitalize; }
	h1 { font-size: 22px; }
	h2 { font-size: 17px; }
	.dust { text-decoration: none; font-weight: 800; background: var(--card); border: 1px solid var(--line); padding: 6px 12px; border-radius: 999px; }
	.intro { margin-bottom: 12px; }
	.intro ol { margin: 8px 0 0; padding-left: 20px; line-height: 1.6; }
	.level { margin-bottom: 12px; }
	.level .bar { margin-top: 8px; }

	.space { background: var(--space); color: #fff; border-radius: var(--r); padding: 14px; margin-bottom: 12px; }
	.arena { display: flex; align-items: center; justify-content: space-around; font-size: 46px; padding: 10px 0 6px; }
	.hero { animation: bob 3s ease-in-out infinite; }
	.alien { animation: bob 2.4s ease-in-out infinite reverse; }
	.alien.boss { font-size: 62px; }
	.vs { font-size: 18px; opacity: 0.6; }
	.hp { height: 8px; background: rgba(255, 255, 255, 0.2); border-radius: 9px; overflow: hidden; margin-top: 6px; }
	.hp i { display: block; height: 100%; background: #ff8a8a; transition: width 0.6s; }
	.tip { opacity: 0.75; margin: 10px 0 0; }
	@keyframes bob { 50% { transform: translateY(-5px); } }

	.capsule { display: flex; align-items: center; gap: 12px; background: var(--card); border: 1px solid var(--line); border-radius: var(--r); padding: 12px 14px; margin-bottom: 12px; }
	.capsule .big { font-size: 34px; }
	.capsule.ready { border: 2px solid var(--warn); animation: glow 2s ease-in-out infinite; }
	.capsule.ready .btn { width: auto; margin-left: auto; padding: 10px 16px; }
	@keyframes glow { 50% { box-shadow: 0 0 0 5px color-mix(in srgb, var(--warn) 25%, transparent); } }

	.quit { background: linear-gradient(135deg, color-mix(in srgb, var(--ok) 22%, var(--card)), var(--card)); border: 1px solid var(--line); border-radius: var(--r); padding: 16px; margin-bottom: 12px; }
	.timer { font-size: 36px; font-weight: 900; margin: 2px 0; }
	.stats { margin: 6px 0 10px; }
	.actions { flex-wrap: wrap; gap: 0; }
	.actions form { display: contents; }

	.section-title { margin: 18px 0 10px; }
	.habit { display: flex; align-items: center; gap: 12px; background: var(--card); border: 1px solid var(--line); border-radius: var(--r); padding: 12px; margin-bottom: 10px; transition: opacity 0.3s; }
	.habit.done { opacity: 0.7; }
	.habit.muted { opacity: 0.55; }
	.habit .info { flex: 1; min-width: 0; }
	.ico { width: 44px; height: 44px; flex: none; border-radius: 13px; display: grid; place-items: center; font-size: 22px; background: color-mix(in srgb, var(--acc) 14%, transparent); }
	.xp { color: var(--ok); font-weight: 800; }
	.check { width: 42px; height: 42px; border-radius: 50%; border: 2.5px solid var(--line); background: var(--card); font-weight: 900; font-size: 16px; }
	.check.on { background: var(--ok); border-color: var(--ok); color: #fff; }
	.small-btn { width: 32px; height: 32px; font-size: 14px; }
	.off summary { cursor: pointer; margin: 8px 0; }

	.toast { position: fixed; left: 50%; bottom: 96px; transform: translateX(-50%); width: min(92vw, 520px); background: var(--txt); color: var(--bg); border: 0; border-radius: 16px; padding: 12px 16px; text-align: left; font-size: 14px; line-height: 1.5; box-shadow: 0 10px 30px rgba(0, 0, 0, 0.25); animation: up 0.3s ease-out; z-index: 20; }
	@keyframes up { from { transform: translate(-50%, 20px); opacity: 0; } }
	.overlay { position: fixed; inset: 0; z-index: 30; border: 0; background: rgba(30, 24, 48, 0.9); color: #fff; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 30px; gap: 4px; }
	.overlay .btn { max-width: 320px; margin-top: 14px; }
	.overlay.soft { background: rgba(30, 24, 48, 0.95); }
	.overlay .light { color: #fff; border-color: rgba(255, 255, 255, 0.3); margin-top: 8px; }
	.kicker { font-weight: 800; letter-spacing: 0.2em; font-size: 13px; opacity: 0.85; }
	.lvl { font-size: 96px; font-weight: 900; line-height: 1; background: linear-gradient(var(--warn), var(--acc)); -webkit-background-clip: text; background-clip: text; color: transparent; }
	.ttl { font-size: 22px; font-weight: 900; }
	.confetti { font-size: 32px; letter-spacing: 10px; }
	.item-ico { font-size: 80px; margin: 10px 0; animation: pop 0.5s ease-out; }
	@keyframes pop { from { transform: scale(0.3) rotate(-20deg); opacity: 0; } }
	.reasons { list-style: none; padding: 0; margin: 4px 0 10px; font-weight: 800; font-size: 18px; line-height: 1.6; }
	.breath { display: flex; align-items: center; gap: 12px; margin: 14px 0; font-size: 18px; }
	.circle { width: 40px; height: 40px; border-radius: 50%; background: var(--ok); animation: breathe 8s ease-in-out infinite; }
	@keyframes breathe { 0%, 100% { transform: scale(0.6); } 50% { transform: scale(1.2); } }
	@media (prefers-reduced-motion: reduce) {
		.hero, .alien, .capsule.ready, .circle, .item-ico, .toast { animation: none; }
	}
</style>
