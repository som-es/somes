<script lang="ts">
	import { parliament_name } from '$lib/seo/text';
	import { justPostStatistics } from '$lib/api/api';
	import { getParliament } from '$lib/api/parliament';
	import { t } from '$lib/i18n/i18n.svelte';
	import StatisticsChartControl from '$lib/components/Statistics/StatisticsChartControl.svelte';
	import type { StatisticsData } from '$lib/types';
	import { mapAbsencesDelegate, mapAbsencesCategory } from '$lib/api/statistics-adapter';
	import Container from '$lib/components/Layout/Container.svelte';

	let {
		headingTag = 'h1',
		selectedCategory = $bindable('delegate')
	}: { headingTag?: 'h1' | 'h2'; selectedCategory?: string } = $props();

	let selectedCountries: string[] = $state([]);

	const chartDescriptions = $derived({
		'delegate.normalized': t('statistics.absences.desc.delegateNormalized'),
		'delegate.absolute': t('statistics.absences.desc.delegateAbsolute'),
		'party.normalized': t('statistics.absences.desc.partyNormalized'),
		'party.absolute': t('statistics.absences.desc.partyAbsolute'),
		'gender.normalized': t('statistics.absences.desc.genderNormalized'),
		'gender.absolute': t('statistics.absences.desc.genderAbsolute'),
		'age.normalized': t('statistics.absences.desc.ageNormalized'),
		'age.absolute': t('statistics.absences.desc.ageAbsolute'),
		'legis.normalized': t('statistics.absences.desc.legisNormalized'),
		'legis.absolute': t('statistics.absences.desc.legisAbsolute'),
		'line.normalized': t('statistics.absences.desc.lineNormalized'),
		'line.absolute': t('statistics.absences.desc.lineAbsolute'),
		'donut.normalized': t('statistics.absences.desc.donutNormalized'),
		'donut.absolute': t('statistics.absences.desc.donutAbsolute')
	});

	const delegateSimpleAbsences = async (
		gp: string | null,
		gender: string | null,
		isDesc: boolean,
		normalized: boolean
	): Promise<StatisticsData[]> => {
		const response = await justPostStatistics<any[]>('absences_per_delegate', {
			legis_period: gp,
			party: null,
			gender,
			countries: selectedCountries,
			is_desc: isDesc,
			normalized: normalized
		});

		if ('error' in response) {
			return [];
		}

		return mapAbsencesDelegate(response, normalized);
	};

	const partySimpleAbsences = async (
		gp: string | null,
		gender: string | null,
		isDesc: boolean,
		normalized: boolean
	): Promise<StatisticsData[]> => {
		const response = await justPostStatistics<any[]>('absences_per_party', {
			legis_period: gp,
			party: null,
			gender,
			countries: selectedCountries,
			is_desc: isDesc,
			normalized: normalized
		});

		if ('error' in response) {
			return [];
		}

		return mapAbsencesCategory(response, normalized);
	};

	const genderSimpleAbsences = async (
		gp: string | null,
		gender: string | null,
		isDesc: boolean,
		normalized: boolean
	): Promise<StatisticsData[]> => {
		const response = await justPostStatistics<any[]>('absences_per_gender', {
			legis_period: gp,
			party: null,
			gender,
			countries: selectedCountries,
			is_desc: isDesc,
			normalized: normalized
		});

		if ('error' in response) {
			return [];
		}

		return mapAbsencesCategory(response, normalized);
	};

	const ageSimpleAbsences = async (
		gp: string | null,
		gender: string | null,
		isDesc: boolean,
		normalized: boolean
	): Promise<StatisticsData[]> => {
		const response = await justPostStatistics<any[]>('absences_per_age', {
			legis_period: gp,
			party: null,
			gender,
			countries: selectedCountries,
			is_desc: isDesc,
			normalized: normalized
		});

		if ('error' in response) {
			return [];
		}

		return mapAbsencesCategory(response, normalized);
	};

	const legisSimpleAbsences = async (
		gp: string | null,
		gender: string | null,
		isDesc: boolean,
		normalized: boolean
	): Promise<StatisticsData[]> => {
		const response = await justPostStatistics<any[]>('absences_per_legis', {
			legis_period: gp,
			party: null,
			gender,
			countries: selectedCountries,
			is_desc: isDesc,
			normalized: normalized
		});

		if ('error' in response) {
			return [];
		}

		return mapAbsencesCategory(response, normalized);
	};

	// Get the appropriate function based on selected category
	const currentFunction = $derived.by(() => {
		switch (selectedCategory) {
			case 'delegate':
				return delegateSimpleAbsences;
			case 'party':
				return partySimpleAbsences;
			case 'gender':
				return genderSimpleAbsences;
			case 'age':
				return ageSimpleAbsences;
			case 'legis':
				return legisSimpleAbsences;
			default:
				return delegateSimpleAbsences;
		}
	});
</script>

<svelte:head>
	{#if headingTag === 'h1'}
		<title>{t('seo.absences.title', { parliament: parliament_name() })}</title>
		<meta
			name="description"
			content={t('seo.absences.description', { parliament: parliament_name() })}
		/>
	{/if}
</svelte:head>

<Container class="pb-12">
	<div class="mt-2 mb-6">
		<svelte:element this={headingTag} class="text-3xl font-bold sm:text-4xl"
			>{t('statistics.absences.h1')}</svelte:element
		>
		<p class="mt-2 text-base text-gray-700 dark:text-gray-300">
			{t('statistics.absences.intro', {
				sessions: t(`statistics.sessions.${getParliament()}`)
			})}
		</p>
	</div>

	<StatisticsChartControl
		statistic="absences"
		headingTag={headingTag === 'h1' ? 'h2' : 'h3'}
		height={520}
		makeRequest={currentFunction}
		bind:selectedCategory
		bind:selectedCountries
		valueLabel={t('statistics.absences.valueLabel')}
		normalizedValueLabel={t('statistics.absences.normalizedValueLabel')}
		{chartDescriptions}
	/>
</Container>
