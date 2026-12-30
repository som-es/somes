import type { Parliament } from '$lib/api/parliament';
import { dashDateToDotDate, formatDuration } from '$lib/date';
import { delegatePartyLabel } from '$lib/delegateCard';
import { divisionName, roleName } from '$lib/i18n/germanTerms';
import { getLocale, t } from '$lib/i18n/i18n.svelte';
import { split_delegate_name } from '$lib/seo/delegate';
import type { FullSpeech } from '$lib/speechTypes';
import type {
	Delegate,
	DelegateProfile,
	DelegateProfileAverages,
	DelegateProfilePeriod,
	GeneralDelegateInfo,
	GeneralGovOfficialInfo
} from '$lib/types';

export interface DelegateProfileInput {
	delegate: Delegate;
	parliament: Parliament;
	info: GeneralDelegateInfo | null;
	govInfo: GeneralGovOfficialInfo | null;
	profile: DelegateProfile | null;
	latestSpeech: FullSpeech | null;
}

type Counted =
	| 'speeches'
	| 'interjections'
	| 'callsToOrder'
	| 'absences'
	| 'proposals'
	| 'govProposals'
	| 'decrees'
	| 'hours'
	| 'minutes'
	| 'absenceTimes';

type Activity = Pick<
	DelegateProfilePeriod,
	'speech_count' | 'speech_time' | 'interjection_count' | 'call_to_order_count' | 'absence_count'
>;

function capitalize(text: string): string {
	return text.charAt(0).toUpperCase() + text.slice(1);
}

function formatNumber(value: number): string {
	return new Intl.NumberFormat(getLocale() === 'en' ? 'en-GB' : 'de-DE', {
		maximumFractionDigits: value < 10 ? 1 : 0
	}).format(value);
}

function count(kind: Counted, value: number): string {
	return value === 1
		? t(`delegates.profile.${kind}.one`)
		: t(`delegates.profile.${kind}.other`, { count: formatNumber(value) });
}

function joinList(items: string[]): string {
	if (items.length <= 1) return items[0] ?? '';
	const and = t('delegates.profile.and');
	const conjunction = items.some((item) => item.toLowerCase().includes(` ${and} `))
		? t('delegates.profile.andAlso')
		: and;
	return `${items.slice(0, -1).join(', ')} ${conjunction} ${items[items.length - 1]}`;
}

function approxDuration(seconds: number): string {
	const hours = seconds / 3600;
	return hours >= 1
		? count('hours', hours)
		: count('minutes', Math.max(1, Math.round(seconds / 60)));
}

function totalItems(total: Activity, pronoun: string): string[] {
	const phrases: { verb: string; object: string }[] = [];
	if (total.speech_count > 0) {
		phrases.push({
			verb: t('delegates.profile.total.speeches.verb'),
			object: t('delegates.profile.total.speeches.object', {
				speeches: count('speeches', total.speech_count),
				duration: approxDuration(total.speech_time)
			})
		});
	}
	if (total.interjection_count > 0) {
		phrases.push({
			verb: t('delegates.profile.total.interjections.verb'),
			object: count('interjections', total.interjection_count)
		});
	}
	if (total.call_to_order_count > 0) {
		phrases.push({
			verb: t('delegates.profile.total.callsToOrder.verb'),
			object: count('callsToOrder', total.call_to_order_count)
		});
	}
	if (total.absence_count > 0) {
		phrases.push({
			verb: t('delegates.profile.total.absences.verb'),
			object: t('delegates.profile.total.absences.object', {
				times: count('absenceTimes', total.absence_count)
			})
		});
	}
	return phrases.map((phrase, i) =>
		t(i === 0 ? 'delegates.profile.total.first' : 'delegates.profile.total.next', {
			pronoun,
			...phrase
		})
	);
}

function gpLabel(gp: string, parliament: Parliament): string {
	return parliament === 'eu'
		? t('delegates.profile.gp.eu', { gp })
		: t('delegates.profile.gp.at', { gp });
}

type ActivityKey = keyof Activity;

const ACTIVITY_KEYS: ActivityKey[] = [
	'speech_count',
	'interjection_count',
	'call_to_order_count',
	'absence_count'
];

function shownKeys(activity: Activity, average?: Activity): Set<ActivityKey> {
	return new Set(
		ACTIVITY_KEYS.filter(
			(key) => activity[key] > 0 || (average && formatNumber(average[key]) !== '0')
		)
	);
}

function activityItems(activity: Activity, shown: Set<ActivityKey>): string[] {
	const items: string[] = [];
	if (shown.has('speech_count')) {
		items.push(
			t('delegates.profile.speechesWithTime', {
				speeches: count('speeches', activity.speech_count),
				duration: formatDuration(activity.speech_time)
			})
		);
	}
	if (shown.has('interjection_count')) {
		items.push(count('interjections', activity.interjection_count));
	}
	if (shown.has('call_to_order_count')) {
		items.push(count('callsToOrder', activity.call_to_order_count));
	}
	if (shown.has('absence_count')) items.push(count('absences', activity.absence_count));
	return items;
}

function sumActivity(periods: DelegateProfilePeriod[]): Activity {
	return periods.reduce<Activity>(
		(sum, p) => ({
			speech_count: sum.speech_count + p.speech_count,
			speech_time: sum.speech_time + p.speech_time,
			interjection_count: sum.interjection_count + p.interjection_count,
			call_to_order_count: sum.call_to_order_count + p.call_to_order_count,
			absence_count: sum.absence_count + p.absence_count
		}),
		{
			speech_count: 0,
			speech_time: 0,
			interjection_count: 0,
			call_to_order_count: 0,
			absence_count: 0
		}
	);
}

