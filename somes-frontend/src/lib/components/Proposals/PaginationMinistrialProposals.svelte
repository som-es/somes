<script lang="ts">
	import type { GovPropFilter, GovProposalsWithMaxPage } from '$lib/types';
	import { onMount, untrack } from 'svelte';
	import Pagination from '../Pagination.svelte';
	import ExpandablePlaceholder from '../VoteResults/Expandable/Placeholders/ExpandablePlaceholder.svelte';
	import { currentGovProposalFilterStore } from '$lib/stores/stores';
	import GovProposalExpandableBar from './Latest/GovProposalExpandableBar.svelte';
	import { type GenericFilterGroup } from '../Filtering/types';
	import SearchBar from '../Filtering/SearchBar.svelte';
	import { SvelteSet } from 'svelte/reactivity';
	import GenericFilters from '../Filtering/GenericFilters.svelte';
	import { cachedAllLegisPeriods } from '$lib/caching/legis_periods';
	import { page } from '$app/state';
	import { errorToNull, get_eurovoc_topics } from '$lib/api/api';
	import SortPopover from '../Filtering/SortPopover.svelte';
	import MultiValuesFilter from '../Filtering/MultiValuesFilter.svelte';
	import { convertGovPropFilterToUrl, govPropFilterFromParams } from './urlConversion';
	import { createListNavigation } from '$lib/listNavigation';
	import { sortOrderFromParams, type SortOrder } from '$lib/listParams';
	import DateRangeSnippet from '../Filtering/GenericFilterSnippets/DataRangeSnippet.svelte';
	import TopicFilter from '../Filtering/TopicFilter.svelte';
	import { t } from '$lib/i18n/i18n.svelte';
	import { localeStore } from '$lib/i18n/i18n.svelte';
	import { createFilterGroup } from '../Filtering/filterGroup.svelte';

	interface Props {
		govProposals: GovProposalsWithMaxPage;
		selectedGp: string | null;
		departmentsPerGp: Record<string, string[]>;
	}

	let { govProposals, selectedGp, departmentsPerGp }: Props = $props();

	let genericFilters: [GenericFilterGroup<boolean>, GenericFilterGroup<string>] = $state([
		createFilterGroup<boolean>({
			title: () => t('filter.votingStatus'),
			hidden: () => false,
			options: () => [
				{ title: t('filterOption.any'), value: undefined },
				{ title: t('filter.votingWith'), value: true },
				{ title: t('filter.votingWithout'), value: false }
			]
		}),
		createFilterGroup<string>({
			title: () => t('filter.date'),
			hidden: () => false,
			advanced: true,
			id: 'dateRange',
			data: { dateFrom: '', dateTo: '' },
			options: () => []
		})
	]);

	let periodOptions: string[] = $state([]);
	let legisPeriodFilter = $state(
		createFilterGroup<string>({
			title: () => t('filter.legislaturePeriod'),
			hidden: () => false,
			initialValue: 'all',
			options: () => [
				{ title: t('filterOption.all'), value: 'all' },
				...periodOptions.map((gp) => ({ title: gp, value: gp }))
			]
		})
	);

	let searchValue = $state(page.url.searchParams.get('search') ?? '');
	let sortOrder: SortOrder = $state(sortOrderFromParams(page.url.searchParams));

	let updatedAt = $derived.by(() => {
		const locale = localeStore.value === 'de' ? 'de-AT' : 'en-AT';
		return govProposals.updated_at
			? new Intl.DateTimeFormat(locale, {
					day: '2-digit',
					month: '2-digit',
					year: 'numeric'
				}).format(new Date(govProposals.updated_at))
			: t('date.unknown');
	});

	let currentPage: number | undefined = $state(undefined);
	let selectedTopics: SvelteSet<string> = $state(new SvelteSet());
	let selectedDepartments: SvelteSet<string> = $state(new SvelteSet());

	let departments = $derived.by(() => {
		if (selectedGp) {
			return departmentsPerGp[selectedGp];
		} else {
			const departments: string[] = [];
			const departmentSet = new Set();
			const keys = Object.keys(departmentsPerGp).sort().reverse();
			keys.forEach((key) => {
				departmentsPerGp[key].forEach((department) => {
					if (!departmentSet.has(department)) {
						departmentSet.add(department);
						departments.push(department);
					}
				});
			});
			return departments;
		}
	});

	let previousPeriod: string | undefined = 'all';
	$effect(() => {
		const period = legisPeriodFilter.activeValue;
		if (period === previousPeriod) return;
		previousPeriod = period;
		untrack(() => {
			selectedDepartments = new SvelteSet();
		});
	});

	onMount(() => {
		const fromUrl = page.url.search !== '';
		const initialFilter = fromUrl
			? govPropFilterFromParams(page.url.searchParams)
			: currentGovProposalFilterStore.value;
		if (initialFilter !== null) {
			if (initialFilter.has_vote_result !== null)
				genericFilters[0].activeValue = initialFilter.has_vote_result;
			if (initialFilter.legis_period) {
				previousPeriod = initialFilter.legis_period;
				legisPeriodFilter.activeValue = previousPeriod;
			}
			if (initialFilter.topics !== null) {
				selectedTopics = new SvelteSet(initialFilter.topics);
			}
			if (initialFilter.departments !== null) {
				selectedDepartments = new SvelteSet(initialFilter.departments);
			}
			if (initialFilter.date_from) genericFilters[1].data!.dateFrom = initialFilter.date_from;
			if (initialFilter.date_to) genericFilters[1].data!.dateTo = initialFilter.date_to;
			if (!fromUrl && initialFilter.page) {
				if (initialFilter.page > (govProposals?.max_page ?? 1)) {
					currentPage = 1;
				} else {
					currentPage = initialFilter.page;
				}
			}
		}
	});

	const convertAndStoreFilter = () => {
		let filter: GovPropFilter = {
			has_vote_result:
				genericFilters[0].activeValue == undefined ? null : genericFilters[0].activeValue,
			legis_period:
				legisPeriodFilter.activeValue == 'all' ? null : (legisPeriodFilter.activeValue ?? null),
			topics: selectedTopics.size > 0 ? [...selectedTopics] : null,
			departments: selectedDepartments.size > 0 ? [...selectedDepartments] : null,
			date_from: genericFilters[1].data?.dateFrom || null,
			date_to: genericFilters[1].data?.dateTo || null,
			page: currentPage ?? null
		};
		currentGovProposalFilterStore.value = filter;
		return filter;
	};

	const navigate = createListNavigation();

	const loadGovProps = () => {
		const nextUrl = convertGovPropFilterToUrl(
			convertAndStoreFilter(),
			searchValue,
			new URL(page.url),
			sortOrder
		);
		navigate(nextUrl);
	};

	const update = () => {
		loadGovProps();
	};

	$effect(() => {
		void searchValue;
		void sortOrder;
		void selectedTopics.size;
		void selectedDepartments.size;
		void genericFilters[0].activeValue;
		void legisPeriodFilter.activeValue;
		void genericFilters[1].data?.dateFrom;
		void genericFilters[1].data?.dateTo;

		if (govProposals && (currentPage ?? 1) > govProposals.max_page) {
			currentPage = 1;
		}
		untrack(update);
	});

	$effect(() => {
		genericFilters[1].activeValue =
			genericFilters[1].data?.dateFrom || genericFilters[1].data?.dateTo ? 'set' : undefined;
	});

	$effect(() => {
		if (currentPage) {
			untrack(convertAndStoreFilter);
		}
	});

	let topics: string[] = $state([]);

	onMount(async () => {
		update();

		// Generic filter - Legislative period
		const fetchedPeriods = await cachedAllLegisPeriods();
		if (fetchedPeriods) {
			periodOptions = fetchedPeriods.map((p) => p.gp);
		}

		const eurovocTopics = errorToNull(await get_eurovoc_topics());
		if (eurovocTopics) {
			topics = eurovocTopics.map((topic) => topic.topic);
		}
	});
