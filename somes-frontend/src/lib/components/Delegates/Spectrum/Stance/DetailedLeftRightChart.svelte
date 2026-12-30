<script lang="ts">
	import { t } from '$lib/i18n/i18n.svelte';
	import ModalCloseButton from '$lib/components/UI/ModalCloseButton.svelte';
	import type { StanceTopicScore } from '$lib/types';
	import { Dialog } from 'bits-ui';
	import LeftRightSvg from './LeftRightSvg.svelte';

	interface Props {
		stances: StanceTopicScore[];
	}

	let { stances }: Props = $props();
</script>

<div class="card p-4 sm:p-8">
	<div class="flex items-start justify-between gap-2">
		<span class="min-w-0 flex-1 text-xl font-bold lg:text-2xl"
			>{t('spectrum.stance.tab.richtung')}</span
		>
		<Dialog.Close>
			<ModalCloseButton />
		</Dialog.Close>
	</div>

	<span class="text-base sm:text-lg">{t('spectrum.stance.byTopic')}</span>

	<div class="mt-4 w-full overflow-x-auto">
		<LeftRightSvg {stances} />
	</div>
</div>