function introSentence(delegate: Delegate, subject: string, parliament: Parliament): string | null {
	const mandates = [...(delegate.mandates ?? [])]
		.filter((m) => m.name && m.start_date)
		.sort(
			(a, b) =>
				Number(!a.end_date) - Number(!b.end_date) ||
				(a.start_date ?? '').localeCompare(b.start_date ?? '')
		)
		.reverse();
	const latest = mandates[0];
	if (!latest?.name) return null;

	const since = Math.min(
		...mandates
			.filter((m) => m.name === latest.name)
			.map((m) => new Date(m.start_date!).getFullYear())
	);
	const constituency =
		parliament === 'at' && delegate.council === 'nr' && delegate.constituency
			? t('delegates.profile.constituency', { constituency: delegate.constituency })
			: '';

	if (!latest.end_date) {
		return t('delegates.profile.intro.active', {
			subject,
			job: roleName(latest.name),
			since,
			constituency
		});
	}
	return t('delegates.profile.intro.former', {
		subject,
		job: roleName(latest.name),
		from: since,
		to: new Date(latest.end_date).getFullYear(),
		constituency
	});
}

function periodSentences(
	periods: DelegateProfilePeriod[],
	averages: DelegateProfileAverages[],
	isActive: boolean,
	parliament: Parliament,
	pronoun: string,
	Pronoun: string
): string[] {
	const withActivity = periods.filter(
		(p) => p.speech_count + p.interjection_count + p.call_to_order_count + p.absence_count > 0
	);
	const current = withActivity[0];
	if (!current) return [];

	const sentences: string[] = [];
	const average = current.full_term ? averages.find((a) => a.gp === current.gp) : undefined;
	const shown = shownKeys(current, average);
	const gp = gpLabel(current.gp, parliament);
	const ongoing = isActive && current === periods[0];

	sentences.push(
		t(ongoing ? 'delegates.profile.period.ongoing' : 'delegates.profile.period.past', {
			pronoun,
			Pronoun,
			gp,
			items: joinList(activityItems(current, shown))
		})
	);

	if (average && average.delegate_count > 0) {
		sentences.push(
			t('delegates.profile.average', {
				items: joinList(activityItems(average, shown))
			})
		);
	}

	if (withActivity.length > 1) {
		const total = sumActivity(withActivity);
		sentences.push(t('delegates.profile.total', { items: joinList(totalItems(total, pronoun)) }));
	}

	return sentences;
}

export function delegateProfileSentences(input: DelegateProfileInput): string[] {
	const { delegate, parliament, info, govInfo, profile, latestSpeech } = input;
	const { name } = split_delegate_name(delegate.name);
	const subject = delegate.party == null ? name : `${name} (${delegatePartyLabel(delegate, t)})`;
	const pronoun =
		delegate.gender === 'f'
			? t('delegates.profile.pronoun.f')
			: delegate.gender === 'm'
				? t('delegates.profile.pronoun.m')
				: name;
	const Pronoun = capitalize(pronoun);

	const sentences: string[] = [];

	const intro = introSentence(delegate, subject, parliament);
	if (intro) sentences.push(intro);

	const divisions = (delegate.divisions ?? []).filter((d) => d.trim());
	const hasClub = delegate.party != null && delegate.party != 'OK';
	if (parliament === 'at' && delegate.is_active && hasClub && divisions.length > 0) {
		const list = joinList(
			divisions.map((d) => t('delegates.profile.quoted', { text: divisionName(d.trim()) }))
		);
		sentences.push(
			delegate.gender === 'f'
				? t('delegates.profile.divisions.f', { divisions: list })
				: delegate.gender === 'm'
					? t('delegates.profile.divisions.m', { divisions: list })
					: t('delegates.profile.divisions.other', { name, divisions: list })
		);
	}

	if (profile) {
		sentences.push(
			...periodSentences(
				profile.periods,
				profile.averages,
				!!delegate.is_active,
				parliament,
				pronoun,
				Pronoun
			)
		);

		const latestDate = profile.periods
			.map((p) => p.latest_speech_date)
			.filter((d): d is string => !!d)
			.sort()
			.pop();
		const about = latestSpeech?.speech.about?.trim();
		if (latestDate) {
			const date = dashDateToDotDate(latestDate);
			sentences.push(
				about
					? t('delegates.profile.latestSpeech.about', { pronoun, Pronoun, date, about })
					: t('delegates.profile.latestSpeech', { pronoun, Pronoun, date })
			);
		}
	}

	const topics = [...(info?.interests ?? [])]
		.filter((i) => i.occurences > 0)
		.sort((a, b) => b.occurences - a.occurences)
		.slice(0, 3)
		.map((i) => t('delegates.profile.quoted', { text: i.topic }));
	if (topics.length > 0) {
		sentences.push(
			topics.length === 1
				? t('delegates.profile.topics.one', { pronoun, Pronoun, topic: topics[0] })
				: t('delegates.profile.topics.other', { pronoun, Pronoun, topics: joinList(topics) })
		);
	}

	if (info?.issued_proposals.length) {
		sentences.push(
			t('delegates.profile.proposals', {
				pronoun,
				Pronoun,
				proposals: count('proposals', info.issued_proposals.length)
			})
		);
	}

	const govActivities: string[] = [];
	if (govInfo?.gov_proposals.length) {
		govActivities.push(count('govProposals', govInfo.gov_proposals.length));
	}
	if (govInfo?.decrees.length) govActivities.push(count('decrees', govInfo.decrees.length));
	if (govActivities.length > 0) {
		sentences.push(
			t('delegates.profile.govActivities', {
				pronoun,
				Pronoun,
				activities: joinList(govActivities)
			})
		);
	}

	return sentences;
}
