<script lang="ts">
	import { t } from '$lib/i18n/i18n.svelte';
	import { delegateProfileSentences, type DelegateProfileInput } from './profileText';

	let props: DelegateProfileInput = $props();

	let sentences = $derived(delegateProfileSentences(props));
</script>

{#if sentences.length > 0}
	<section class="title-item w-full rounded-xl bg-primary-300 p-5 dark:bg-primary-500">
		<h2 class="text-lg font-bold text-black xl:text-xl dark:text-white">
			{t('delegates.profile.title')}
		</h2>
		<p class="mt-2 text-base text-gray-900 dark:text-gray-100">
			{sentences.join(' ')}
		</p>
		<p class="mt-3 text-xs text-gray-700 dark:text-gray-300">
			{t('delegates.profile.disclaimer')}
		</p>
	</section>
{/if}
