<script lang="ts">
	import { enhance } from '$app/forms';
	import type { PageProps } from './$types';
	let { data }: PageProps = $props();
	const DAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
	const freq = (d: string) => (d === '1111111' ? 'Tous les jours' : DAYS.filter((_, i) => d[i] === '1').join(' · '));
</script>

<h1>Progrès</h1>
<p class="mut small">Les 6 dernières semaines. Un oubli par semaine ne casse pas ta série (jour de grâce 🛡️).</p>

{#each data.habits as h (h.id)}
	<section class="card">
		<div class="row">
			<span class="ico" aria-hidden="true">{h.icon}</span>
			<div><b>{h.name}</b><div class="mut small">{h.kind === 'quit' ? 'À arrêter' : freq(h.days)}</div></div>
		</div>
		<div class="stats">
			<div><b>🔥 {h.streak}</b><span>série</span></div>
			<div><b>{h.best}</b><span>record</span></div>
			<div><b>{h.rate} %</b><span>réussite</span></div>
			<div><b>{h.total}</b><span>au total</span></div>
		</div>
		<div class="heat" role="img" aria-label="Calendrier des 6 dernières semaines">
			{#each DAYS as d, i (i)}<span class="dow">{d}</span>{/each}
			{#each h.cells as c, i (c.day)}<i class={c.state} title={c.day} style="--i:{i}"></i>{/each}
		</div>
		<details>
			<summary class="mut small">Options</summary>
			<form method="POST" action="?/archive" use:enhance={({ cancel }) => { if (!confirm(`Retirer « ${h.name} »? Ton historique est conservé dans l’export.`)) cancel(); }}>
				<input type="hidden" name="id" value={h.id} />
				<button class="chip">🗄️ Retirer cette habitude</button>
			</form>
		</details>
	</section>
{:else}
	<p class="mut">Aucune habitude pour l’instant. <a href="/ajouter">En ajouter une</a></p>
{/each}

<style>
	h1 { font-size: 24px; }
	section { margin-top: 12px; }
	.ico { width: 42px; height: 42px; border-radius: 12px; display: grid; place-items: center; font-size: 22px; background: color-mix(in srgb, var(--acc) 14%, transparent); }
	.stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin: 14px 0; text-align: center; }
	.stats b { display: block; font-size: 18px; }
	.stats span { font-size: 12px; color: var(--mut); }
	.heat { display: grid; grid-template-columns: repeat(7, 1fr); gap: 5px; }
	.dow { text-align: center; font-size: 11px; color: var(--mut); }
	.heat i { aspect-ratio: 1; border-radius: 6px; background: var(--line); }
	.heat i.done { background: var(--ok); box-shadow: 0 0 6px color-mix(in srgb, var(--ok) 45%, transparent); }
	.heat i { animation: cell 0.35s ease-out both; animation-delay: calc(var(--i) * 12ms); }
	@keyframes cell { from { transform: scale(0.3); opacity: 0; } }
	.heat i.miss { background: color-mix(in srgb, var(--bad) 25%, var(--line)); }
	.heat i.off { background: transparent; border: 1.5px dashed var(--line); }
	.heat i.future, .heat i.before { background: transparent; }
	details { margin-top: 10px; }
	summary { cursor: pointer; margin-bottom: 8px; }
</style>
