<script lang="ts">
	import { t } from '$lib/i18n/i18n.svelte';

	let { title, ...props } = $props();
</script>

<button {...props} class="group flex gap-1 rounded-lg bg-primary-300 px-2 py-1 dark:bg-primary-500">
	<span class="text-base font-semibold">{title ?? t('ui.moreDetails')}</span>
	<span class="text-base font-semibold transition-transform group-hover:translate-x-1">&#8594;</span
	>
</button>
