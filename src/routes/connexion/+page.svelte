<script lang="ts">
	import Starfield from '#lib/components/Starfield.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let mode = $state<'login' | 'register'>('login');
	$effect.pre(() => { if (form?.mode) mode = form.mode as 'login' | 'register'; });
	const tz = typeof Intl !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions().timeZone : '';
</script>

<div class="hero">
	<div class="sky" aria-hidden="true"><Starfield /></div>
	<div class="logo" aria-hidden="true">🧑‍🚀</div>
	<h1>Orbite</h1>
	<p class="mut">Tes habitudes font avancer ton astronaute.</p>
</div>

{#if data.notice}<p class="card notice" role="status">{data.notice}</p>{/if}

{#if data.canRegister}
	<div class="tabs" role="tablist">
		<button role="tab" aria-selected={mode === 'login'} class:on={mode === 'login'} onclick={() => (mode = 'login')}>Se connecter</button>
		<button role="tab" aria-selected={mode === 'register'} class:on={mode === 'register'} onclick={() => (mode = 'register')}>Créer un compte</button>
	</div>
{/if}

<form method="POST" action={mode === 'login' ? '?/login' : '?/register'} class="card">
	{#if mode === 'register'}
		<label class="field"><span>Ton prénom</span><input name="name" autocomplete="given-name" maxlength="40" /></label>
	{/if}
	<label class="field"><span>Nom d’utilisateur</span><input name="username" required autocomplete="username" defaultValue={form?.username ?? ''} /></label>
	<label class="field">
		<span>Mot de passe</span>
		<input name="password" type="password" required minlength={mode === 'register' ? 8 : undefined} autocomplete={mode === 'login' ? 'current-password' : 'new-password'} />
	</label>
	<input type="hidden" name="tz" value={tz} />
	{#if form?.error}<p class="error" role="alert">{form.error}</p>{/if}
	<button class="btn">{mode === 'login' ? 'Se connecter' : 'Créer mon compte 🚀'}</button>
</form>
{#if mode === 'login'}<p class="forgot"><a href="/connexion/oubli">Mot de passe oublié?</a></p>{/if}

<style>
	.hero { position: relative; text-align: center; margin: 20px 0 24px; padding: 28px 0 22px; border-radius: var(--r); background: var(--space); color: #fff; overflow: hidden; }
	.hero > :not(.sky) { position: relative; }
	.hero p { color: rgba(255, 255, 255, 0.8); }
	.sky { position: absolute; inset: 0; }
	.logo { font-size: 64px; display: inline-block; animation: drift-astro 5s ease-in-out infinite; }
	@keyframes drift-astro { 0%, 100% { transform: translateY(0) rotate(-6deg); } 50% { transform: translateY(-10px) rotate(6deg); } }
	h1 { font-size: 34px; margin-top: 6px; }
	.notice { margin-bottom: 14px; border-color: var(--ok); }
	.forgot { text-align: center; margin-top: 14px; }
	.forgot a { color: var(--mut); }
	.tabs { display: flex; gap: 6px; background: var(--panel); border: 1px solid var(--line); border-radius: 999px; padding: 5px; margin-bottom: 14px; }
	.tabs button { flex: 1; border: 0; background: none; padding: 10px; border-radius: 999px; color: var(--mut); font-weight: 700; }
	.tabs button.on { background: var(--acc); color: var(--acc-txt); }
</style>
