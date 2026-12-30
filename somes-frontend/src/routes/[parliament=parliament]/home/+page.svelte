<script lang="ts">
	import type { GovProposalDelegate, Topic, UniqueTopic, VoteResult } from '$lib/types';
	import Container from '$lib/components/Layout/Container.svelte';
	import { cachedUserTopics } from '$lib/caching/user_topics_cache.svelte';
	import NextSessionInfo from '$lib/components/PlenarySessions/NextSessionInfo.svelte';
	import VolksbegehrenReminder from '$lib/components/Volksbegehren/VolksbegehrenReminder.svelte';
	import { dashDateToDotDate } from '$lib/date';
	import LatestProposals from '$lib/components/Proposals/Latest/LatestProposals.svelte';
	import SessionActivityOverview from '$lib/components/PlenarySessions/SessionActivityOverview.svelte';
	import type { PageProps } from './$types';
	import { errorToNull } from '$lib/api/api';
	import VoteSimulator from '$lib/components/VoteResults/Simulator/VoteSimulator.svelte';
	import VoteResultExpandableBar from '$lib/components/VoteResults/Expandable/VoteResultExpandableBar.svelte';
	import { convertVoteResultFilterToUrl } from '$lib/components/VoteResults/Expandable/urlConversion';
	import {
		currentDecreeFilterStore,
		currentGovProposalFilterStore,
		currentVoteResultFilterStore
	} from '$lib/stores/stores';
	import { convertGovPropFilterToUrl } from '$lib/components/Proposals/urlConversion';
	import type { DecreeDelegate } from '$lib/components/Delegates/Decrees/types';
	import DecreeBar from '$lib/components/Delegates/Decrees/DecreeBar.svelte';
	import { convertDecreeFilterToUrl } from '$lib/components/Decrees/urlConversion';
	import { t } from '$lib/i18n/i18n.svelte';
	import ParliamentHint from '$lib/components/Parliaments/ParliamentHint.svelte';

	let { data }: PageProps = $props();

	let voteResults: VoteResult[] | null = $derived(errorToNull(data.latestVotes));
	let govProposals: GovProposalDelegate[] | null = $derived(
		errorToNull(data.latestMinisterialProposals)
	);

	let decrees: DecreeDelegate[] | null = $derived(errorToNull(data.latestDelegateDecrees));
	let latestSessionActivity = $derived(errorToNull(data.latestSessionActivity));

	const PREVIEW_COUNT = 3;
	let expanded = $state({
		userVotes: false,
		userProposals: false,
		userDecrees: false,
		proposals: false,
		decrees: false
	});
	let userVoteResults: VoteResult[] | null = $state(null);
	let userGovProposals: GovProposalDelegate[] | null = $state(null);
	let userDecrees: DecreeDelegate[] | null = $state(null);

	function hasFavorites(favoriteTopics: UniqueTopic[], entryTopics: Topic[]): boolean {
		for (let i = 0; i < entryTopics.length; i++) {
			for (let j = 0; j < favoriteTopics.length; j++) {
				if (entryTopics[i].topic == favoriteTopics[j].topic) {
					return true;
				}
			}
		}
		return false;
	}

	$effect(() => {
		void data.parliament;
		async function loadUserTopics() {
			const userTopics = await cachedUserTopics();
			const tempVoteResults = structuredClone($state.snapshot(voteResults));
			const tempGovProposals = structuredClone($state.snapshot(govProposals));
			const tempDecrees = structuredClone($state.snapshot(decrees));
			if (userTopics && tempVoteResults && tempGovProposals && tempDecrees) {
				voteResults = [];
				userVoteResults = tempVoteResults.filter((voteResult) => {
					if (hasFavorites(userTopics, voteResult.eurovoc_topics)) {
						return true;
					}
					voteResults?.push(voteResult);
					return false;
				});
				voteResults = voteResults;
				govProposals = [];
				userGovProposals = tempGovProposals.filter((govProp) => {
					if (
						hasFavorites(
							userTopics,
							govProp.gov_proposal.eurovoc_topics.length > 0
								? govProp.gov_proposal.eurovoc_topics
								: (govProp.gov_proposal.ai_summary?.full_summary.topics?.map((topic) => {
										return { topic };
									}) ?? [])
						)
					) {
						return true;
					}
					govProposals?.push(govProp);
					return false;
				});
				govProposals = govProposals;
				decrees = [];
				userDecrees = tempDecrees.filter((decree) => {
					if (
						hasFavorites(
							userTopics,
							decree.decree.ai_summary?.full_summary.topics.map((topic) => {
								return { topic };
							}) ?? []
						)
					) {
						return true;
					}
					decrees?.push(decree);
					return false;
				});
				decrees = decrees;
			} else {
				voteResults = tempVoteResults;
				govProposals = tempGovProposals;
				decrees = tempDecrees;
			}
		}

		loadUserTopics();
	});

	const voteDate: string | null = $derived.by(() => {
		if (voteResults == null) return null;
		const first = voteResults.at(0);
		if (first == null) return null;
		return first.legislative_initiative.nr_plenary_activity_date;
	});

	const nextPlenarySessionDateStr = $derived(
		errorToNull(data.nextPlenarDate)?.date_and_time?.toString()
	);
	const voteResultUrl = $derived(
		convertVoteResultFilterToUrl(currentVoteResultFilterStore.value, '', undefined, true)
	);
	const ministerialHistoryUrl = $derived(
		convertGovPropFilterToUrl(currentGovProposalFilterStore.value, '', undefined)
	);
	const decreeHistoryUrl = $derived(
		convertDecreeFilterToUrl(currentDecreeFilterStore.value, '', undefined)
	);
