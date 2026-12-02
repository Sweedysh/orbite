<script lang="ts">
	import { enhance } from '$app/forms';
	import { THEMES } from '#lib/themes.js';
	import type { PageProps } from './$types';
	let { data, form }: PageProps = $props();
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
	.swatch { width: 16px; height: 16px; border-radius: 50%; border: 1.5px solid var(--line); }
</style>
