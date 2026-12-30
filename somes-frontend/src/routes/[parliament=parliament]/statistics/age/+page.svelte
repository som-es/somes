<script lang="ts">
	import { parliament_name } from '$lib/seo/text';
	import { justPostStatistics } from '$lib/api/api';
	import { t } from '$lib/i18n/i18n.svelte';
	import StatisticsChartControl from '$lib/components/Statistics/StatisticsChartControl.svelte';
	import type { StatisticsData } from '$lib/types';
	import { mapAgeDelegate, mapAgeCategory } from '$lib/api/statistics-adapter';
	import Container from '$lib/components/Layout/Container.svelte';

	let {
		headingTag = 'h1',
		selectedCategory = $bindable('delegate')
	}: { headingTag?: 'h1' | 'h2'; selectedCategory?: string } = $props();

	const chartDescriptions = $derived({
		delegate: t('statistics.age.desc.delegate'),
		party: t('statistics.age.desc.party'),
		gender: t('statistics.age.desc.gender'),
		age: t('statistics.age.desc.age'),
		legis: t('statistics.age.desc.legis'),
		line: t('statistics.age.desc.line'),
		donut: t('statistics.age.desc.donut')
	});

	const delegateSimpleAge = async (
		gp: string | null,
		gender: string | null,
		isDesc: boolean,
		normalized: boolean
	): Promise<StatisticsData[]> => {
		const response = await justPostStatistics<any[]>('age_of_delegates', {
			legis_period: gp,
			party: null,
			gender,
			is_desc: isDesc
		});

		if ('error' in response) {
			return [];
		}

		return mapAgeDelegate(response);
	};

	const partySimpleAge = async (
		gp: string | null,
		gender: string | null,
		isDesc: boolean,
		normalized: boolean
	): Promise<StatisticsData[]> => {
		const response = await justPostStatistics<any[]>('age_per_party', {
			legis_period: gp,
			party: null,
			gender,
			is_desc: isDesc
		});

		if ('error' in response) {
			return [];
		}

		return mapAgeCategory(response);
	};

	const genderSimpleAge = async (
		gp: string | null,
		gender: string | null,
		isDesc: boolean,
		normalized: boolean
	): Promise<StatisticsData[]> => {
		const response = await justPostStatistics<any[]>('age_per_gender', {
			legis_period: gp,
			party: null,
			gender,
			is_desc: isDesc
		});

		if ('error' in response) {
			return [];
		}

		return mapAgeCategory(response);
	};

	const ageSimpleAge = async (
		gp: string | null,
		gender: string | null,
		isDesc: boolean,
		normalized: boolean
	): Promise<StatisticsData[]> => {
		const response = await justPostStatistics<any[]>('age_per_age', {
			legis_period: gp,
			party: null,
			gender,
			is_desc: isDesc
		});

		if ('error' in response) {
			return [];
		}

		return mapAgeCategory(response);
	};

	const legisSimpleAge = async (
		gp: string | null,
		gender: string | null,
		isDesc: boolean,
		normalized: boolean
	): Promise<StatisticsData[]> => {
		const response = await justPostStatistics<any[]>('age_per_legis', {
			legis_period: gp,
			party: null,
			gender,
			is_desc: isDesc
		});

		if ('error' in response) {
			return [];
		}

		return mapAgeCategory(response);
	};

	// Get the appropriate function based on selected category
	const currentFunction = $derived.by(() => {
		switch (selectedCategory) {
			case 'delegate':
				return delegateSimpleAge;
			case 'party':
				return partySimpleAge;
			case 'gender':
				return genderSimpleAge;
			case 'age':
				return ageSimpleAge;
			case 'legis':
				return legisSimpleAge;
			default:
				return delegateSimpleAge;
		}
	});
</script>

<svelte:head>
	{#if headingTag === 'h1'}
		<title>{t('seo.age.title', { parliament: parliament_name() })}</title>
		<meta
			name="description"
			content={t('seo.age.description', { parliament: parliament_name() })}
		/>
	{/if}
</svelte:head>

<Container class="pb-12">
	<div class="mt-2 mb-6">
		<svelte:element this={headingTag} class="text-3xl font-bold sm:text-4xl"
			>{t('statistics.age.h1')}</svelte:element
		>
		<p class="mt-2 text-base text-gray-700 dark:text-gray-300">
			{t('statistics.age.intro')}
		</p>
	</div>

	<StatisticsChartControl
		headingTag={headingTag === 'h1' ? 'h2' : 'h3'}
		height={520}
		makeRequest={currentFunction}
		bind:selectedCategory
		valueLabel={t('statistics.age.valueLabel')}
		normalizedValueLabel={t('statistics.age.normalizedValueLabel')}
		{chartDescriptions}
		filterConfig={{
			showNormalized: false,
			showPeriod: true,
			showGender: true,
			showParty: true
		}}
	/>
</Container>
