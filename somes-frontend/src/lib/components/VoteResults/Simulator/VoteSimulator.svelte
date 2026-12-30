<script lang="ts">
	import checkmarkIcon from '$lib/assets/misc_icons/checkmark_small.svg?raw';
	import crossmarkIcon from '$lib/assets/misc_icons/crossmark_small.svg?raw';
	import { t } from '$lib/i18n/i18n.svelte';
	import { getPartyColors, partyToColor } from '$lib/partyColor';
	import { isVoteInFavor, totalVotes, votesByPartySize } from '$lib/partyInfavor';
	import type { Delegate, VoteResult } from '$lib/types';
	import VoteParliament2 from '$lib/components/Parliaments/VoteParliament2.svelte';

	interface Props {
		votes: VoteResult[];
		delegates: Delegate[];
		allSeats: Map<string, number[]> | null;
		hasSeatInfo: boolean;
	}

	let { votes, delegates, allSeats, hasSeatInfo }: Props = $props();

	const colors = getPartyColors('at');

	let index = $state(0);
	let revealed = $state(false);
	let choice: boolean | null = $state(null);

	let vote = $derived(votes[index % votes.length]);
	let initiative = $derived(vote.legislative_initiative);
	let accepted = $derived(initiative.accepted === 'a');

	function reveal(own: boolean | null) {
		choice = own;
		revealed = true;
	}

	function next() {
		index += 1;
		revealed = false;
		choice = null;
	}
</script>

{#snippet icon(infavor: boolean, size: string)}
	<span class="inline-block shrink-0 stroke-green-600 dark:stroke-green-400 {size}">
		{@html infavor ? checkmarkIcon : crossmarkIcon}
	</span>
{/snippet}

<section
	aria-labelledby="simulator-title"
	class="rounded-[0.9rem] bg-primary-300 p-5 text-black shadow-md dark:bg-primary-500 dark:text-white"
>
	<div class="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
		<h2 id="simulator-title" class="text-2xl font-bold">{t('simulator.title')}</h2>
		<p class="text-sm">{t('simulator.intro')}</p>
	</div>

	<div
		class="mt-3 grid items-start gap-x-10 gap-y-5 border-t border-primary-500 pt-4 lg:grid-cols-[3fr_2fr] dark:border-primary-300"
	>
		<div class="flex flex-col items-start gap-3" aria-live="polite">
			<div>
				<h3 class="text-xl font-semibold text-balance hyphens-auto">
					{vote.ai_summary?.short_title}
				</h3>
				<p class="mt-1">{vote.ai_summary?.short_summary}</p>
				<p class="mt-1 text-sm">{t('simulator.aiSummary')}</p>
			</div>
			<a
				href="/at/vote_result/{initiative.gp}/{initiative.ityp}/{initiative.inr}"
				class="group inline-flex items-center gap-1 font-semibold"
			>
				{t('simulator.details')}
				<span class="transition-transform group-hover:translate-x-1" aria-hidden="true">→</span>
			</a>

			{#if revealed}
				<p class="mt-2 flex items-center gap-1 text-xl font-bold">
					{@render icon(accepted, '-ml-2 h-8 w-8')}
					{accepted ? t('landing.ticker.accepted') : t('landing.ticker.rejected')}
				</p>
				<ul class="flex flex-wrap gap-x-5 gap-y-2">
					{#if choice !== null}
						<li class="flex items-center gap-1 font-bold">
							{t('simulator.you')}
							{@render icon(choice, 'h-5 w-5')}
						</li>
					{/if}
					{#each votesByPartySize(vote) as party (party.party)}
						{@const infavor = isVoteInFavor(party)}
						<li class="flex items-center gap-1.5">
							<span
								class="h-3 w-3 rounded-full"
								style="background-color: {partyToColor(party.party, colors)}"
							></span>
							{party.party}
							<span class="text-sm tabular-nums">{totalVotes(party)}</span>
							{@render icon(infavor, 'h-5 w-5')}
							<span class="sr-only">
								{infavor ? t('simulator.infavor') : t('simulator.against')}
							</span>
						</li>
					{/each}
				</ul>
				{#if votes.length > 1}
					<button
						class="rounded-container bg-surface-600 px-5 py-2.5 font-semibold text-white transition-colors hover:bg-surface-500 dark:bg-surface-50 dark:text-black dark:hover:bg-surface-100"
						onclick={next}
					>
						{t('simulator.next')}
					</button>
				{/if}
			{:else}
				<div class="mt-2 flex flex-wrap items-center gap-x-5 gap-y-3">
					<span class="text-lg font-bold">{t('simulator.you')}:</span>
					{#each [true, false] as own (own)}
						<button
							class="flex items-center gap-1 text-lg font-semibold underline-offset-4 hover:underline"
							onclick={() => reveal(own)}
						>
							{@render icon(own, 'h-7 w-7')}
							{own ? t('simulator.infavor') : t('simulator.against')}
						</button>
					{/each}
					<button class="text-sm underline underline-offset-4" onclick={() => reveal(null)}>
						{t('simulator.showResult')}
					</button>
				</div>
			{/if}
		</div>

		{#if delegates.length > 0 && allSeats}
			<figure class="mx-auto w-full max-w-md {revealed ? '' : 'max-lg:hidden'}">
				<div
					class="-mt-[10%] -mb-[7%] [--seat-color:var(--color-primary-500)] dark:[--seat-color:var(--color-primary-300)]"
					inert
				>
					<VoteParliament2
						voteResult={revealed ? vote : null}
						{delegates}
						{allSeats}
						gp={initiative.gp}
						parliament="at"
						partyColoring={colors}
						forceColor={revealed ? null : 'var(--seat-color)'}
						againstOpacity={revealed ? 0.3 : 1}
						noSeats={!hasSeatInfo}
						useOffset={hasSeatInfo}
						overrideDelegates
						preview
						enforceSvg
					/>
				</div>
				<figcaption class="text-center text-xs {revealed ? '' : 'invisible'}">
					{t('simulator.seats')}
				</figcaption>
			</figure>
		{/if}
	</div>
</section>