</script>

<!-- <FiltersAny bind:filters bind:selectedPeriod bind:searchValue {update} /> -->
<span class="mb-2 ml-1 block text-base text-gray-800 sm:mt-1 sm:ml-0 dark:text-gray-300">
	{t('proposals.updatedAt')}
	{updatedAt}
</span>

<div class="mt-7 md:flex">
	<!-- Search bar with inline sort trigger -->
	<SearchBar bind:searchValue>
		{#snippet rightSlot()}
			{#if searchValue.length > 0}
				<SortPopover bind:sortOrder />
			{/if}
		{/snippet}
	</SearchBar>

	<div class="mt-2 flex h-10 w-full gap-2 text-xs sm:text-base md:mt-0 md:ml-2 md:w-auto">
		<MultiValuesFilter
			title={t('filter.ministries')}
			bind:selectedValues={selectedDepartments}
			values={departments}
		/>
		<TopicFilter bind:selectedTopics {topics} />
		{#snippet dateRangeSnippet()}
			<DateRangeSnippet
				bind:dateFrom={genericFilters[1].data!.dateFrom}
				bind:dateTo={genericFilters[1].data!.dateTo}
			/>
		{/snippet}
		<GenericFilters
			bind:genericFilters
			bind:legisPeriodFilter
			snippets={{ dateRange: dateRangeSnippet }}
		/>
	</div>
</div>
<div>
	{#if govProposals}
		<!-- <Pagination bind:page maxPage={govProposals.max_page} /> -->
		{#if govProposals.gov_proposals.length > 0}
			{#each govProposals.gov_proposals as govProposal}
				<GovProposalExpandableBar {govProposal} showDelegate class="" />
			{/each}
		{:else if false}
			{#each { length: 9 } as _}
				<ExpandablePlaceholder class="my-4" />
			{/each}
		{:else}
			{t('pagination.noResults')}
		{/if}
		<div class="float-right">
			<Pagination bind:currentPage maxPage={govProposals.max_page} />
		</div>
	{:else}
		{#each { length: 9 } as _}
			<ExpandablePlaceholder class="my-4" />
		{/each}
		<!-- <CenterPrograssRadial /> -->
	{/if}
</div>
