<script lang="ts">
	import '@fontsource-variable/exo-2';
	import '@fontsource-variable/orbitron';
	import '@fontsource/press-start-2p/latin-400.css';
	import '../app.css';
	import { page } from '$app/state';
	import { onNavigate } from '$app/navigation';
	import type { LayoutProps } from './$types';

	let { children, data }: LayoutProps = $props();

	const tabs = [
		{ href: '/', icon: '☀️', label: 'Aujourd’hui' },
		{ href: '/progres', icon: '📈', label: 'Progrès' },
		{ href: '/ajouter', icon: '➕', label: 'Ajouter' },
		{ href: '/hangar', icon: '🚀', label: 'Hangar' }
	];
	// Transition douce entre les onglets.
	onNavigate((nav) => {
		if (!document.startViewTransition || nav.from?.url.pathname === nav.to?.url.pathname) return;
		return new Promise((resolve) => {
			document.startViewTransition(async () => {
				resolve();
				await nav.complete;
			});
		});
	});

	const showNav = $derived(!!data.user?.onboarded && !page.url.pathname.startsWith('/bienvenue'));
</script>

<svelte:head>
	<title>Orbite</title>
	<link rel="icon" href="/icon.svg" />
</svelte:head>

<main class:with-nav={showNav}>
	{@render children()}
</main>

{#if showNav}
	<nav>
		{#each tabs as t (t.href)}
			<a href={t.href} class:on={page.url.pathname === t.href} aria-current={page.url.pathname === t.href ? 'page' : undefined}>
				<b aria-hidden="true">{t.icon}</b>{t.label}
			</a>
		{/each}
	</nav>
{/if}

<style>
	/* Marges de sécurité : encoche et barre d'état dans l'app Android (plein écran). */
	main { max-width: 560px; margin: 0 auto; padding: calc(20px + env(safe-area-inset-top)) calc(16px + env(safe-area-inset-right)) 32px calc(16px + env(safe-area-inset-left)); }
	main.with-nav { padding-bottom: calc(100px + env(safe-area-inset-bottom)); }
	nav {
		position: fixed; bottom: 0; left: 0; right: 0;
		display: flex; justify-content: space-around;
		padding: 10px 8px calc(12px + env(safe-area-inset-bottom));
		background: var(--panel); border-top: 1px solid var(--line);
	}
	nav a { display: flex; flex-direction: column; align-items: center; gap: 2px; font-size: 11px; color: var(--mut); text-decoration: none; min-width: 64px; }
	nav a b { font-size: 21px; transition: transform 0.25s cubic-bezier(0.3, 1.6, 0.5, 1); }
	nav a.on b { transform: translateY(-3px) scale(1.12); }
	nav { view-transition-name: tabbar; }
	nav a.on { color: var(--acc); font-weight: 800; }
</style>
