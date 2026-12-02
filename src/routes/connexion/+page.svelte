<script lang="ts">
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let mode = $state<'login' | 'register'>('login');
	$effect.pre(() => { if (form?.mode) mode = form.mode as 'login' | 'register'; });
	const tz = typeof Intl !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions().timeZone : '';
</script>

<div class="hero">
	<div class="logo" aria-hidden="true">🧑‍🚀</div>
	<h1>Orbite</h1>
	<p class="mut">Tes habitudes font avancer ton astronaute.</p>
</div>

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
	<label class="field"><span>Nom d’utilisateur</span><input name="username" required autocomplete="username" value={form?.username ?? ''} /></label>
	<label class="field">
		<span>Mot de passe</span>
		<input name="password" type="password" required minlength={mode === 'register' ? 8 : undefined} autocomplete={mode === 'login' ? 'current-password' : 'new-password'} />
	</label>
	<input type="hidden" name="tz" value={tz} />
	{#if form?.error}<p class="error" role="alert">{form.error}</p>{/if}
	<button class="btn">{mode === 'login' ? 'Se connecter' : 'Créer mon compte 🚀'}</button>
</form>

<style>
	.hero { text-align: center; margin: 40px 0 28px; }
	.logo { font-size: 64px; }
	h1 { font-size: 34px; margin-top: 6px; }
	.tabs { display: flex; gap: 6px; background: var(--panel); border: 1px solid var(--line); border-radius: 999px; padding: 5px; margin-bottom: 14px; }
	.tabs button { flex: 1; border: 0; background: none; padding: 10px; border-radius: 999px; color: var(--mut); font-weight: 700; }
	.tabs button.on { background: var(--acc); color: var(--acc-txt); }
</style>
