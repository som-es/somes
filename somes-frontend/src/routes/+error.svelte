<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { plink } from '$lib/api/parliament';
	import Container from '$lib/components/Layout/Container.svelte';
	import { t } from '$lib/i18n/i18n.svelte';

	let kind: 'notFound' | 'other' = $derived(page.status === 404 ? 'notFound' : 'other');
	let links = $derived([
		{ href: plink('/history/votes'), label: t('nav.votes') },
		{ href: plink('/delegates'), label: t('nav.delegates') },
		{ href: resolve('/'), label: t('error.home') }
	]);
</script>

<svelte:head>
	<title>{t(`error.${kind}.title`)} | Somes</title>
</svelte:head>

<Container>
	<div class="flex flex-col items-center px-4 py-20 text-center">
		<p class="text-6xl font-extrabold text-secondary-500">{page.status}</p>
		<h1 class="mt-4 text-3xl font-bold sm:text-4xl">{t(`error.${kind}.title`)}</h1>
		<p class="mt-3 max-w-xl text-lg text-gray-800 dark:text-gray-300">{t(`error.${kind}.text`)}</p>
		<nav class="mt-8 flex flex-wrap justify-center gap-3">
			{#each links as link (link.href)}
				<a
					href={link.href}
					class="rounded-full bg-primary-300 px-6 py-3 font-bold transition-colors hover:bg-primary-400 dark:bg-primary-500 dark:hover:bg-primary-400"
					>{link.label}</a
				>
			{/each}
		</nav>
	</div>
</Container>
