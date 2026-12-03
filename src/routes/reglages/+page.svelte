<script lang="ts">
	import { enhance, type SubmitFunction } from '$app/forms';
	import { THEMES, themeColor } from '#lib/themes.js';
	import { PEOPLE, TONES, avatarOf, parseAvatar } from '#lib/avatars.js';
	import { play, setSoundEnabled, soundEnabled } from '#lib/sound.js';
	import { onMount } from 'svelte';

	let sound = $state(false);
	onMount(() => (sound = soundEnabled()));
	function toggleSound() {
		sound = !sound;
		setSoundEnabled(sound);
		if (sound) play('levelup');
	}
	import type { PageProps } from './$types';
	let { data, form }: PageProps = $props();
	// Changements instantanés : on affiche le choix tout de suite, le serveur l'enregistre en arrière-plan.
	let avatarChoice = $state<string | null>(null);
	let themeChoice = $state<string | null>(null);
	const avatar = $derived(avatarChoice ?? data.user.avatar);
	const theme = $derived(themeChoice ?? data.user.theme);
	const current = $derived(parseAvatar(avatar));

	const pickAvatar: SubmitFunction = ({ formData }) => {
		avatarChoice = String(formData.get('avatar'));
		play('pop');
		return async ({ update }) => update({ reset: false, invalidateAll: true });
	};
	const pickTheme: SubmitFunction = ({ formData }) => {
		const id = String(formData.get('theme'));
		themeChoice = id;
		document.documentElement.dataset.theme = id;
		document.querySelector('meta[name="theme-color"]')?.setAttribute('content', themeColor(id));
		return async ({ update }) => update({ reset: false, invalidateAll: true });
	};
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
	{#if form?.error && !form?.section}<p class="error">{form.error}</p>{/if}
	{#if form?.saved && !form?.section}<p class="ok">Enregistré ✓</p>{/if}
	<button class="btn">Enregistrer</button>
</form>

<section class="card" id="astronaute">
	<b>Ton astronaute</b>
	{#key avatar}<div class="preview" aria-hidden="true">{avatar}</div>{/key}
	<form method="POST" action="?/avatar" use:enhance={pickAvatar}>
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

<div class="card row between">
	<div><b>Effets sonores</b><div class="small mut">Tirs, capsules, niveaux. Réglage gardé sur cet appareil.</div></div>
	<button class="switch" class:on={sound} role="switch" aria-checked={sound} aria-label="Effets sonores" onclick={toggleSound}><span></span></button>
</div>

<form method="POST" action="?/theme" class="card" use:enhance={pickTheme}>
	<b>Thème</b>
	<div class="themes">
		{#each THEMES as t (t.id)}
			<button name="theme" value={t.id} class="chip" class:on={theme === t.id} aria-pressed={theme === t.id}>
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

<form method="POST" action="?/password" use:enhance class="card">
	<b>Changer mon mot de passe</b>
	<label class="field"><span>Mot de passe actuel</span><input name="current" type="password" required autocomplete="current-password" /></label>
	<label class="field"><span>Nouveau mot de passe (8 caractères min.)</span><input name="next" type="password" required minlength="8" maxlength="200" autocomplete="new-password" /></label>
	{#if form?.section === 'password' && form?.error}<p class="error">{form.error}</p>{/if}
	{#if form?.section === 'password' && form?.saved}<p class="ok">Mot de passe changé ✓ (tes autres appareils ont été déconnectés)</p>{/if}
	<button class="btn">Changer le mot de passe</button>
</form>

<a class="card row between codes-link" href="/codes">
	<div><b>🔑 Codes de récupération</b><div class="small mut">{data.codesLeft ? `${data.codesLeft} sur 8 restants` : 'Aucun code : génère-les maintenant'}</div></div>
	<span aria-hidden="true">›</span>
</a>

<details class="card danger-zone">
	<summary><b>Mon compte</b> <span class="mut small">— désactiver ou supprimer</span></summary>
	<p class="small mut">Ta vie privée compte. Tu peux mettre ton compte en pause, ou tout effacer pour de bon.</p>
	{#if form?.section === 'account' && form?.error}<p class="error">{form.error}</p>{/if}

	<form method="POST" action="?/disable" class="sub">
		<b>⏸️ Désactiver mon compte</b>
		<p class="small mut">Tu es déconnecté partout et ton compte est mis en pause. Tes données restent; il suffit de te reconnecter pour le réactiver.</p>
		<label class="field"><span>Mot de passe</span><input name="current" type="password" required autocomplete="current-password" /></label>
		<button class="btn ghost">Désactiver mon compte</button>
	</form>

	<form method="POST" action="?/delete" class="sub">
		<b class="bad">🗑️ Supprimer définitivement</b>
		<p class="small mut">Efface immédiatement ton compte et <b>toutes</b> tes données : habitudes, historique, niveau, équipement, succès. C’est irréversible. Pense à <a href="/export" download>exporter tes données</a> avant si tu veux les garder.</p>
		<label class="field"><span>Mot de passe</span><input name="current" type="password" required autocomplete="current-password" /></label>
		<label class="field"><span>Écris SUPPRIMER pour confirmer</span><input name="confirm" required autocomplete="off" pattern="SUPPRIMER" /></label>
		<button class="btn danger">Supprimer mon compte pour toujours</button>
	</form>
</details>

<form method="POST" action="/connexion?/logout">
	<button class="btn ghost">Se déconnecter</button>
</form>

<style>
	h1 { font-size: 24px; margin: 6px 0 14px; }
	.card { margin-bottom: 12px; }
	select { width: 100%; padding: 12px; border-radius: 12px; border: 1.5px solid var(--line); background: var(--card); color: var(--txt); }
	.ok { color: var(--ok); font-weight: 700; }
	.danger-zone summary { cursor: pointer; }
	.codes-link { text-decoration: none; margin-bottom: 12px; }
	.codes-link span { font-size: 24px; color: var(--mut); }
	.sub { border-top: 1px solid var(--line); margin-top: 14px; padding-top: 14px; }
	.bad { color: var(--bad); }
	.btn.danger { background: var(--bad); }
	.themes { margin-top: 10px; }
	.switch { flex: none; width: 52px; height: 30px; border-radius: 99px; border: 0; background: var(--line); position: relative; transition: background 0.2s; }
	.switch span { position: absolute; top: 3px; left: 3px; width: 24px; height: 24px; border-radius: 50%; background: #fff; transition: transform 0.25s cubic-bezier(0.3, 1.5, 0.5, 1); }
	.switch.on { background: var(--ok); }
	.switch.on span { transform: translateX(22px); }
	.preview { font-size: 64px; text-align: center; margin: 6px 0; animation: swap 0.35s cubic-bezier(0.3, 1.6, 0.5, 1), bob 3s ease-in-out 0.35s infinite; }
	@keyframes swap { from { transform: scale(0.6) rotate(-10deg); opacity: 0.4; } }
	.lbl { margin: 10px 0 6px; font-weight: 700; }
	.mini { font-size: 18px; }
	.tones { display: flex; gap: 10px; flex-wrap: wrap; }
	.tone { width: 40px; height: 40px; border-radius: 50%; background: var(--sw); border: 3px solid var(--line); }
	.tone.on { border-color: var(--acc); box-shadow: 0 0 0 3px color-mix(in srgb, var(--acc) 35%, transparent); transform: scale(1.08); }
	@keyframes bob { 50% { transform: translateY(-5px); } }
	.swatch { width: 16px; height: 16px; border-radius: 50%; border: 1.5px solid var(--line); }
</style>
