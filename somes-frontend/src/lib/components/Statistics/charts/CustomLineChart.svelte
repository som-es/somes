<script lang="ts">
	import { LineChart } from 'layerchart';
	import { partyColors } from '$lib/partyColor';
	import { formatTick, formatValue, periodRank, type ValueType } from '../helpers';

	type ChartItem = {
		category: string;
		value: number;
		party: string;
		color: string;
		valueLabel: string;
		metadata?: Record<string, any>;
	};

	let {
		data,
		height = 520,
		selectedCategory,
		metricLabel,
		valueType = 'number'
	}: {
		data: ChartItem[];
		height?: number;
		selectedCategory: string;
		metricLabel: string;
		valueType?: ValueType;
	} = $props();

	let lineData = $derived(
		[...data]
			.sort((a, b) => periodRank(a.category) - periodRank(b.category))
			.map((item) => ({
				period: item.category,
				value: item.value,
				party: item.party
			}))
	);

	const isDuration = $derived(valueType === 'duration');

	const cRange = $derived.by(() => {
		if (selectedCategory === 'delegate') {
			const values = partyColors
				.values()
				.map((key) => key)
				.toArray();
			values.push('grey', 'grey');
			return values;
		}

		return data.map((item) => item.color);
	});
</script>

<div class="p-4" style="height: {height}px;">
	<LineChart
		data={lineData}
		x="period"
		y="value"
		c="party"
		{cRange}
		padding={{ left: 64, right: 24, top: 24, bottom: 48 }}
		props={{
			xAxis: {
				tickLabelProps: {
					class: 'fill-black dark:fill-white stroke-none text-xs font-semibold'
				}
			},
			tooltip: {
				item: {
					label: metricLabel,
					...(isDuration && {
						format: (value: number | string) =>
							typeof value === 'number' ? formatValue(value, valueType) : value
					})
				}
			},
			yAxis: {
				...(isDuration && { format: (value: number) => formatTick(value, valueType) }),
				tickLabelProps: {
					class: 'fill-black dark:fill-white stroke-none text-xs font-semibold'
				}
			}
		}}
	/>
</div>