</script>

<svelte:head>
	<title
		>{t('home.meta.title', {
			parliament: t(data.parliament === 'eu' ? 'seo.parliament.eu' : 'seo.parliament.at')
		})}</title
	>
	<meta
		name="description"
		content={t('home.meta.description', {
			parliament: t(data.parliament === 'eu' ? 'seo.parliament.eu' : 'seo.parliament.at')
		})}
	/>
</svelte:head>

{#snippet expandButton(list: keyof typeof expanded, count: number)}
	{#if count > PREVIEW_COUNT}
		<button
			class="mt-3 text-base text-gray-800 hover:text-black dark:text-gray-300 dark:hover:text-white"
			aria-expanded={expanded[list]}
			onclick={() => (expanded[list] = !expanded[list])}
		>
			{expanded[list] ? t('emphasis.less') : `${t('emphasis.more')} (${count - PREVIEW_COUNT})`}
		</button>
	{/if}
{/snippet}

<Container>
	{#if data.parliament == 'at'}
		<ParliamentHint />
		<NextSessionInfo {nextPlenarySessionDateStr} />
		<VolksbegehrenReminder week={data.volksbgWeek} />
	{/if}
	<SessionActivityOverview
		overview={latestSessionActivity}
		plenarySessions={data.plenarySessions}
		parliament={data.parliament}
	/>
	{#if data.simulator}
		<div class="mt-6">
			<VoteSimulator {...data.simulator} allSeats={data.allSeats} />
		</div>
	{/if}
	<h1 class="mt-6 px-1 pt-2 text-3xl font-bold sm:p-0 sm:text-4xl">{t('home.latestVotes')}</h1>
	<span class="mb-2 ml-1 block text-base text-gray-800 sm:mt-1 sm:ml-0 dark:text-gray-200">
		{#if voteDate}
			{t('home.votedOn')} {dashDateToDotDate(voteDate)}
		{/if}
	</span>
	<!-- User Interests -->
	{#if userVoteResults && userVoteResults.length > 0}
		<h2 class="text-xl font-semibold sm:text-2xl">{t('home.byInterest')}</h2>
		<div class="mt-2 flex flex-col gap-5">
			{#each expanded.userVotes ? userVoteResults : userVoteResults.slice(0, PREVIEW_COUNT) as voteResult}
				<VoteResultExpandableBar {voteResult} class="" />
			{/each}
		</div>
		{@render expandButton('userVotes', userVoteResults.length)}
		<h2 class="mt-5 text-xl font-semibold sm:text-2xl">{t('home.other')}</h2>
	{/if}
	{#if voteResults}
		<div class="mt-2 flex flex-col gap-5">
			{#each voteResults.slice(0, 3) as voteResult}
				<VoteResultExpandableBar {voteResult} class="" />
			{/each}
		</div>
		<div class="mt-3">
			<a
				href={voteResultUrl.href}
				class="group flex w-fit items-center gap-1 text-base text-gray-800 hover:text-black dark:text-gray-300 dark:hover:text-white"
			>
				{t('home.moreVotes')}
				<span class="transition-transform group-hover:translate-x-1">→</span>
			</a>
		</div>
	{:else}
		<section class="w-full animate-pulse card">
			<div class="space-y-4 p-4">
				<div class="placeholder"></div>
				<div class="grid grid-cols-3 gap-8">
					<div class="placeholder"></div>
					<div class="placeholder"></div>
					<div class="placeholder"></div>
				</div>
				<div class="grid grid-cols-4 gap-4">
					<div class="placeholder"></div>
					<div class="placeholder"></div>
					<div class="placeholder"></div>
					<div class="placeholder"></div>
				</div>
				<div class="grid grid-cols-3 gap-8">
					<div class="placeholder"></div>
					<div class="placeholder"></div>
					<div class="placeholder"></div>
				</div>
				<div class="grid grid-cols-2 gap-5">
					<div class="placeholder"></div>
					<div class="placeholder"></div>
				</div>
				<div class="grid grid-cols-3 gap-7">
					<div class="placeholder"></div>
					<div class="placeholder"></div>
					<div class="placeholder"></div>
				</div>
				<div class="grid grid-cols-4 gap-3">
					<div class="placeholder"></div>
					<div class="placeholder"></div>
					<div class="placeholder"></div>
					<div class="placeholder"></div>
				</div>
			</div>
		</section>
	{/if}

	{#if data.parliament == 'at'}
		<h2 class="mt-12 px-1 pt-2 text-3xl font-bold sm:p-0 sm:text-4xl">
			{t('home.ministerialDrafts')}
		</h2>
		{#if govProposals}
			{#if userGovProposals?.length}
				<h2 class="text-xl font-semibold sm:text-2xl">{t('home.byInterest')}</h2>

				<LatestProposals
					govProposals={expanded.userProposals
						? userGovProposals
						: userGovProposals.slice(0, PREVIEW_COUNT)}
				/>
				{@render expandButton('userProposals', userGovProposals.length)}
			{/if}
			{#if userGovProposals?.length}
				<h2 class="mt-2 text-xl font-semibold sm:text-2xl">{t('home.other')}</h2>
			{/if}
			{#if govProposals.length == 0}
				<div class="w-full rounded-lg bg-surface-100-900 p-20 text-center">{t('home.none')}</div>
			{:else}
				<LatestProposals
					govProposals={expanded.proposals ? govProposals : govProposals.slice(0, PREVIEW_COUNT)}
				/>
				{@render expandButton('proposals', govProposals.length)}
			{/if}
			<div class="mt-3">
				<a
					href={ministerialHistoryUrl.href}
					class="group flex w-fit items-center gap-1 text-base text-gray-800 hover:text-black dark:text-gray-300 dark:hover:text-white"
				>
					{t('home.moreMinisterialDrafts')}
					<span class="transition-transform group-hover:translate-x-1">→</span>
				</a>
			</div>
		{:else}
			<section class="w-full animate-pulse card">
				<div class="space-y-4 p-4">
					<div class="placeholder"></div>
					<div class="grid grid-cols-3 gap-8">
						<div class="placeholder"></div>
						<div class="placeholder"></div>
						<div class="placeholder"></div>
					</div>
					<div class="grid grid-cols-4 gap-4">
						<div class="placeholder"></div>
						<div class="placeholder"></div>
						<div class="placeholder"></div>
						<div class="placeholder"></div>
					</div>
				</div>
			</section>
			<section class="mt-1 w-full animate-pulse card">
				<div class="space-y-4 p-4">
					<div class="placeholder"></div>
					<div class="grid grid-cols-3 gap-8">
						<div class="placeholder"></div>
						<div class="placeholder"></div>
						<div class="placeholder"></div>
					</div>
					<div class="grid grid-cols-4 gap-4">
						<div class="placeholder"></div>
						<div class="placeholder"></div>
						<div class="placeholder"></div>
						<div class="placeholder"></div>
					</div>
				</div>
			</section>
		{/if}
		<h2 class="mt-12 px-1 pt-2 text-3xl font-bold sm:p-0 sm:text-4xl">
			{t('home.decrees')}
		</h2>
		{#if decrees}
			{#if userDecrees?.length}
				<h2 class="text-xl font-semibold sm:text-2xl">{t('home.byInterest')}</h2>
				{#each expanded.userDecrees ? userDecrees : userDecrees.slice(0, PREVIEW_COUNT) as decree (decree.decree.ris_id)}
					<DecreeBar
						{decree}
						showDelegate
						coloring="bg-primary-300 hover:bg-primary-400 dark:bg-primary-500 dark:hover:bg-primary-600 dark:text-white"
					/>
				{/each}
				{@render expandButton('userDecrees', userDecrees.length)}
			{/if}
			{#if userDecrees?.length}
				<h2 class="mt-2 text-xl font-semibold sm:text-2xl">{t('home.other')}</h2>
			{/if}
			{#if decrees.length == 0}
				<div class="w-full rounded-lg bg-surface-100-900 p-20 text-center">{t('home.none')}</div>
			{:else}
				{#each expanded.decrees ? decrees : decrees.slice(0, PREVIEW_COUNT) as decree (decree.decree.ris_id)}
					<DecreeBar
						{decree}
						showDelegate
						coloring="bg-primary-300 hover:bg-primary-400 dark:bg-primary-500 dark:hover:bg-primary-600 dark:text-white"
					/>
				{/each}
				{@render expandButton('decrees', decrees.length)}
			{/if}
			<div class="mt-3">
				<a
					href={decreeHistoryUrl.href}
					class="group flex w-fit items-center gap-1 text-base text-gray-800 hover:text-black dark:text-gray-300 dark:hover:text-white"
				>
					{t('home.moreDecrees')}
					<span class="transition-transform group-hover:translate-x-1">→</span>
				</a>
			</div>
		{:else}
			<section class="w-full animate-pulse card">
				<div class="space-y-4 p-4">
					<div class="placeholder"></div>
					<div class="grid grid-cols-3 gap-8">
						<div class="placeholder"></div>
						<div class="placeholder"></div>
						<div class="placeholder"></div>
					</div>
					<div class="grid grid-cols-4 gap-4">
						<div class="placeholder"></div>
						<div class="placeholder"></div>
						<div class="placeholder"></div>
						<div class="placeholder"></div>
					</div>
				</div>
			</section>
			<section class="mt-1 w-full animate-pulse card">
				<div class="space-y-4 p-4">
					<div class="placeholder"></div>
					<div class="grid grid-cols-3 gap-8">
						<div class="placeholder"></div>
						<div class="placeholder"></div>
						<div class="placeholder"></div>
					</div>
					<div class="grid grid-cols-4 gap-4">
						<div class="placeholder"></div>
						<div class="placeholder"></div>
						<div class="placeholder"></div>
						<div class="placeholder"></div>
					</div>
				</div>
			</section>
		{/if}
	{/if}
</Container>
