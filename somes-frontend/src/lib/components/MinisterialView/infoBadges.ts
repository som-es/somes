import { getLocale } from '$lib/i18n/i18n.svelte';

export function ministerialInfoBadges(
	issuer: string | null,
	date: string,
	gp: string | null,
	locale: string = getLocale() === 'de' ? 'de-AT' : 'en-AT'
): string[] {
	return [
		issuer,
		new Date(date).toLocaleDateString(locale, {
			day: '2-digit',
			month: '2-digit',
			year: 'numeric',
			timeZone: 'Europe/Vienna'
		}),
		gp
	].filter((x) => x !== null) as string[];
}
