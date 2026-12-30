import { getLocale } from './i18n.svelte';

const ROLES: Record<string, string> = {
	'Abgeordneter zum Nationalrat': 'Member of the National Council',
	'Abgeordnete zum Nationalrat': 'Member of the National Council',
	'Mitglied des Bundesrates': 'Member of the Federal Council',
	'Mitglied des Europäischen Parlaments': 'Member of the European Parliament',
	'Präsident des Nationalrates': 'President of the National Council',
	'Präsidentin des Nationalrates': 'President of the National Council',
	'Zweiter Präsident des Nationalrates': 'Second President of the National Council',
	'Zweite Präsidentin des Nationalrates': 'Second President of the National Council',
	'Dritter Präsident des Nationalrates': 'Third President of the National Council',
	'Dritte Präsidentin des Nationalrates': 'Third President of the National Council',
	'Ordner des Nationalrates': 'Marshal of the National Council',
	'Ordnerin des Nationalrates': 'Marshal of the National Council',
	'Schriftführer des Nationalrates': 'Secretary of the National Council',
	'Schriftführerin des Nationalrates': 'Secretary of the National Council',
	'Präsident des Bundesrates': 'President of the Federal Council',
	'Präsidentin des Bundesrates': 'President of the Federal Council',
	'Vorsitzender des Bundesrates': 'President of the Federal Council',
	'Vorsitzende des Bundesrates': 'President of the Federal Council',
	'Stellvertretender Vorsitzender des Bundesrates': 'Vice President of the Federal Council',
	'Stellvertretende Vorsitzende des Bundesrates': 'Vice President of the Federal Council',
	'Vizepräsident des Bundesrates': 'Vice President of the Federal Council',
	'Vizepräsidentin des Bundesrates': 'Vice President of the Federal Council',
	'Ordner des Bundesrates': 'Marshal of the Federal Council',
	'Ordnerin des Bundesrates': 'Marshal of the Federal Council',
	'Schriftführer des Bundesrates': 'Secretary of the Federal Council',
	'Schriftführerin des Bundesrates': 'Secretary of the Federal Council',
	Bundeskanzler: 'Federal Chancellor',
	Bundeskanzlerin: 'Federal Chancellor',
	Vizekanzler: 'Vice Chancellor',
	Vizekanzlerin: 'Vice Chancellor',
	Bundespräsident: 'Federal President',
	Volksanwalt: 'Ombudsman',
	Volksanwältin: 'Ombudswoman',
	'Bundesminister ohne Portefeuille': 'Federal Minister without portfolio',
	'Bundesministerin ohne Portefeuille': 'Federal Minister without portfolio',
	Regierungsmitglied: 'Member of the government'
};

