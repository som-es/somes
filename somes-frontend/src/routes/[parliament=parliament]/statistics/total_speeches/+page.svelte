<script lang="ts">
	import { parliament_name } from '$lib/seo/text';
	import { justPostStatistics } from '$lib/api/api';
	import { t } from '$lib/i18n/i18n.svelte';
	import StatisticsChartControl from '$lib/components/Statistics/StatisticsChartControl.svelte';
	import type { StatisticsData } from '$lib/types';
	import { mapTotalSpeechesDelegate, mapTotalSpeechesCategory } from '$lib/api/statistics-adapter';
	import Container from '$lib/components/Layout/Container.svelte';

	let {
		headingTag = 'h1',
		selectedCategory = $bindable('delegate')
	}: { headingTag?: 'h1' | 'h2'; selectedCategory?: string } = $props();

	let selectedCountries: string[] = $state([]);

	const chartDescriptions = $derived({
		delegate: t('statistics.totalSpeeches.desc.delegate'),
		party: t('statistics.totalSpeeches.desc.party'),
		gender: t('statistics.totalSpeeches.desc.gender'),
		age: t('statistics.totalSpeeches.desc.age'),
		legis: t('statistics.totalSpeeches.desc.legis'),
		line: t('statistics.totalSpeeches.desc.line'),
		donut: t('statistics.totalSpeeches.desc.donut')
	});

	const delegateSimpleTotalSpeeches = async (
		gp: string | null,
		gender: string | null,
		isDesc: boolean,
		normalized: boolean
	): Promise<StatisticsData[]> => {
		const response = await justPostStatistics<any[]>('total_speeches_per_delegate', {
			legis_period: gp,
			party: null,
			gender,
			countries: selectedCountries,
			is_desc: isDesc
		});

		if ('error' in response) {
			return [];
		}

		return mapTotalSpeechesDelegate(response);
	};

	const partySimpleTotalSpeeches = async (
		gp: string | null,
		gender: string | null,
		isDesc: boolean,
		normalized: boolean
	): Promise<StatisticsData[]> => {
		const response = await justPostStatistics<any[]>('total_speeches_per_party', {
			legis_period: gp,
			party: null,
			gender,
			countries: selectedCountries,
			is_desc: isDesc
		});

		if ('error' in response) {
			return [];
		}

		return mapTotalSpeechesCategory(response);
	};

	const genderSimpleTotalSpeeches = async (
		gp: string | null,
		gender: string | null,
		isDesc: boolean,
		normalized: boolean
	): Promise<StatisticsData[]> => {
		const response = await justPostStatistics<any[]>('total_speeches_per_gender', {
			legis_period: gp,
			party: null,
			gender,
			countries: selectedCountries,
			is_desc: isDesc
		});

		if ('error' in response) {
			return [];
		}

		return mapTotalSpeechesCategory(response);
	};

	const ageSimpleTotalSpeeches = async (
		gp: string | null,
		gender: string | null,
		isDesc: boolean,
		normalized: boolean
	): Promise<StatisticsData[]> => {
		const response = await justPostStatistics<any[]>('total_speeches_per_age', {
			legis_period: gp,
			party: null,
			gender,
			countries: selectedCountries,
			is_desc: isDesc
		});

		if ('error' in response) {
			return [];
		}

		return mapTotalSpeechesCategory(response);
	};

	const legisSimpleTotalSpeeches = async (
		gp: string | null,
		gender: string | null,
		isDesc: boolean,
		normalized: boolean
	): Promise<StatisticsData[]> => {
		const response = await justPostStatistics<any[]>('total_speeches_per_legis', {
			legis_period: gp,
			party: null,
			gender,
			countries: selectedCountries,
			is_desc: isDesc
		});

		if ('error' in response) {
			return [];
		}

		return mapTotalSpeechesCategory(response);
	};

	// Get the appropriate function based on selected category
	const currentFunction = $derived.by(() => {
		switch (selectedCategory) {
			case 'delegate':
				return delegateSimpleTotalSpeeches;
			case 'party':
				return partySimpleTotalSpeeches;
			case 'gender':
				return genderSimpleTotalSpeeches;
			case 'age':
				return ageSimpleTotalSpeeches;
			case 'legis':
				return legisSimpleTotalSpeeches;
			default:
				return delegateSimpleTotalSpeeches;
		}
	});
</script>

<svelte:head>
	{#if headingTag === 'h1'}
		<title>{t('seo.totalSpeeches.title', { parliament: parliament_name() })}</title>
		<meta
			name="description"
			content={t('seo.totalSpeeches.description', { parliament: parliament_name() })}
		/>
	{/if}
</svelte:head>

<Container class="pb-12">
	<div class="mt-2 mb-6">
		<svelte:element this={headingTag} class="text-3xl font-bold sm:text-4xl"
			>{t('statistics.totalSpeeches.h1')}</svelte:element
		>
		<p class="mt-2 text-base text-gray-700 dark:text-gray-300">
			{t('statistics.totalSpeeches.intro')}
		</p>
	</div>

	<StatisticsChartControl
		statistic="total-speeches"
		headingTag={headingTag === 'h1' ? 'h2' : 'h3'}
		makeRequest={currentFunction}
		height={560}
		bind:selectedCategory
		bind:selectedCountries
		valueLabel={t('statistics.totalSpeeches.valueLabel')}
		normalizedValueLabel={t('statistics.totalSpeeches.normalizedValueLabel')}
		{chartDescriptions}
		filterConfig={{
			showNormalized: false,
			showPeriod: true,
			showGender: true,
			showParty: true
		}}
	/>
</Container>
