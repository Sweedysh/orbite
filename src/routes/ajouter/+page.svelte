<script lang="ts">
	import GoalWizard from '#lib/components/GoalWizard.svelte';
	import { ICONS } from '#lib/goals.js';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
	let mode = $state<'goal' | 'custom'>('goal');
	let kind = $state<'build' | 'quit'>('build');
	let icon = $state('✨');
	let days = $state([true, true, true, true, true, true, true]);
	let target = $state(1);
	let cost = $state(0);
	const DAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
</script>

<h1>Ajouter</h1>
<div class="tabs" role="tablist">
	<button role="tab" aria-selected={mode === 'goal'} class:on={mode === 'goal'} onclick={() => (mode = 'goal')}>À partir d’un objectif</button>
	<button role="tab" aria-selected={mode === 'custom'} class:on={mode === 'custom'} onclick={() => (mode = 'custom')}>Sur mesure</button>
</div>
{#if form?.error}<p class="error" role="alert">{form.error}</p>{/if}

{#if mode === 'goal'}
	<GoalWizard submitLabel="Ajouter ✓" action="?/goal" />
{:else}
	<form method="POST" action="?/custom" class="stack">
		<div>
			<b class="lbl">Type</b>
			<button type="button" class="chip" class:on={kind === 'build'} onclick={() => (kind = 'build')}>🌱 Habitude à prendre</button>
			<button type="button" class="chip" class:on={kind === 'quit'} onclick={() => (kind = 'quit')}>🚫 Habitude à arrêter</button>
			<input type="hidden" name="kind" value={kind} />
		</div>
		<label class="field"><span>Nom</span><input name="name" required maxlength="60" placeholder={kind === 'quit' ? 'Ex. : Journée sans grignoter' : 'Ex. : Jouer de la guitare'} /></label>
		<div>
			<b class="lbl">Icône</b>
			{#each ICONS as i (i)}<button type="button" class="chip icon" class:on={icon === i} onclick={() => (icon = i)} aria-label={i}>{i}</button>{/each}
			<input type="hidden" name="icon" value={icon} />
		</div>
		{#if kind === 'build'}
			<div>
				<b class="lbl">Quels jours?</b>
				{#each DAYS as d, i (i)}<button type="button" class="chip day" class:on={days[i]} aria-pressed={days[i]} onclick={() => (days[i] = !days[i])}>{d}</button>{/each}
				<input type="hidden" name="days" value={days.map((d) => (d ? '1' : '0')).join('')} />
			</div>
			<div>
				<b class="lbl">Combien de fois par jour?</b>
				{#each [1, 2, 3, 4, 6, 8] as n (n)}<button type="button" class="chip" class:on={target === n} onclick={() => (target = n)}>{n}×</button>{/each}
				<input type="hidden" name="target" value={target} />
			</div>
		{:else}
			<div>
				<b class="lbl">Ça te coûte combien par jour? <span class="mut small">(pour calculer tes économies)</span></b>
				{#each [0, 2, 5, 10, 15, 20] as n (n)}<button type="button" class="chip" class:on={cost === n} onclick={() => (cost = n)}>{n ? `${n} $` : 'Rien'}</button>{/each}
				<input type="hidden" name="cost" value={cost} />
			</div>
		{/if}
		<button class="btn" disabled={kind === 'build' && !days.some(Boolean)}>Ajouter ✓</button>
	</form>
{/if}

<style>
	h1 { font-size: 24px; margin-bottom: 12px; }
	.tabs { display: flex; gap: 6px; background: var(--panel); border: 1px solid var(--line); border-radius: 999px; padding: 5px; margin-bottom: 18px; }
	.tabs button { flex: 1; border: 0; background: none; padding: 10px; border-radius: 999px; color: var(--mut); font-weight: 700; font-size: 14px; }
	.tabs button.on { background: var(--acc); color: var(--acc-txt); }
	.lbl { display: block; margin-bottom: 8px; }
	.icon { font-size: 20px; padding: 6px 10px; }
	.day { width: 42px; justify-content: center; padding: 9px 0; }
</style>
