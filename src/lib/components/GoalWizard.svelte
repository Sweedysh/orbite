<script lang="ts">
	import { CATEGORIES, GOALS, type Category } from '#lib/goals.js';

	let { max = 3, submitLabel = 'C’est parti 🚀', exclude = [] as string[], action = undefined as string | undefined } = $props();

	let picked = $state<string[]>([]);
	let step = $state(0); // 0 = choix des objectifs, puis une étape par objectif
	let answers = $state<Record<string, Record<string, string[]>>>({});

	let cat = $state<Category>('arreter');
	const goals = $derived(GOALS.filter((g) => !exclude.includes(g.id) && g.category === cat));
	const countIn = (c: Category) => picked.filter((id) => GOALS.find((g) => g.id === id)?.category === c).length;
	const current = $derived(step > 0 ? GOALS.find((g) => g.id === picked[step - 1]) : undefined);
	const last = $derived(step === picked.length);

	function toggleGoal(id: string) {
		if (picked.includes(id)) picked = picked.filter((p) => p !== id);
		else if (picked.length < max) picked = [...picked, id];
	}
	function pick(goal: string, q: string, value: string, multi?: boolean) {
		const a = (answers[goal] ??= {});
		const cur = a[q] ?? [];
		a[q] = multi ? (cur.includes(value) ? cur.filter((v) => v !== value) : [...cur, value]) : [value];
	}
	const isOn = (goal: string, q: string, v: string) => answers[goal]?.[q]?.includes(v) ?? false;
	const complete = $derived(!current || current.questions.every((q) => q.multi || answers[current.id]?.[q.id]?.length));
</script>

<form method="POST" {action}>
	<input type="hidden" name="payload" value={JSON.stringify({ goals: picked, answers })} />
	<div class="dots" aria-hidden="true">
		{#each { length: picked.length + 1 } as _, i (i)}<i class:on={i <= step}></i>{/each}
	</div>

	{#if step === 0}
		<h2>Qu’est-ce que tu veux changer dans ta vie?</h2>
		<p class="mut small">Choisis-en 1 à {max}. Tu pourras en ajouter plus tard.</p>
		<div class="cats" role="tablist" aria-label="Catégories">
			{#each CATEGORIES as c (c.id)}
				<button type="button" role="tab" aria-selected={cat === c.id} class="cat" class:on={cat === c.id} onclick={() => (cat = c.id)}>
					<span aria-hidden="true">{c.icon}</span>{c.label}
					{#if countIn(c.id)}<b class="count">{countIn(c.id)}</b>{/if}
				</button>
			{/each}
		</div>
		{#if picked.length}
			<div class="picked">
				{#each picked as id (id)}
					{@const g = GOALS.find((x) => x.id === id)}
					{#if g}<button type="button" class="chip on" onclick={() => toggleGoal(id)} aria-label="Retirer {g.label}">{g.icon} {g.label} ✕</button>{/if}
				{/each}
			</div>
		{/if}
		<div class="goals">
			{#each goals as g, i (g.id)}
				<button type="button" class="goal" style="--i:{i}" class:full={picked.length >= max && !picked.includes(g.id)} class:on={picked.includes(g.id)} aria-pressed={picked.includes(g.id)} onclick={() => toggleGoal(g.id)}>
					<span aria-hidden="true">{g.icon}</span>{g.label}
				</button>
			{/each}
		</div>
		<button type="button" class="btn" disabled={!picked.length} onclick={() => (step = 1)}>
			Continuer {picked.length ? `(${picked.length} choisi${picked.length > 1 ? 's' : ''})` : ''}
		</button>
	{:else if current}
		<div class="row head"><span class="ico" aria-hidden="true">{current.icon}</span><h2>{current.label}</h2></div>
		{#each current.questions as q (q.id)}
			<fieldset>
				<legend>{q.label} {#if q.multi}<span class="mut small">(plusieurs choix possibles)</span>{/if}</legend>
				{#if q.hint}<p class="mut small hint">{q.hint}</p>{/if}
				{#each q.options as o (o.value)}
					<button type="button" class="chip" class:on={isOn(current.id, q.id, o.value)} aria-pressed={isOn(current.id, q.id, o.value)} onclick={() => pick(current.id, q.id, o.value, q.multi)}>{o.label}</button>
				{/each}
			</fieldset>
		{/each}
		<div class="nav">
			<button type="button" class="btn ghost" onclick={() => step--}>Retour</button>
			{#if last}
				<button class="btn" disabled={!complete}>{submitLabel}</button>
			{:else}
				<button type="button" class="btn" disabled={!complete} onclick={() => step++}>Suivant</button>
			{/if}
		</div>
	{/if}
</form>

<style>
	.dots { display: flex; gap: 6px; margin-bottom: 20px; }
	.dots i { flex: 1; height: 5px; border-radius: 9px; background: var(--line); }
	.dots i.on { background: var(--acc); }
	h2 { font-size: 22px; margin-bottom: 6px; }
	.goals { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin: 16px 0; }
	.goal { text-align: left; background: var(--card); border: 1.5px solid var(--line); border-radius: var(--r); padding: 14px 12px; font-weight: 700; font-size: 14px; }
	.goal span { display: block; font-size: 28px; margin-bottom: 6px; }
	.goal.on { border-color: var(--acc); background: color-mix(in srgb, var(--acc) 12%, var(--card)); animation: picked 0.35s cubic-bezier(0.3, 1.6, 0.5, 1); }
	.goal { animation: rise 0.3s ease-out both; animation-delay: calc(var(--i) * 30ms); }
	.goal.full { opacity: 0.45; }
	@keyframes rise { from { transform: translateY(8px); opacity: 0; } }
	@keyframes picked { 50% { transform: scale(1.05); } }
	.cats { display: flex; gap: 6px; overflow-x: auto; margin: 14px -16px 0; padding: 2px 16px 6px; scrollbar-width: none; }
	.cats::-webkit-scrollbar { display: none; }
	.cat { flex: none; display: inline-flex; gap: 6px; align-items: center; border: 1.5px solid var(--line); background: var(--card); border-radius: 999px; padding: 8px 13px; font-size: 14px; font-weight: 700; color: var(--mut); }
	.cat.on { border-color: var(--acc); background: var(--acc); color: var(--acc-txt); }
	.count { background: var(--warn); color: #1b1300; border-radius: 999px; font-size: 11px; min-width: 18px; padding: 1px 5px; }
	.picked { margin-top: 10px; }
	.picked .chip { font-size: 13px; padding: 6px 11px; }
	.head { margin-bottom: 14px; }
	.head h2 { margin: 0; }
	.ico { width: 46px; height: 46px; border-radius: 14px; display: grid; place-items: center; font-size: 24px; background: color-mix(in srgb, var(--acc) 16%, transparent); }
	fieldset { border: 0; padding: 0; margin: 0 0 14px; }
	legend { font-weight: 800; margin-bottom: 8px; padding: 0; }
	.hint { margin: -4px 0 8px; }
	.nav { display: grid; grid-template-columns: 1fr 2fr; gap: 10px; margin-top: 10px; }
</style>
