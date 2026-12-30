import type { Parliament } from '$lib/api/parliament';

export const STATISTICS = [
	'speech-time',
	'total-speeches',
	'absences',
	'activity',
	'call-to-orders',
	'age',
	'orientation'
] as const;

export type Statistic = (typeof STATISTICS)[number];

interface StatisticSupport {
	unsupportedCategories?: string[];
	unsupportedPeriods?: string[];
}

/** `false` = no data for this parliament, missing entry = everything is supported. */
const SUPPORT: Record<Parliament, Partial<Record<Statistic, StatisticSupport | false>>> = {
	at: {},
	eu: {
		'speech-time': { unsupportedCategories: ['age'], unsupportedPeriods: ['7', '8'] },
		'total-speeches': { unsupportedCategories: ['age'], unsupportedPeriods: ['7', '8'] },
		absences: { unsupportedCategories: ['age'], unsupportedPeriods: ['7'] },
		activity: false,
		'call-to-orders': false,
		age: false,
		orientation: false
	}
};

export function hasStatistic(parliament: Parliament, statistic: Statistic): boolean {
	return SUPPORT[parliament][statistic] !== false;
}

export function statisticSupport(parliament: Parliament, statistic: Statistic): StatisticSupport {
	return SUPPORT[parliament][statistic] || {};
}

export function statisticPath(statistic: Statistic): string {
	return `/statistics/${statistic.replaceAll('-', '_')}`;
}

export function unsupportedStatistic(pathname: string): Statistic | null {
	const parliament: Parliament = pathname.startsWith('/eu/') ? 'eu' : 'at';
	const path = pathname.replace(/\/$/, '');
	return (
		STATISTICS.find(
			(statistic) =>
				path === `/${parliament}${statisticPath(statistic)}` && !hasStatistic(parliament, statistic)
		) ?? null
	);
}
