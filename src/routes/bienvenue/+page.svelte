<script lang="ts">
	import GoalWizard from '#lib/components/GoalWizard.svelte';
	import type { PageProps } from './$types';
	let { data, form }: PageProps = $props();
</script>

<p class="mut small">Bienvenue à bord, {data.name} 🧑‍🚀</p>
{#if form?.error}<p class="error" role="alert">{form.error}</p>{/if}
<GoalWizard />
