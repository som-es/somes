import { getLocale, t } from '$lib/i18n/i18n.svelte';

export type ValueType = 'number' | 'duration';

const periodOrder = ['XX', 'XXI', 'XXII', 'XXIII', 'XXIV', 'XXV', 'XXVI', 'XXVII', 'XXVIII'];
const durationSteps = [1, 5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600];

function romanToNumber(value: string) {
	const romanValues: Record<string, number> = {
		I: 1,
		V: 5,
		X: 10,
		L: 50,
		C: 100,
		D: 500,
		M: 1000
	};
	let total = 0;
	let previous = 0;
	for (const char of value.toUpperCase().split('').reverse()) {
		const current = romanValues[char];
		if (!current) return null;
		total += current < previous ? -current : current;
		previous = current;
	}
	return total;
}

export function periodRank(gp: string) {
	const knownIndex = periodOrder.indexOf(gp);
	if (knownIndex !== -1) return knownIndex;
	return Number(gp) || (romanToNumber(gp) ?? Number.MIN_SAFE_INTEGER);
}

export function displayLabel(raw: string): string {
	switch (raw) {
		case 'm':
			return t('statistics.men');
		case 'f':
			return t('statistics.women');
		case 'Unknown':
		case 'Unbekannt':
			return t('statistics.unknown');
		case 'Regierungsmitglied':
			return t('statistics.governmentMember');
		default:
			return raw;
	}
}

function formatNumber(value: number) {
	const abs = Math.abs(value);
	const maximumFractionDigits = abs >= 100 ? 0 : abs >= 10 ? 1 : 2;
	return new Intl.NumberFormat(getLocale() === 'de' ? 'de-AT' : 'en-GB', {
		maximumFractionDigits,
		minimumFractionDigits: 0
	}).format(value);
}

export function formatValue(value: number, type: ValueType = 'number') {
	if (type === 'number') return formatNumber(value);

	const seconds = Math.round(value);
	if (seconds < 3600) {
		return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')} min`;
	}
	const totalMinutes = Math.round(seconds / 60);
	const minutes = totalMinutes % 60;
	const hours = `${formatNumber(Math.floor(totalMinutes / 60))} h`;
	return minutes > 0 ? `${hours} ${minutes} min` : hours;
}

export function formatTick(value: number, type: ValueType = 'number') {
	if (type === 'duration' && value === 0) return '0';
	if (type === 'duration' && value < 3600 && value % 60 === 0) return `${value / 60} min`;
	return formatValue(value, type);
}

export function tickStep(value: number, type: ValueType = 'number') {
	if (type === 'duration') {
		return durationSteps.find((step) => step >= value) ?? Math.ceil(niceCeil(value / 3600)) * 3600;
	}
	if (value <= 0) return 1;
	const power = Math.pow(10, Math.floor(Math.log10(value)));
	const scaled = value / power;
	if (scaled >= 5) return 5 * power;
	if (scaled >= 2) return 2 * power;
	return power;
}

function niceCeil(value: number) {
	const power = Math.pow(10, Math.floor(Math.log10(value)));
	return ([1, 2, 5].find((factor) => factor * power >= value) ?? 10) * power;
}
