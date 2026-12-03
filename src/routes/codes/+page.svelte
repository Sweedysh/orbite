<script lang="ts">
	import { enhance } from '$app/forms';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const codes = $derived(form?.codes ?? data.codes);
	let copied = $state(false);
	let saved = $state(false);

	async function copy() {
		await navigator.clipboard.writeText(codes!.join('\n'));
		copied = true;
	}
	function download() {
		const text = `Orbite — codes de récupération\nChaque code ne sert qu'une fois.\n\n${codes!.join('\n')}\n`;
		const a = document.createElement('a');
		a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
		a.download = 'orbite-codes-recuperation.txt';
		a.click();
		URL.revokeObjectURL(a.href);
		saved = true;
	}
	const next = $derived(data.onboarded ? '/reglages' : '/bienvenue');
</script>

<h1>🔑 Codes de récupération</h1>

{#if codes}
	<p>Si tu oublies ton mot de passe, un de ces codes te permettra d’en choisir un nouveau. <b>Chaque code ne sert qu’une fois.</b></p>
	<p class="warn">⚠️ Note-les maintenant (gestionnaire de mots de passe, papier, capture d’écran…). Pour ta sécurité, on ne pourra plus te les montrer.</p>
	<ol class="codes">
		{#each codes as c, i (c)}<li style="--i:{i}"><code>{c}</code></li>{/each}
	</ol>
	<div class="row actions">
		<button class="btn ghost" onclick={copy}>{copied ? 'Copiés ✓' : '📋 Copier'}</button>
		<button class="btn ghost" onclick={download}>{saved ? 'Téléchargés ✓' : '⬇️ Télécharger'}</button>
	</div>
	<a class="btn" href={next}>{data.isNew ? 'J’ai noté mes codes, continuer 🚀' : 'J’ai noté mes codes'}</a>
{:else}
	<p>Il te reste <b>{data.left}</b> code{data.left > 1 ? 's' : ''} sur 8. Ils ont été montrés à leur création.</p>
	<p class="small mut">Tu les as perdus, ou il en reste peu? Génère-en de nouveaux : les anciens ne fonctionneront plus.</p>
	<form method="POST" action="?/regenerate" use:enhance>
		<button class="btn">Générer 8 nouveaux codes</button>
	</form>
	<p class="small"><a href="/reglages">← Réglages</a></p>
{/if}

<style>
	h1 { font-size: 22px; margin-bottom: 12px; }
	.warn { background: color-mix(in srgb, var(--warn) 15%, var(--card)); border: 1px solid var(--warn); border-radius: 12px; padding: 10px 12px; font-size: 14px; }
	.codes { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; padding: 0; list-style: none; margin: 16px 0; }
	.codes li { background: var(--card); border: 1px solid var(--line); border-radius: 10px; padding: 12px; text-align: center; animation: rise 0.3s ease-out both; animation-delay: calc(var(--i) * 50ms); }
	code { font-family: var(--font); font-weight: 700; font-size: 18px; letter-spacing: 0.1em; font-variant-numeric: tabular-nums; user-select: all; }
	.actions { margin-bottom: 10px; }
	.actions .btn { flex: 1; }
	@keyframes rise { from { transform: translateY(8px); opacity: 0; } }
</style>
