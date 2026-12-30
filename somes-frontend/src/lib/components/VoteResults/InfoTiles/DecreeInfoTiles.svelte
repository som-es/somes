<script lang="ts">
	import type { Decree } from '$lib/components/Delegates/Decrees/types';
	import Square from '$lib/components/UI/Square.svelte';
	import { dashDateToDotDate } from '$lib/date';
	import { t } from '$lib/i18n/i18n.svelte';

	let { decree, isCenter = false }: { decree: Decree; isCenter?: boolean } = $props();
</script>

<div class="flex flex-wrap {isCenter ? 'justify-center' : ''} info-item gap-3">
	<Square class="min-w-[250px]!">
		<div class="cursor-pointer text-center text-lg">
			{decree.ministrial_issuer}
		</div>
		<span class="text-xl font-bold">{t('infoTile.ministry')}</span>
	</Square>
	<Square>
		<div class="text-lg font-bold">
			{dashDateToDotDate(decree.publication_date.split('T')[0].toString())}
		</div>
		<div>{t('infoTile.publishedOn')}</div>
	</Square>
</div>
