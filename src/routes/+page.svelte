<script lang="ts">
	import { untrack } from 'svelte';
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import { TIER_INFO, RARITY_INFO } from '#lib/game.js';
	import Arena from '#lib/components/Arena.svelte';
	import Burst from '#lib/components/Burst.svelte';
	import Alien from '#lib/components/Alien.svelte';
	import GearIcon from '#lib/components/GearIcon.svelte';
	import Confetti from '#lib/components/Confetti.svelte';
	import AchievementPop from '#lib/components/AchievementPop.svelte';
	import { Tween } from 'svelte/motion';
	import { play } from '#lib/sound.js';
	import { cubicOut } from 'svelte/easing';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	// Ce qui s'affiche après une action (récompense, capsule…) ; on le ferme d'un tap.
	let shown = $state<typeof form>(null);
	// Chaque nouvelle réponse reçoit un numéro : ça relance les animations même si le contenu se ressemble.
	let actionId = $state(0);
	$effect(() => {
		shown = form;
		// untrack : sinon l'effet relit actionId qu'il vient d'écrire et boucle à l'infini.
		if (form) untrack(() => actionId++);
		// Les succès s'affichent un par un, après les autres grandes animations.
		const got =
			form?.kind === 'check' ? form.reward?.achievements
			: form?.kind === 'capsule' ? form.capsule.achievements
			: form?.kind === 'attack' ? form.attack.achievements
			: form?.kind === 'boss' ? form.boss.achievements
			: null;
		if (got?.length) untrack(() => (achQueue = [...achQueue, ...got]));
	});
	// Les grandes fenêtres (niveau, succès) attendent la fin du combat et de « Journée parfaite ».
	let hold = $state(false);
	$effect(() => {
		// Durée de la rafale : on attend qu'elle soit finie avant d'afficher les succès.
		let ms = 0;
		if (form?.kind === 'attack') ms = form.attack.hits.reduce((t, h) => t + (h.cleared.length ? 1300 : h.final ? 600 : 340), 700);
		else if (form?.kind === 'check' && form.reward?.perfect) ms = 2500;
		if (!ms) return;
		hold = true;
		const t = setTimeout(() => (hold = false), ms);
		return () => clearTimeout(t);
	});
	type Ach = { code: string; icon: string; label: string; hint: string };
	let achQueue = $state<Ach[]>([]);

	// Poussière d'étoile qui défile jusqu'à sa nouvelle valeur, avec un « +N » qui s'envole.
	const dust = new Tween(untrack(() => data.stardust), { duration: 900, easing: cubicOut });
	let dustGain = $state<{ n: number; id: number } | null>(null);
	let lastDust: number | null = untrack(() => data.stardust);
	$effect(() => {
		const v = data.stardust;
		untrack(() => {
			if (lastDust === null) dust.set(v, { duration: 0 });
			else if (v !== lastDust) {
				if (v > lastDust) dustGain = { n: v - lastDust, id: Date.now() };
				dust.set(v);
			}
			lastDust = v;
		});
	});
	const reward = $derived(shown?.kind === 'check' ? shown.reward : null);
	const devMessage = $derived(shown?.kind === 'dev' ? shown.message : null);
	// Fenêtre « objet obtenu » : capsule du jour, palier de série ou boss de la semaine.
	const capsule = $derived.by(() => {
		if (shown?.kind === 'capsule') {
			const c = shown.capsule;
			return { ...c, kicker: TIER_INFO[c.tier].label.toUpperCase(), pod: TIER_INFO[c.tier].icon, extra: '' };
		}
		if (shown?.kind === 'check' && shown.reward?.milestone) {
			const m = shown.reward.milestone;
			return { ...m, kicker: `PALIER : ${m.label.toUpperCase()}`, pod: '🏅', extra: `🔥 ${m.days} jours d’affilée : « ${m.habit} »` };
		}
		if (shown?.kind === 'boss') {
			const b = shown.boss;
			return { ...b, kicker: 'BOSS DE LA SEMAINE VAINCU', pod: b.icon, extra: `${b.boss} est tombé!` };
		}
		return null;
	});
	const attack = $derived(
		form?.kind === 'attack' ? { id: actionId, hits: form.attack.hits, startHp: form.attack.startHp, startDamage: form.attack.startDamage } : null
	);
	// Son de montée de niveau quand la fenêtre apparaît.
	$effect(() => {
		if (reward?.levelUp && !hold) play('levelup');
	});
	const taskError = $derived(form?.kind === 'taskError' ? form.error : null);

	// Effet sur le bouton coché : petite explosion + « +XP » qui s'envole.
	let pops = $state<Record<number, number>>({});
	let popXp = $state<Record<number, number>>({});
	const onCheck = (id: number, xp: number) => () => {
		play('pop');
		pops[id] = (pops[id] ?? 0) + 1;
		popXp[id] = xp;
	};

	// Capsule : elle tremble, s'ouvre dans un éclair, puis l'objet apparaît. Un tap passe à la suite.
	let capsuleStage = $state<'shake' | 'flash' | 'reveal'>('reveal');
	$effect(() => {
		if (!capsule) return;
		capsuleStage = 'shake';
		play('shake');
		const t1 = setTimeout(() => (capsuleStage = 'flash'), 1100);
		const t2 = setTimeout(() => { capsuleStage = 'reveal'; play('reveal'); }, 1400);
		return () => { clearTimeout(t1); clearTimeout(t2); };
	});
	function tapCapsule() {
		if (capsuleStage !== 'reveal') capsuleStage = 'reveal';
		else shown = null;
	}
	$effect(() => {
		// Les petites récompenses disparaissent seules ; les grandes attendent un tap.
		if ((reward && !reward.levelUp && !reward.milestone) || devMessage) {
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

	const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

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
	<h1 class="date">{dateLabel}</h1>
	<a class="dust" href="/hangar" title="Poussière d’étoile">
		<span class="twinkle">✨</span> {Math.round(dust.current)}
		{#key dustGain?.id}{#if dustGain}<span class="dust-fly">+{dustGain.n}</span>{/if}{/key}
	</a>
</header>

{#if page.url.searchParams.has('recupere')}
	<div class="card intro"><b>Mot de passe changé ✓</b><p class="small mut">Tes autres appareils ont été déconnectés. Il te reste {data.codesLeft} code{data.codesLeft > 1 ? 's' : ''} de récupération.{#if data.codesLeft <= 2} <a href="/codes">En générer de nouveaux</a>{/if}</p></div>
{:else if data.codesLeft === 0}
	<a class="card intro codes-banner" href="/codes">
		<b>🔑 Protège ton compte</b>
		<span class="small mut">Génère tes codes de récupération : ils te permettront de retrouver ton compte si tu oublies ton mot de passe.</span>
	</a>
{/if}

{#if page.url.searchParams.has('bon-retour')}
	<div class="card intro"><b>Content de te revoir 🧑‍🚀</b><p class="small mut">Ton compte est réactivé. Ton astronaute t’attendait.</p></div>
{/if}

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
	<div class="bar xpbar">
		<i style="width:{(100 * data.xpInto) / data.xpNeed}%">
			{#key data.xpInto}<span class="shine"></span>{/key}
		</i>
	</div>
</section>

<Arena expedition={data.expedition} power={data.power} {attack} avatar={data.avatar}>
	<form method="POST" action="?/attack" use:enhance class="attack-row">
		{#key data.charges}
			<button class="attack-btn" class:charged={data.charges > 0} disabled={!data.charges}>
				{#if data.charges}
					<span class="bolts" aria-hidden="true">{'⚡'.repeat(Math.min(data.charges, 5))}{data.charges > 5 ? `+${data.charges - 5}` : ''}</span>
					Attaquer ({data.charges} charge{data.charges > 1 ? 's' : ''})
				{:else}
					Complète une habitude pour charger ⚡
				{/if}
			</button>
		{/key}
	</form>
</Arena>

<section class="boss-card" class:won={data.boss.defeated}>
	<span class="boss-ico"><Alien seed={Number(data.boss.week.replaceAll('-', '')) % 99991} boss size={58} label={data.boss.name} /></span>
	<div class="boss-info">
		<b>{data.boss.name}</b>
		<div class="small mut">
			Boss de la semaine · {data.boss.hits}/{data.boss.target} habitudes
			{#if !data.boss.defeated}· {data.boss.daysLeft ? `${data.boss.daysLeft} j restant${data.boss.daysLeft > 1 ? 's' : ''}` : 'dernier jour!'}{/if}
		</div>
		<div class="bar boss-bar"><i style="width:{(100 * data.boss.hits) / data.boss.target}%"></i></div>
	</div>
	{#if data.boss.defeated && !data.boss.claimed}
		<form method="POST" action="?/bossClaim" use:enhance><button class="btn claim">Butin!</button></form>
	{:else if data.boss.claimed}
		<span class="won-tag">✓ Vaincu</span>
	{/if}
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
		<div class="small mut">{h.icon} {cap(h.name.replace('Journée ', ''))} depuis</div>
		<div class="timer">{since(h.quitSince)}</div>
		<div class="row between small stats">
			<span>💰 <b>{h.saved} $</b> économisés</span>
			<span><span class="flame">🔥</span> <b>{h.streak}</b> jour{h.streak > 1 ? 's' : ''}</span>
		</div>
		<div class="row actions">
			<form method="POST" action={h.doneToday ? '?/minus' : '?/plus'} use:enhance={h.doneToday ? undefined : onCheck(h.id, h.xpNext)} class="check-wrap">
				{#key pops[h.id]}{#if pops[h.id]}<Burst count={16} distance={60} size={6} />{/if}{/key}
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
	<h2>À faire aujourd’hui <span class="mut small">{scheduled.filter((h) => h.doneToday).length} / {scheduled.length}</span></h2>
	<a class="chip add" href="/ajouter">＋ Ajouter</a>
</div>

{#each scheduled as h, i (h.id)}
	<div class="habit" class:done={h.doneToday} style="--i:{i}">
		<span class="ico" aria-hidden="true">{h.icon}</span>
		<div class="info">
			<b>{h.name}</b>
			<div class="small">
				{#if h.target > 1}<span class="mut">{h.todayCount} / {h.target} {h.unit ?? ''}</span> ·{/if}
				<span class="xp">+{h.xpNext} XP</span>
				{#if h.streak}<span> · <span class="flame">🔥</span> {h.streak}</span>{/if}
			</div>
		</div>
		{#if h.target > 1 && h.todayCount > 0}
			<form method="POST" action="?/minus" use:enhance>
				<input type="hidden" name="id" value={h.id} />
				<button class="check small-btn" aria-label="Retirer un">−</button>
			</form>
		{/if}
		<form method="POST" action={h.doneToday ? '?/minus' : '?/plus'} use:enhance={h.doneToday || h.todayCount + 1 < h.target ? undefined : onCheck(h.id, h.xpNext)} class="check-wrap">
			{#key pops[h.id]}
				{#if pops[h.id]}
					<Burst count={12} distance={38} size={6} />
					<span class="xp-fly">+{popXp[h.id]} XP</span>
				{/if}
			{/key}
			<input type="hidden" name="id" value={h.id} />
			<button class="check" class:on={h.doneToday} aria-label={h.doneToday ? `Annuler ${h.name}` : `Compléter ${h.name}`}>
				{h.doneToday ? '✓' : h.target > 1 ? '+1' : ''}
			</button>
		</form>
	</div>
{:else}
	{#if !quits.length}<p class="mut">Rien de prévu aujourd’hui. <a href="/ajouter">Ajouter une habitude</a></p>{/if}
{/each}

<div class="row between section-title">
	<h2>Tâches <span class="mut small">+15 XP · ⚡ chacune</span></h2>
</div>
{#each data.tasks as t, i (t.id)}
	<div class="task" class:done={t.done_day} style="--i:{i}">
		<form method="POST" action="?/taskDone" use:enhance={t.done_day ? undefined : onCheck(-t.id, 15)} class="check-wrap">
			{#key pops[-t.id]}{#if pops[-t.id]}<Burst count={10} distance={30} size={5} /><span class="xp-fly">+15 XP</span>{/if}{/key}
			<input type="hidden" name="id" value={t.id} />
			<button class="tick" class:on={!!t.done_day} disabled={!!t.done_day} aria-label={t.done_day ? `${t.title} : terminée` : `Terminer ${t.title}`}>{t.done_day ? '✓' : ''}</button>
		</form>
		<span class="task-title">{t.title}</span>
		{#if !t.done_day}
			<form method="POST" action="?/taskDelete" use:enhance><input type="hidden" name="id" value={t.id} /><button class="del" aria-label="Supprimer {t.title}">✕</button></form>
		{/if}
	</div>
{/each}
<form method="POST" action="?/taskAdd" class="task-add" use:enhance={() => async ({ update, formElement, result }) => { await update({ reset: false }); if (result.type === 'success') formElement.reset(); }}>
	<input name="title" maxlength="120" placeholder="Nouvelle tâche (ex. : prendre rendez-vous)" aria-label="Nouvelle tâche" required />
	<button class="btn" aria-label="Ajouter la tâche">＋</button>
</form>
{#if taskError}<p class="error small">{taskError}</p>{/if}

{#if offToday.length}
	<details class="off">
		<summary class="mut small">Pas prévu aujourd’hui ({offToday.length})</summary>
		{#each offToday as h (h.id)}<div class="habit muted"><span class="ico">{h.icon}</span><b>{h.name}</b></div>{/each}
	</details>
{/if}

<!-- Récompense après une habitude -->
{#if reward}
	{#if reward.levelUp && hold}
		<!-- attend la fin du combat -->
	{:else if reward.levelUp}
		<Confetti />
		<button class="overlay levelup" onclick={() => (shown = null)}>
			<span class="rays" aria-hidden="true"></span>
			<div class="kicker">NIVEAU SUPÉRIEUR</div>
			<div class="lvl-wrap"><div class="lvl">{reward.levelUp.level}</div><Burst count={24} distance={110} size={8} duration={900} /></div>
			<div class="ttl">{reward.levelUp.title}</div>
			<span class="btn">Continuer</span>
		</button>
	{:else}
		<button class="toast" onclick={() => (shown = null)} aria-live="polite">
			<b>+{reward.xp} XP</b>
			{#if reward.charge}· ⚡ +1 charge d’attaque{/if}
			{#if reward.perfect}<div>💯 Journée parfaite! Capsule or à ouvrir.</div>{/if}
		</button>
		{#if reward.perfect}
			<Confetti count={40} />
			<div class="perfect" aria-hidden="true"><span>💯</span> Journée parfaite!</div>
		{/if}
	{/if}
{/if}

<!-- Ouverture de capsule -->
{#if capsule}
	{#if capsuleStage === 'reveal' && (capsule.item.rarity === 'epique' || capsule.item.rarity === 'legendaire')}<Confetti count={capsule.item.rarity === 'legendaire' ? 70 : 36} />{/if}
	<button class="overlay capsule-open rarity-bg-{capsule.item.rarity}" onclick={tapCapsule}>
		<div class="kicker">{capsule.kicker}</div>
		{#if capsuleStage === 'shake'}
			<div class="pod shake" aria-hidden="true">{capsule.pod}</div>
			<p class="small mut-light">Ouverture…</p>
		{:else if capsuleStage === 'flash'}
			<div class="pod" aria-hidden="true">{capsule.pod}<span class="flash"></span></div>
		{:else}
			<div class="reveal">
				<span class="rays rarity-rays" aria-hidden="true"></span>
				<div class="item-ico"><GearIcon slot={capsule.item.slot} rarity={capsule.item.rarity} size={104} /></div>
				<Burst count={20} distance={100} size={7} duration={900} colors={['var(--glow)', '#ffffff']} />
			</div>
			{#if capsule.extra}<p class="extra">{capsule.extra}</p>{/if}
			<div class="ttl rarity-{capsule.item.rarity} item-name">{capsule.item.name}</div>
			<p>{RARITY_INFO[capsule.item.rarity].label} · ⚡ {capsule.item.power} · ✨ +{capsule.stardust}</p>
			<p class="small">{capsule.item.equipped ? (capsule.replaced ? `Équipé automatiquement (remplace « ${capsule.replaced} »)` : 'Équipé automatiquement') : 'Moins bon que ton équipement actuel : rangé au hangar.'}</p>
			<span class="btn">Continuer</span>
		{/if}
	</button>
{/if}

<!-- Succès débloqués : après la montée de niveau ou la capsule -->
{#if achQueue.length && !hold && !reward?.levelUp && !capsule}
	<AchievementPop item={achQueue[0]} remaining={achQueue.length - 1} onnext={() => (achQueue = achQueue.slice(1))} />
{/if}

{#if devMessage}<div class="toast" role="status">{devMessage}</div>{/if}

{#if data.devTools}
	<details class="devtools">
		<summary>🧪 Outils de test</summary>
		<p class="small mut">Visibles seulement sur le serveur de test.</p>
		<div class="dev-row">
			<form method="POST" action="?/devResetDay" use:enhance><button class="chip">🔄 Recommencer la journée</button></form>
			<form method="POST" action="?/devResetAchievements" use:enhance><button class="chip">🏆 Remettre les succès à zéro</button></form>
			<form method="POST" action="?/devXp" use:enhance><button class="chip">⚡ +100 XP</button></form>
			<form method="POST" action="?/devStreak" use:enhance><button class="chip">🔥 Série de 6 jours</button></form>
			<form method="POST" action="?/devWinWeek" use:enhance><button class="chip">🐲 Remplir la semaine</button></form>
		</div>
		<p class="small mut danger-title">Tout remettre à zéro</p>
		<div class="dev-row">
			<form method="POST" action="?/devResetAll" use:enhance={({ cancel }) => { if (!confirm('Effacer toute ta progression (niveau, XP, secteur, équipement, capsules, succès, séries)? Tes habitudes restent.')) cancel(); }}>
				<button class="chip danger">💥 Toute la progression</button>
			</form>
			<form method="POST" action="?/devResetAll" use:enhance={({ cancel }) => { if (!confirm('Tout effacer, habitudes comprises, et refaire l’accueil comme un nouveau compte?')) cancel(); }}>
				<input type="hidden" name="habits" value="1" />
				<button class="chip danger">🆕 Tout, habitudes comprises</button>
			</form>
		</div>
	</details>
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
	h1.date { font-size: 20px; }
	h2 { font-size: 17px; }
	.dust { text-decoration: none; font-weight: 800; background: var(--card); border: 1px solid var(--line); padding: 6px 12px; border-radius: 999px; }
	.intro { margin-bottom: 12px; }
	.intro ol { margin: 8px 0 0; padding-left: 20px; line-height: 1.6; }
	.level { margin-bottom: 12px; }
	.level .bar { margin-top: 8px; }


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
	.section-title .chip.add { margin: 0; text-decoration: none; padding: 7px 13px; font-weight: 800; color: var(--acc); border-color: color-mix(in srgb, var(--acc) 50%, var(--line)); }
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
	.item-ico { font-size: 80px; margin: 10px 0; }
	.reasons { list-style: none; padding: 0; margin: 4px 0 10px; font-weight: 800; font-size: 18px; line-height: 1.6; }
	.breath { display: flex; align-items: center; gap: 12px; margin: 14px 0; font-size: 18px; }
	.circle { width: 40px; height: 40px; border-radius: 50%; background: var(--ok); animation: breathe 8s ease-in-out infinite; }
	@keyframes breathe { 0%, 100% { transform: scale(0.6); } 50% { transform: scale(1.2); } }
	/* Poussière d'étoile */
	.dust { position: relative; display: inline-flex; gap: 4px; align-items: center; }
	.twinkle { display: inline-block; animation: twinkle 2.6s ease-in-out infinite; }
	.dust-fly { position: absolute; right: 6px; top: -4px; font-size: 13px; font-weight: 900; color: var(--warn); pointer-events: none; animation: xp-fly 1.2s ease-out forwards; }
	@keyframes twinkle { 50% { transform: rotate(20deg) scale(1.2); filter: brightness(1.4); } }

	/* Journée parfaite */
	.perfect { position: fixed; left: 50%; top: 30%; z-index: 25; transform: translateX(-50%); white-space: nowrap; pointer-events: none;
		font-size: 30px; font-weight: 900; color: #ffe39a; text-shadow: 0 0 18px rgba(245, 184, 61, 0.9), 0 3px 0 #7a4b00;
		animation: perfect 2.4s cubic-bezier(0.2, 1.4, 0.4, 1) forwards; }
	.perfect span { display: inline-block; animation: wiggle 0.6s ease-in-out 3; }
	@keyframes perfect { 0% { transform: translateX(-50%) scale(0.2); opacity: 0; } 15% { transform: translateX(-50%) scale(1.15); opacity: 1; } 25%, 80% { transform: translateX(-50%) scale(1); opacity: 1; } 100% { transform: translateX(-50%) translateY(-40px); opacity: 0; } }
	@keyframes wiggle { 50% { transform: rotate(-15deg) scale(1.2); } }

	/* Bouton d'attaque */
	.attack-row { margin: 0; }
	.attack-btn { width: 100%; border: 0; border-radius: 14px; padding: 12px; font-weight: 900; font-size: 15px; color: #fff; background: rgba(255, 255, 255, 0.12); }
	.attack-btn:disabled { color: rgba(255, 255, 255, 0.6); font-weight: 700; font-size: 13px; }
	.attack-btn.charged { background: linear-gradient(90deg, #f5b83d, #ff7a3d); color: #2a1200; box-shadow: 0 4px 0 #a84a00, 0 0 18px rgba(245, 184, 61, 0.55); animation: charge-in 0.45s cubic-bezier(0.3, 1.6, 0.5, 1), ready 1.8s ease-in-out 0.5s infinite; }
	.attack-btn.charged:active { transform: translateY(3px); box-shadow: 0 1px 0 #a84a00; }
	.bolts { margin-right: 6px; letter-spacing: -2px; }
	@keyframes charge-in { from { transform: scale(0.92); } 50% { transform: scale(1.04); } }
	@keyframes ready { 50% { box-shadow: 0 4px 0 #a84a00, 0 0 28px rgba(245, 184, 61, 0.9); } }

	/* Boss de la semaine */
	.boss-card { display: flex; align-items: center; gap: 12px; background: linear-gradient(135deg, color-mix(in srgb, var(--bad) 18%, var(--card)), var(--card)); border: 1px solid var(--line); border-radius: var(--r); padding: 12px 14px; margin-bottom: 12px; }
	.boss-card.won { background: linear-gradient(135deg, color-mix(in srgb, var(--ok) 20%, var(--card)), var(--card)); }
	.boss-ico { flex: none; animation: bob 3s ease-in-out infinite; }
	.boss-info { flex: 1; min-width: 0; }
	.boss-bar { margin-top: 6px; height: 7px; }
	.boss-bar i { background: linear-gradient(90deg, var(--bad), var(--warn)); }
	.claim { width: auto; padding: 10px 14px; background: var(--warn); color: #2a1a00; animation: glow 2s ease-in-out infinite; }
	.won-tag { color: var(--ok); font-weight: 800; font-size: 13px; white-space: nowrap; }
	@keyframes bob { 50% { transform: translateY(-4px); } }

	/* Tâches */
	.task { display: flex; align-items: center; gap: 12px; background: var(--card); border: 1px solid var(--line); border-radius: 14px; padding: 10px 12px; margin-bottom: 8px; animation: rise 0.35s ease-out both; animation-delay: calc(var(--i) * 40ms); }
	.task.done .task-title { text-decoration: line-through; opacity: 0.55; }
	.task-title { flex: 1; min-width: 0; overflow-wrap: anywhere; }
	.tick { width: 30px; height: 30px; border-radius: 9px; border: 2.5px solid var(--line); background: var(--card); font-weight: 900; color: #fff; }
	.tick.on { background: var(--ok); border-color: var(--ok); animation: check-pop 0.45s cubic-bezier(0.3, 1.6, 0.5, 1); }
	.del { border: 0; background: none; color: var(--mut); font-size: 15px; padding: 6px; }
	.task-add { display: flex; gap: 8px; margin-bottom: 8px; }
	.task-add input { flex: 1; min-width: 0; padding: 12px 14px; border-radius: 12px; border: 1.5px dashed var(--line); background: transparent; color: var(--txt); }
	.task-add .btn { width: 48px; padding: 0; font-size: 20px; }
	.extra { color: #ffe39a; font-weight: 700; }

	.codes-banner { display: block; text-decoration: none; border-color: var(--warn); }
	.codes-banner span { display: block; margin-top: 4px; }

	.devtools { margin-top: 24px; border: 1.5px dashed var(--line); border-radius: var(--r); padding: 10px 14px; }
	.devtools summary { cursor: pointer; font-weight: 700; }
	.dev-row { display: flex; flex-wrap: wrap; }
	.danger-title { margin: 8px 0 6px; font-weight: 700; }
	.chip.danger { border-color: color-mix(in srgb, var(--bad) 60%, var(--line)); color: var(--bad); }

	/* Barre d'XP : reflet qui traverse quand on gagne de l'XP */
	.xpbar i { position: relative; overflow: hidden; }
	.shine { position: absolute; inset: 0; background: linear-gradient(100deg, transparent 20%, rgba(255, 255, 255, 0.75) 50%, transparent 80%); transform: translateX(-100%); animation: shine 1s ease-out 0.2s; }
	@keyframes shine { to { transform: translateX(100%); } }

	/* Habitudes : arrivée en cascade, coche qui « pop » */
	.habit { animation: rise 0.4s ease-out both; animation-delay: calc(var(--i, 0) * 50ms); }
	@keyframes rise { from { transform: translateY(10px); opacity: 0; } }
	.check-wrap { position: relative; }
	.check.on { animation: check-pop 0.45s cubic-bezier(0.3, 1.6, 0.5, 1); box-shadow: 0 0 0 0 var(--ok); }
	@keyframes check-pop { 0% { transform: scale(0.6); box-shadow: 0 0 0 0 color-mix(in srgb, var(--ok) 60%, transparent); } 60% { transform: scale(1.15); } 100% { transform: scale(1); box-shadow: 0 0 0 12px transparent; } }
	.xp-fly { position: absolute; left: 50%; top: -6px; transform: translateX(-50%); font-weight: 900; font-size: 13px; color: var(--ok); white-space: nowrap; pointer-events: none; animation: xp-fly 1.1s ease-out forwards; z-index: 6; }
	@keyframes xp-fly { 0% { opacity: 0; transform: translate(-50%, 6px) scale(0.7); } 20% { opacity: 1; transform: translate(-50%, -6px) scale(1.15); } 100% { opacity: 0; transform: translate(-50%, -34px) scale(1); } }
	.flame { display: inline-block; animation: flicker 1.4s ease-in-out infinite; transform-origin: 50% 90%; }
	@keyframes flicker { 0%, 100% { transform: scale(1) rotate(-3deg); } 30% { transform: scale(1.12) rotate(3deg); } 60% { transform: scale(0.95) rotate(-1deg); } }

	/* Montée de niveau : rayons qui tournent */
	.levelup { overflow: hidden; }
	.rays { position: absolute; left: 50%; top: 50%; width: 900px; height: 900px; margin: -450px 0 0 -450px; pointer-events: none; opacity: 0.35;
		background: repeating-conic-gradient(from 0deg, rgba(245, 184, 61, 0.55) 0deg 8deg, transparent 8deg 22deg);
		mask: radial-gradient(circle, #000 0, transparent 60%); -webkit-mask: radial-gradient(circle, #000 0, transparent 60%);
		animation: spin 14s linear infinite; }
	.levelup > :not(.rays) { position: relative; }
	.lvl-wrap { position: relative; }
	.levelup .lvl { animation: lvl-in 0.7s cubic-bezier(0.2, 1.6, 0.4, 1); }
	.levelup .kicker, .levelup .ttl { animation: rise 0.5s ease-out 0.25s both; }
	@keyframes spin { to { transform: rotate(360deg); } }
	@keyframes lvl-in { from { transform: scale(0.2) rotate(-20deg); opacity: 0; } }

	/* Capsule */
	.capsule-open { --glow: #b3bcd9; overflow: hidden; }
	.rarity-bg-rare { --glow: #5fb0ff; }
	.rarity-bg-epique { --glow: #c28bff; }
	.rarity-bg-legendaire { --glow: #f5b83d; }
	.pod { position: relative; font-size: 96px; margin: 20px 0; display: inline-grid; place-items: center; }
	.pod.shake { animation: pod-shake 1.1s ease-in forwards; }
	@keyframes pod-shake {
		0% { transform: rotate(0) scale(1); }
		10%, 30%, 50%, 70%, 90% { transform: rotate(-7deg) scale(1.03); }
		20%, 40%, 60%, 80% { transform: rotate(7deg) scale(1.06); }
		100% { transform: rotate(0) scale(1.2); filter: brightness(1.8) drop-shadow(0 0 20px var(--glow)); }
	}
	.flash { position: absolute; width: 40px; height: 40px; border-radius: 50%; background: #fff; box-shadow: 0 0 60px 30px var(--glow); animation: flash 0.3s ease-out forwards; }
	@keyframes flash { to { transform: scale(30); opacity: 0; } }
	.reveal { position: relative; display: grid; place-items: center; }
	.reveal .rays { width: 600px; height: 600px; margin: -300px 0 0 -300px; opacity: 0.5; }
	.rarity-rays { background: repeating-conic-gradient(from 0deg, color-mix(in srgb, var(--glow) 70%, transparent) 0deg 8deg, transparent 8deg 22deg); }
	.capsule-open .item-ico { position: relative; filter: drop-shadow(0 0 18px var(--glow)); animation: item-in 0.7s cubic-bezier(0.2, 1.5, 0.4, 1), float 3s ease-in-out 0.7s infinite; }
	.item-name { animation: rise 0.5s ease-out 0.3s both; text-shadow: 0 0 14px var(--glow); }
	.capsule-open > p, .capsule-open > .btn { animation: rise 0.5s ease-out 0.45s both; }
	.mut-light { opacity: 0.7; }
	@keyframes item-in { from { transform: scale(0) rotate(-30deg); opacity: 0; } }
	@keyframes float { 50% { transform: translateY(-8px); } }
</style>
