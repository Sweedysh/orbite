<script lang="ts">
	import { enhance } from '$app/forms';
	import { RARITY_INFO } from '#lib/game.js';
	import type { PageProps } from './$types';
	import Burst from '#lib/components/Burst.svelte';
	import GearIcon from '#lib/components/GearIcon.svelte';
	let { data }: PageProps = $props();
	let upgraded = $state<{ id: number; n: number } | null>(null);
	let n = 0;
	const onUpgrade = (id: number) => () => async ({ update, result }: { update: () => Promise<void>; result: { type: string; data?: { ok?: boolean } } }) => {
		await update();
		if (result.type === 'success' && result.data?.ok) upgraded = { id, n: ++n };
	};
	const unlocked = $derived(data.achievements.filter((a) => a.at).length);
</script>

<header class="row between">
	<h1>Hangar</h1>
	<a href="/reglages" class="chip" aria-label="Réglages">⚙️</a>
</header>

<section class="hero-card">
	<a class="avatar" href="/reglages#astronaute" title="Changer d’astronaute">{data.avatar}</a>
	<div>
		<b>Niveau {data.level} · {data.title}</b>
		<div class="small">⚡ Puissance {data.power} · 🌌 Secteur {data.sector}</div>
		<div class="small">✨ {data.stardust} poussière d’étoile</div>
	</div>
</section>

<h2>Équipement</h2>
<p class="mut small">Les meilleurs objets s’équipent tout seuls. Utilise ta poussière d’étoile pour les améliorer (+10 % par niveau).</p>
{#each data.slots as s (s.slot)}
	<div class="item glow-{s.item?.rarity ?? 'none'}" class:flash={upgraded && upgraded.id === s.item?.id}>
		{#key upgraded?.n}{#if upgraded && upgraded.id === s.item?.id}<Burst count={14} distance={70} size={6} />{/if}{/key}
		<span class="ico"><GearIcon slot={s.slot} rarity={s.item?.rarity ?? 'commune'} size={40} /></span>
		<div class="info">
			{#if s.item}
				<b class="rarity-{s.item.rarity}">{s.item.name}{s.item.level ? ` +${s.item.level}` : ''}</b>
				<div class="small mut">{s.label} · {RARITY_INFO[s.item.rarity].label} · ⚡ {s.item.total}</div>
			{:else}
				<b class="mut">{s.label} : vide</b>
			{/if}
		</div>
		{#if s.item}
			<form method="POST" action="?/upgrade" use:enhance={onUpgrade(s.item.id)}>
				<input type="hidden" name="id" value={s.item.id} />
				<button class="chip up" disabled={data.stardust < s.item.cost}>⬆️ ✨{s.item.cost}</button>
			</form>
		{/if}
	</div>
{/each}

{#if data.spare.length}
	<details>
		<summary class="mut small">Rangés au hangar ({data.spare.length})</summary>
		{#each data.spare as i (i.id)}
			<div class="item small-item">
				<GearIcon slot={i.slot} rarity={i.rarity} size={30} />
				<div class="info"><b class="rarity-{i.rarity}">{i.name}</b><div class="small mut">⚡ {i.total} · recyclage ✨{i.value}</div></div>
				<form method="POST" action="?/equip" use:enhance><input type="hidden" name="id" value={i.id} /><button class="chip">Équiper</button></form>
			</div>
		{/each}
		<form method="POST" action="?/recycle" use:enhance><button class="btn ghost">♻️ Tout recycler en poussière d’étoile</button></form>
	</details>
{/if}

<h2>Succès <span class="mut small">({unlocked} / {data.achievements.length})</span></h2>
<div class="badges">
	{#each data.achievements as a, i (a.code)}
		<div class="badge" class:lock={!a.at} title={a.hint} style="--i:{i}">
			<span aria-hidden="true">{a.icon}</span>{a.label}
			{#if !a.at}<small>{a.hint}</small>{/if}
		</div>
	{/each}
</div>

<style>
	h1 { font-size: 24px; }
	h2 { font-size: 17px; margin: 22px 0 4px; }
	header .chip { margin: 0; text-decoration: none; }
	.hero-card { display: flex; gap: 14px; align-items: center; background: var(--space); color: #fff; border-radius: var(--r); padding: 16px; margin-top: 12px; line-height: 1.6; }
	.avatar { text-decoration: none; font-size: 48px; width: 76px; height: 76px; display: grid; place-items: center; border-radius: 50%; background: rgba(255, 255, 255, 0.12); border: 3px solid var(--warn); }
	.item { display: flex; align-items: center; gap: 12px; background: var(--card); border: 1px solid var(--line); border-radius: var(--r); padding: 10px 12px; margin-top: 8px; }
	.item .info { flex: 1; min-width: 0; }
	.item form { margin: 0; }
	.item .chip { margin: 0; }
	.up:disabled { opacity: 0.4; }
	.ico { font-size: 24px; width: 40px; text-align: center; }
	details { margin-top: 12px; }
	summary { cursor: pointer; }
	details .btn { margin-top: 10px; }
	.badges { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 10px; }
	.badge { background: var(--card); border: 1px solid var(--line); border-radius: var(--r); padding: 12px 6px; text-align: center; font-size: 12px; font-weight: 700; }
	.badge span { display: block; font-size: 28px; margin-bottom: 4px; }
	.badge small { display: block; font-weight: 400; color: var(--mut); margin-top: 2px; }
	.badge.lock span { filter: grayscale(1); opacity: 0.35; }
	.badge { position: relative; overflow: hidden; animation: rise 0.4s ease-out both; animation-delay: calc(var(--i) * 30ms); }
	.badge:not(.lock)::after { content: ''; position: absolute; inset: 0; background: linear-gradient(110deg, transparent 35%, rgba(255, 255, 255, 0.35) 50%, transparent 65%); transform: translateX(-120%); animation: sheen 5s ease-in-out infinite; animation-delay: calc(var(--i) * 200ms); }
	.item { position: relative; }
	.glow-epique { border-color: color-mix(in srgb, var(--rare-epique) 60%, var(--line)); box-shadow: 0 0 12px color-mix(in srgb, var(--rare-epique) 30%, transparent); }
	.glow-legendaire { border-color: var(--rare-legendaire); animation: legend 2.5s ease-in-out infinite; }
	.item.flash { animation: upflash 0.7s ease-out; }
	.avatar { animation: float 3.5s ease-in-out infinite; }
	@keyframes legend { 50% { box-shadow: 0 0 18px color-mix(in srgb, var(--rare-legendaire) 55%, transparent); } }
	@keyframes upflash { 30% { transform: scale(1.03); box-shadow: 0 0 0 3px var(--ok), 0 0 20px var(--ok); } }
	@keyframes sheen { 0%, 70% { transform: translateX(-120%); } 100% { transform: translateX(120%); } }
	@keyframes rise { from { transform: translateY(8px); opacity: 0; } }
	@keyframes float { 50% { transform: translateY(-6px); } }
</style>
