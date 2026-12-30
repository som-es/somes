<script lang="ts">
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';
	import Container from '$lib/components/Layout/Container.svelte';
	import { t } from '$lib/i18n/i18n.svelte';
	import type { Messages } from '$lib/i18n/messages/types';
	import { unsupportedStatistic, type Statistic } from '$lib/statisticsSupport';

	let { children }: { children: Snippet } = $props();

	const TITLES: Record<Statistic, keyof Messages> = {
		'speech-time': 'statistics.section.speechTime',
		'total-speeches': 'statistics.section.totalSpeeches',
		absences: 'statistics.section.absences',
		activity: 'statistics.section.activity',
		'call-to-orders': 'statistics.section.callToOrders',
		age: 'statistics.section.age',
		orientation: 'statistics.section.orientation'
	};

	let unsupported = $derived(unsupportedStatistic(page.url.pathname));
</script>

<svelte:head>
	{#if unsupported}
		<title>{t(TITLES[unsupported])} | Somes</title>
	{/if}
</svelte:head>

{#if unsupported}
	<Container>
		<h1 class="mt-2 text-3xl font-bold sm:text-4xl">{t(TITLES[unsupported])}</h1>
		<p class="mt-4 rounded-xl bg-primary-300 p-5 dark:bg-primary-500">
			{t('statistics.notAvailable.eu')}
		</p>
	</Container>
{:else}
	{@render children()}
{/if}
