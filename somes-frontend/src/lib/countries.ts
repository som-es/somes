import { getLocale, type Locale } from './i18n/i18n.svelte';

/**  maps countries to 3digit short nmae **/
const COUNTRY_NAMES: Record<Locale, Record<string, string>> = {
	de: {
		AUT: 'Österreich',
		BEL: 'Belgien',
		BGR: 'Bulgarien',
		CYP: 'Zypern',
		CZE: 'Tschechien',
		DEU: 'Deutschland',
		DNK: 'Dänemark',
		ESP: 'Spanien',
		EST: 'Estland',
		FIN: 'Finnland',
		FRA: 'Frankreich',
		GBR: 'Vereinigtes Königreich',
		GRC: 'Griechenland',
		HRV: 'Kroatien',
		HUN: 'Ungarn',
		IRL: 'Irland',
		ITA: 'Italien',
		LTU: 'Litauen',
		LUX: 'Luxemburg',
		LVA: 'Lettland',
		MLT: 'Malta',
		NLD: 'Niederlande',
		POL: 'Polen',
		PRT: 'Portugal',
		ROU: 'Rumänien',
		SVK: 'Slowakei',
		SVN: 'Slowenien',
		SWE: 'Schweden'
	},
	en: {
		AUT: 'Austria',
		BEL: 'Belgium',
		BGR: 'Bulgaria',
		CYP: 'Cyprus',
		CZE: 'Czechia',
		DEU: 'Germany',
		DNK: 'Denmark',
		ESP: 'Spain',
		EST: 'Estonia',
		FIN: 'Finland',
		FRA: 'France',
		GBR: 'United Kingdom',
		GRC: 'Greece',
		HRV: 'Croatia',
		HUN: 'Hungary',
		IRL: 'Ireland',
		ITA: 'Italy',
		LTU: 'Lithuania',
		LUX: 'Luxembourg',
		LVA: 'Latvia',
		MLT: 'Malta',
		NLD: 'Netherlands',
		POL: 'Poland',
		PRT: 'Portugal',
		ROU: 'Romania',
		SVK: 'Slovakia',
		SVN: 'Slovenia',
		SWE: 'Sweden'
	}
};

export function countryName(alpha3Code: string): string {
	return COUNTRY_NAMES[getLocale()][alpha3Code] ?? alpha3Code;
}

export function countryOptions(): { value: string; label: string }[] {
	const locale = getLocale();
	return Object.entries(COUNTRY_NAMES[locale])
		.map(([value, label]) => ({ value, label }))
		.sort((a, b) => a.label.localeCompare(b.label, locale));
}
