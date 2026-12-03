<script lang="ts">
	import type { PageProps } from './$types';
	let { form }: PageProps = $props();
</script>

<a href="/connexion" class="mut small">← Connexion</a>
<h1>Mot de passe oublié</h1>
<p class="small mut">Utilise un de tes <b>codes de récupération</b> (reçus à l’inscription). Chaque code ne sert qu’une fois.</p>

<form method="POST" class="card">
	<label class="field"><span>Nom d’utilisateur</span><input name="username" required autocomplete="username" defaultValue={form?.username ?? ''} /></label>
	<label class="field"><span>Code de récupération</span><input name="code" required autocomplete="off" placeholder="XXXX-XXXX" autocapitalize="characters" spellcheck="false" /></label>
	<label class="field"><span>Nouveau mot de passe (8 caractères min.)</span><input name="next" type="password" required minlength="8" maxlength="200" autocomplete="new-password" /></label>
	{#if form?.error}<p class="error" role="alert">{form.error}</p>{/if}
	<button class="btn">Changer mon mot de passe</button>
</form>
<p class="small mut help">Plus de codes? L’administrateur de ce serveur peut t’aider à récupérer ton compte.</p>

<style>
	h1 { font-size: 22px; margin: 8px 0; }
	.help { margin-top: 14px; text-align: center; }
</style>
