<script lang="ts">
	import { enhance } from '$app/forms';
	import { THEMES } from '#lib/themes.js';
	import { PEOPLE, TONES, avatarOf, parseAvatar } from '#lib/avatars.js';
	import type { PageProps } from './$types';
	let { data, form }: PageProps = $props();
	const current = $derived(parseAvatar(data.user.avatar));
	const zones = Intl.supportedValuesOf('timeZone');
</script>

<a href="/hangar" class="mut small">← Hangar</a>
<h1>Réglages</h1>

<form method="POST" action="?/save" use:enhance class="card">
	<label class="field"><span>Ton prénom</span><input name="name" value={data.user.displayName} maxlength="40" /></label>
	<label class="field">
		<span>Fuseau horaire <small class="mut">(définit quand ta journée commence)</small></span>
		<select name="tz" value={data.user.tz}>{#each zones as z (z)}<option>{z}</option>{/each}</select>
	</label>
	{#if form?.error}<p class="error">{form.error}</p>{/if}
	{#if form?.saved}<p class="ok">Enregistré ✓</p>{/if}
	<button class="btn">Enregistrer</button>
</form>

<section class="card" id="astronaute">
	<b>Ton astronaute</b>
	<div class="preview" aria-hidden="true">{data.user.avatar}</div>
	<form method="POST" action="?/avatar" use:enhance>
		<p class="small mut lbl">Silhouette</p>
		{#each PEOPLE as p (p.id)}
			<button name="avatar" value={avatarOf(p.id, current.tone)} class="chip pick" class:on={current.person === p.id} aria-pressed={current.person === p.id}>
				<span class="mini" aria-hidden="true">{avatarOf(p.id, current.tone)}</span>{p.label}
			</button>
		{/each}
		<p class="small mut lbl">Couleur de peau</p>
		<div class="tones">
			{#each TONES as t (t.id)}
				<button name="avatar" value={avatarOf(current.person, t.id)} class="tone" class:on={current.tone === t.id} aria-pressed={current.tone === t.id} aria-label={t.label} title={t.label} style="--sw:{t.swatch}"></button>
			{/each}
		</div>
	</form>
</section>

<form method="POST" action="?/theme" class="card">
	<b>Thème</b>
	<div class="themes">
		{#each THEMES as t (t.id)}
			<button name="theme" value={t.id} class="chip" class:on={data.user.theme === t.id} aria-pressed={data.user.theme === t.id}>
				<span class="swatch" style="background:{t.color}"></span>{t.label}
			</button>
		{/each}
	</div>
</form>

<div class="card">
	<b>Tes données</b>
	<p class="mut small">Tout est sur ce serveur. Aucun pisteur, aucune publicité.</p>
	<a class="btn ghost" href="/export" download>⬇️ Exporter mes données (JSON)</a>
</div>

<form method="POST" action="/connexion?/logout">
	<button class="btn ghost">Se déconnecter</button>
</form>

<style>
	h1 { font-size: 24px; margin: 6px 0 14px; }
	.card { margin-bottom: 12px; }
	select { width: 100%; padding: 12px; border-radius: 12px; border: 1.5px solid var(--line); background: var(--card); color: var(--txt); }
	.ok { color: var(--ok); font-weight: 700; }
	.themes { margin-top: 10px; }
	.preview { font-size: 64px; text-align: center; margin: 6px 0; animation: bob 3s ease-in-out infinite; }
	.lbl { margin: 10px 0 6px; font-weight: 700; }
	.mini { font-size: 18px; }
	.tones { display: flex; gap: 10px; flex-wrap: wrap; }
	.tone { width: 40px; height: 40px; border-radius: 50%; background: var(--sw); border: 3px solid var(--line); }
	.tone.on { border-color: var(--acc); box-shadow: 0 0 0 3px color-mix(in srgb, var(--acc) 35%, transparent); transform: scale(1.08); }
	@keyframes bob { 50% { transform: translateY(-5px); } }
	.swatch { width: 16px; height: 16px; border-radius: 50%; border: 1.5px solid var(--line); }
</style>
