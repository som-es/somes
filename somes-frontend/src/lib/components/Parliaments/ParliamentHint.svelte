<script lang="ts">
	import { onMount } from 'svelte';
	import euFlagIcon from '$lib/assets/parliament_switch/EU_map_flag.svg?raw';
	import { t } from '$lib/i18n/i18n.svelte';

	const STORAGE_KEY = 'parliamentHintDismissed';

	let visible = $state(false);

	onMount(() => {
		try {
			visible = localStorage.getItem(STORAGE_KEY) !== 'true';
		} catch {
			visible = true;
		}
	});

	function dismiss() {
		visible = false;
		try {
			localStorage.setItem(STORAGE_KEY, 'true');
		} catch {
			return;
		}
	}
</script>

{#if visible}
	<aside
		class="mt-3 flex w-full items-center gap-2 rounded-xl bg-primary-300 p-3 shadow-md dark:bg-primary-500"
	>
		<div class="flex flex-1 flex-wrap items-center justify-between gap-4">
			<div class="flex">
				<div class="mr-2 flex w-12 shrink-0 items-center justify-center">
					<div class="h-10 w-10 [&_svg]:h-full [&_svg]:w-full" aria-hidden="true">
						{@html euFlagIcon}
					</div>
				</div>
				<div>
					<div class="text-xl font-bold">{t('parliamentHint.title')}</div>
					<span class="text-base text-gray-800 dark:text-gray-200">
						{t('parliamentHint.text')}
					</span>
				</div>
			</div>
			<a href="/eu/home" class="preset-filled btn bg-primary-500 text-white dark:bg-surface-500">
				{t('parliamentHint.link')}
			</a>
		</div>
		<button
			type="button"
			class="shrink-0 cursor-pointer px-2 text-xl text-gray-700 transition-colors select-none hover:text-black dark:text-gray-300 dark:hover:text-white"
			aria-label={t('app.banner.close')}
			title={t('app.banner.close')}
			onclick={dismiss}
		>
			✕
		</button>
	</aside>
{/if}
