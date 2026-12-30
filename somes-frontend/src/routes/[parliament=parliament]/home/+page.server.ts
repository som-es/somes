import {
	delegate_by_id,
	errorToNull,
	isHasError,
	latest_decrees,
	latest_ministrial_proposals,
	latest_session_activity_overview,
	latest_vote_results
} from '$lib/api/api';
import { fetchDelegates } from '$lib/api/fetch_delegates';
import { cachedAllSeats } from '$lib/caching/seats';
import type { DecreeDelegate } from '$lib/components/Delegates/Decrees/types';
import { chamberDelegates, contestedVotes } from '$lib/components/VoteResults/Simulator/chamber';
import { next_plenar_date } from '$lib/components/PlenarySessions/api';
import type { Parliament } from '$lib/api/parliament';
import type { Delegate, HasError, VoteResult } from '$lib/types';
import type { PageServerLoad } from './$types';
import { cachedPlenarySessions } from '$lib/caching/plenarySessions';
import { volksbg_weeks, type VolksbgEintragungswoche } from '../../types';

const internalCache: Record<string, { data: HomeData; timestamp: number }> = {};

const SIMULATOR_VOTE_COUNT = 6;
const CACHE_DURATION_MS = 1000 * 60 * 10;

function currentVolksbgWeek(
	weeks: VolksbgEintragungswoche[] | HasError | null
): VolksbgEintragungswoche | null {
	const today = new Date();

	const candidates = (errorToNull(weeks) ?? [])
		.filter((week) => week.start_date && week.end_date && week.volksbgs?.length)
		.sort((a, b) => (a.start_date ?? '').localeCompare(b.start_date ?? ''));

	const week = candidates.find((week) => {
		const endDate = new Date(week.end_date!);
		endDate.setDate(endDate.getDate() + 2);
		const startDate = new Date(week.start_date!);
		startDate.setDate(startDate.getDate() - 3);
		return today >= startDate && today <= endDate;
	});
	return week ?? null;
}

function hasDelegate(value: {
	decree: DecreeDelegate['decree'];
	delegate: Delegate | undefined;
}): value is DecreeDelegate {
	return value.delegate !== undefined;
}

async function fetchDelegatesFromVoteResult(
	latestVotes: VoteResult[] | HasError,
	fetcher: typeof fetch,
	parliament: Parliament
): Promise<Delegate[] | null> {
	if (isHasError(latestVotes)) {
		return [];
	}
	if (latestVotes.length == 0) return [];
	const date = latestVotes[0].legislative_initiative.nr_plenary_activity_date;
	const gp = latestVotes[0].legislative_initiative.gp;
	const dels = await fetchDelegates(date, gp, fetcher, parliament);
	return dels.delegates;
}

function withoutIndividualVotes(vote: VoteResult): VoteResult {
	return {
		...vote,
		speeches: [],
		named_votes: vote.named_votes && {
			...vote.named_votes,
			named_votes: vote.named_votes.named_votes.slice(0, 1)
		}
	};
}

async function loadHomeData(parliament: Parliament) {
	const [
		nextPlenarDate,
		latestVotes,
		latestMinisterialProposals,
		latestDecrees,
		allSeats,
		latestSessionActivity,
		volksbgWeeks
	] = await Promise.all([
		next_plenar_date(fetch, parliament),
		latest_vote_results(fetch, parliament),
		latest_ministrial_proposals(30, fetch, parliament),
		latest_decrees(7, fetch, parliament),
		cachedAllSeats(false, fetch, parliament),
		latest_session_activity_overview(fetch, parliament),
		parliament === 'at' ? volksbg_weeks(fetch, parliament) : Promise.resolve(null)
	]);

	const delegates = await fetchDelegatesFromVoteResult(latestVotes, fetch, parliament);
	const res = errorToNull(latestDecrees)?.map(async (latestDecree) => {
		let delegate = delegates?.find((delegate) => delegate.id === latestDecree.gov_official_id);
		if (!delegate) {
			delegate =
				errorToNull(await delegate_by_id(latestDecree.gov_official_id, fetch, parliament)) ??
				undefined;
		}

		return { decree: latestDecree, delegate };
	});

	const latestDelegateDecrees: DecreeDelegate[] = (await Promise.all(res ?? [])).filter(
		hasDelegate
	);

	const votes = parliament === 'at' ? (errorToNull(latestVotes) ?? []) : [];
	const sessionId = votes[0]?.legislative_initiative.plenary_session_id;
	const simulatorVotes = contestedVotes(
		votes.filter((vote) => vote.legislative_initiative.plenary_session_id === sessionId),
		SIMULATOR_VOTE_COUNT
	);
	const simulator =
		simulatorVotes.length > 0
			? { votes: simulatorVotes, ...(await chamberDelegates(simulatorVotes[0], fetch)) }
			: null;

	let plenarySessions = null;
	if (parliament === 'eu') {
		plenarySessions = errorToNull(await cachedPlenarySessions(true, fetch, parliament));
	}

	return {
		nextPlenarDate,
		latestVotes: isHasError(latestVotes) ? latestVotes : latestVotes.map(withoutIndividualVotes),
		latestMinisterialProposals,
		latestDecrees,
		latestDelegateDecrees,
		latestSessionActivity,
		allSeats,
		simulator,
		plenarySessions,
		volksbgWeek: currentVolksbgWeek(volksbgWeeks)
	};
}

type HomeData = Awaited<ReturnType<typeof loadHomeData>>;

const refreshing: Partial<Record<Parliament, Promise<HomeData>>> = {};

function refresh(parliament: Parliament): Promise<HomeData> {
	refreshing[parliament] ??= loadHomeData(parliament)
		.then((data) => {
			const { latestVotes, latestMinisterialProposals, latestDecrees, latestSessionActivity } =
				data;
			if (
				[latestVotes, latestMinisterialProposals, latestDecrees, latestSessionActivity].some(
					isHasError
				)
			) {
				return internalCache[parliament]?.data ?? data;
			}
			internalCache[parliament] = { data, timestamp: Date.now() };
			return data;
		})
		.finally(() => {
			delete refreshing[parliament];
		});
	return refreshing[parliament];
}

export const load: PageServerLoad = async ({ params }) => {
	const parliament = params.parliament as Parliament;
	const cached = internalCache[parliament];
	if (!cached) return refresh(parliament);

	if (Date.now() - cached.timestamp > CACHE_DURATION_MS) {
		refresh(parliament).catch(() => {});
	}
	return cached.data;
};
