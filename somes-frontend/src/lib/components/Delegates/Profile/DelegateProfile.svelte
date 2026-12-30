<script lang="ts">
	import downArrowIcon from '$lib/assets/misc_icons/down-arrow.svg?raw';
	import { t } from '$lib/i18n/i18n.svelte';
	import { delegateProfileSentences, type DelegateProfileInput } from './profileText';

	let props: DelegateProfileInput = $props();

	const COLLAPSIBLE_TEXT_LENGTH = 200;

	let text = $derived(delegateProfileSentences(props).join(' '));
	let collapsible = $derived(text.length > COLLAPSIBLE_TEXT_LENGTH);
	let expandedDelegateId: number | null = $state(null);
	let expanded = $derived(expandedDelegateId === props.delegate.id);
</script>

{#if text}
	<section class="title-item w-full rounded-xl bg-primary-300 p-5 dark:bg-primary-500">
		<h2 class="text-lg font-bold text-black xl:text-xl dark:text-white">
			{t('delegates.profile.title')}
		</h2>
		<p
			id="delegate-profile-text"
			class="mt-2 text-base text-gray-900 dark:text-gray-100 {collapsible && !expanded
				? 'max-md:line-clamp-4'
				: ''}"
		>
			{text}
		</p>
		{#if collapsible}
			<button
				type="button"
				class="mt-1 flex cursor-pointer items-center gap-2 py-2 text-sm font-semibold text-black md:hidden dark:text-white"
				aria-expanded={expanded}
				aria-controls="delegate-profile-text"
				onclick={() => (expandedDelegateId = expanded ? null : props.delegate.id)}
			>
				{t(expanded ? 'delegates.profile.less' : 'delegates.profile.more')}
				<span
					aria-hidden="true"
					class="h-3 w-3 transition-transform duration-300 [&>svg]:h-full [&>svg]:w-full {expanded
						? 'rotate-180'
						: ''}"
				>
					{@html downArrowIcon}
				</span>
			</button>
		{/if}
		<p class="mt-3 text-xs text-gray-700 dark:text-gray-300">
			{t('delegates.profile.disclaimer')}
		</p>
	</section>
{/if}