const DIVISIONS: Record<string, string> = {
	Arbeit: 'Labour',
	Arbeitsmarkt: 'Labour market',
	Asylpolitik: 'Asylum policy',
	Auslandsösterreicher: 'Austrians abroad',
	Aussenpolitik: 'Foreign policy',
	Außenpolitik: 'Foreign policy',
	'Außen- und Europapolitik': 'Foreign and European policy',
	Bauten: 'Building',
	Berufsausbildung: 'Vocational training',
	Bildung: 'Education',
	Biodiversität: 'Biodiversity',
	Bodenschutz: 'Soil protection',
	Budget: 'Budget',
	Bürgerinitiativen: "Citizens' initiatives",
	'Bürger:inneninitiativen': "Citizens' initiatives",
	Datenschutz: 'Data protection',
	Demokratie: 'Democracy',
	Digitalisierung: 'Digitalisation',
	Ehrenamt: 'Volunteering',
	Einsatzorganisationen: 'Emergency services',
	Elementarpädagogik: 'Early childhood education',
	Energie: 'Energy',
	Entrepreneurship: 'Entrepreneurship',
	Entwicklungszusammenarbeit: 'Development cooperation',
	'Entwicklungszusammenarbeit (EZA)': 'Development cooperation',
	EU: 'EU',
	'Europäische Union': 'European Union',
	EZA: 'Development cooperation',
	Familie: 'Family',
	Finanzen: 'Finance',
	Forschung: 'Research',
	Frauen: 'Women',
	Gedenkpolitik: 'Remembrance policy',
	Gemeinden: 'Municipalities',
	Gemeinnützigkeit: 'Non-profit sector',
	Generationen: 'Generations',
	Gesundheit: 'Health',
	Gleichbehandlung: 'Equal treatment',
	Gleichstellung: 'Gender equality',
	Heimatschutz: 'Homeland protection',
	Immunität: 'Immunity',
	Industrie: 'Industry',
	Infrastruktur: 'Infrastructure',
	Inklusion: 'Inclusion',
	Inneres: 'Home affairs',
	Innovation: 'Innovation',
	Integration: 'Integration',
	'Intern. Entwicklung': 'International development',
	Jugend: 'Youth',
	Justiz: 'Justice',
	Katastrophenschutz: 'Disaster protection',
	Kinder: 'Children',
	Kinderrechte: "Children's rights",
	Klima: 'Climate',
	Klimaschutz: 'Climate protection',
	KMU: 'SMEs',
	KMUs: 'SMEs',
	'KMU/EPU': 'SMEs and one-person businesses',
	'kommunale Angelegenheiten': 'Municipal affairs',
	'Kommunale Angelegenheiten': 'Municipal affairs',
	'Konsument:innenschutz': 'Consumer protection',
	Konsumentenschutz: 'Consumer protection',
	Kontrolle: 'Scrutiny',
	Korruptionsbekämpfung: 'Anti-corruption',
	Kultur: 'Culture',
	Kunst: 'Arts',
	Landesverteidigung: 'National defence',
	'Land- und Forstwirtschaft': 'Agriculture and forestry',
	Landwirtschaft: 'Agriculture',
	Lebensmittelsicherheit: 'Food safety',
	Lehre: 'Apprenticeships',
	Lehrlinge: 'Apprentices',
	'LGBTIQ+': 'LGBTIQ+',
	Linksextremismus: 'Left-wing extremism',
	'ländlicher Raum': 'Rural areas',
	Medien: 'Media',
	'Menschen mit Behinderung (Inklusion)': 'People with disabilities (inclusion)',
	'Menschen mit Behinderung': 'People with disabilities',
	'Menschen mit Behinderungen': 'People with disabilities',
	Menschenrechte: 'Human rights',
	Migration: 'Migration',
	Minderheiten: 'Minorities',
	Mobilität: 'Mobility',
	Netzpolitik: 'Internet policy',
	Neutralität: 'Neutrality',
	Pensionen: 'Pensions',
	Petitionen: 'Petitions',
	Pflege: 'Care',
	Rechnungshof: 'Court of Audit',
	Rechtsextremismus: 'Right-wing extremism',
	Regionalpolitik: 'Regional policy',
	'Religionspolitischer Sprecher': 'Religious affairs',
	Senioren: 'Senior citizens',
	'Senior:innen': 'Senior citizens',
	Sicherheit: 'Security',
	Soziales: 'Social affairs',
	Sport: 'Sport',
	Standortpolitik: 'Business location policy',
	Steuern: 'Taxes',
	Städte: 'Cities',
	Studenten: 'Students',
	Südtirol: 'South Tyrol',
	'Sustainable Development Goals': 'Sustainable Development Goals',
	Telekommunikation: 'Telecommunications',
	Tierschutz: 'Animal welfare',
	Tourismus: 'Tourism',
	Umwelt: 'Environment',
	Umweltschutz: 'Environmental protection',
	Unvereinbarkeit: 'Incompatibility',
	Verfassung: 'Constitution',
	Verkehr: 'Transport',
	Vertriebene: 'Displaced persons',
	Volksanwaltschaft: 'Ombudsman Board',
	Volksgruppen: 'Ethnic groups',
	Währungswesen: 'Monetary affairs',
	Wirtschaft: 'Economy',
	'Wirtschaft (KMU)': 'Economy (SMEs)',
	Wissenschaft: 'Science',
	Wohnen: 'Housing',
	Zivildienst: 'Civilian service',
	Zivilschutz: 'Civil protection',
	'Ökologische Transformation': 'Ecological transformation',
	'Öffentlicher Dienst': 'Public service'
};

/** Unknown roles are returned unchanged. Ministries keep their official German name. */
export function roleName(role: string): string {
	if (getLocale() !== 'en') return role;
	const known = ROLES[role.trim()];
	if (known) return known;

	const minister = role.match(/^Bundesminister(?:in)? (?:für |im )(.+)$/);
	if (minister) {
		const office = role.includes(' für ')
			? `Bundesministerium für ${role.slice(role.indexOf(' für ') + 5)}`
			: minister[1];
		return `Federal Minister (${office})`;
	}
	const secretary = role.match(/^Staatssekretär(?:in)? im (.+)$/);
	if (secretary) return `State Secretary (${secretary[1]})`;
	return role;
}

function translateDivision(division: string): string | null {
	const known = DIVISIONS[division];
	if (known) return known;

	for (const [separator, joiner] of [
		[', ', ', '],
		[' und ', ' and ']
	]) {
		const parts = division.split(separator);
		if (parts.length < 2) continue;
		const translated = parts.map(translateDivision);
		if (translated.every((part) => part !== null)) return translated.join(joiner);
		return null;
	}
	return null;
}

/** A division with any unknown part is returned unchanged, so languages never mix. */
export function divisionName(division: string): string {
	if (getLocale() !== 'en') return division;
	const name = division.trim();
	if (name.startsWith('Stv. ')) {
		const translated = translateDivision(name.slice(5));
		return translated ? `Deputy: ${translated}` : division;
	}
	return translateDivision(name) ?? division;
}
