<script lang="ts">
	import { t } from '$lib/i18n/i18n.svelte';
	import { errorToNull } from '$lib/api/api';
	import Calendar from '../Calendar/Calendar.svelte';
	import type { Day } from '../Calendar/types';
	import { plenar_dates, type PlenarDate } from './api';

	const date = new Date();
	let year = $state(date.getFullYear());
	let month = $state(date.getMonth());

	const months = $derived([
		t('months.jan'),
		t('months.feb'),
		t('months.mar'),
		t('months.apr'),
		t('months.may'),
		t('months.jun'),
		t('months.jul'),
		t('months.aug'),
		t('months.sep'),
		t('months.oct'),
		t('months.nov'),
		t('months.dec')
	]);

	// The API returns the sessions of the surrounding months too, so the dates of
	// the previous month stay usable until the new ones arrive.
	let plenarDates: PlenarDate[] = $state([]);

	// Only depends on month and year, never waits for the request.
	let days: Day[] = $derived.by(() => {
		const sessionDays = new Set(
			plenarDates.map((date) => new Date(date.date_and_time).toDateString())
		);
		const days: Day[] = [];
		const daysInMonth = new Date(year, month + 1, 0).getDate();
		for (let day = 1; day <= daysInMonth; day++) {
			const date = new Date(year, month, day);
			if (date.getDay() === 0 || date.getDay() === 6) continue;
			const item = sessionDays.has(date.toDateString())
				? {
						title: t('calendar.plenarySession'),
						classes: 'badge text-xs bg-tertiary-500 text-black'
					}
				: null;
			days.push({ name: day.toString(), enabled: true, date, item });
		}
		return days;
	});

	$effect(() => {
		let outdated = false;
		plenar_dates(`${year}-${month + 1}-1`).then((dates) => {
			const newDates = errorToNull(dates);
			if (!outdated && newDates !== null) plenarDates = newDates;
		});
		return () => (outdated = true);
	});

	function mod(n: number, m: number) {
		return ((n % m) + m) % m;
	}
</script>

<Calendar
	bind:month
	bind:year
	title={`${months[month % 12]} ${year}`}
	leftTitle={months[mod(month - 1, 12)]}
	rightTitle={months[(month + 1) % 12]}
	{days}
	headers={t('calendar.weekdays').split(' ')}
/>
