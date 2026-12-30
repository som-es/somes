import {
	errorToNull,
	isHasError,
	latest_decrees,
	latest_ministrial_proposals,
	latest_vote_results
} from '$lib/api/api';
import { cachedAllSeats } from '$lib/caching/seats';
import { next_plenar_date } from '$lib/components/PlenarySessions/api';
import {
	chamberDelegates,
	contestedVotes,
	isDecided
} from '$lib/components/VoteResults/Simulator/chamber';
import type { VoteResult } from '$lib/types';
import type { PageServerLoad } from './$types';
import { events, type LatestItem } from './types';

const CACHE_DURATION_MS = 1000 * 60 * 10;
const LATEST_COUNT = 4;

function votePath({ legislative_initiative: { gp, ityp, inr } }: VoteResult) {
	return `/at/vote_result/${gp}/${ityp}/${inr}`;
}

async function loadLanding(fetcher: typeof fetch) {
	const [nextPlenarDate, votes, proposals, decrees, somesEvents, allSeats] = await Promise.all([
		next_plenar_date(fetcher, 'at'),
		latest_vote_results(fetcher, 'at'),
		latest_ministrial_proposals(21, fetcher, 'at'),
		latest_decrees(7, fetcher, 'at'),
		events(fetcher),
		cachedAllSeats(false, fetcher, 'at')
	]);

	const voteResults = errorToNull(votes) ?? [];
	const chamber =
		voteResults.length > 0
			? await chamberDelegates(voteResults[0], fetcher)
			: { hasSeatInfo: false, delegates: [] };

	const latestVotes: LatestItem[] = voteResults.slice(0, LATEST_COUNT).map((vote) => ({
		title: vote.ai_summary?.short_title ?? vote.legislative_initiative.description,
		path: votePath(vote),
		date: vote.legislative_initiative.nr_plenary_activity_date,
		accepted: isDecided(vote) ? vote.legislative_initiative.accepted === 'a' : undefined
	}));
	const moreVotes = voteResults
		.slice(LATEST_COUNT)
		.filter(
			(vote) =>
				vote.legislative_initiative.vote_date === voteResults[0].legislative_initiative.vote_date
		).length;
	const latestProposals: LatestItem[] = (errorToNull(proposals) ?? [])
		.slice(0, LATEST_COUNT)
		.map(({ gov_proposal: { ai_summary, ministrial_proposal } }) => ({
			title: ai_summary?.short_title ?? ministrial_proposal.title,
			path: `/at/gov_proposal/${ministrial_proposal.gp}/ME/${ministrial_proposal.inr}`,
			date: ministrial_proposal.raw_data_created_at
		}));
	const latestDecrees: LatestItem[] = (errorToNull(decrees) ?? [])
		.slice(0, LATEST_COUNT)
		.map((decree) => ({
			title: decree.ai_summary?.short_title ?? decree.short_title,
			path: `/at/decree/${decree.ris_id}`,
			date: decree.publication_date
		}));

	return {
		complete:
			chamber.delegates.length > 0 &&
			!!allSeats?.size &&
			![votes, proposals, decrees, somesEvents].some(isHasError),
		data: {
			nextSession: errorToNull(nextPlenarDate)?.date_and_time ?? null,
			chamber: { ...chamber, allSeats, vote: contestedVotes(voteResults, 1).at(0) },
			latestVotes,
			moreVotes,
			latestProposals,
			latestDecrees,
			somesEvents: errorToNull(somesEvents) ?? []
		}
	};
}

type LandingData = Awaited<ReturnType<typeof loadLanding>>['data'];

let internalCache: { data: LandingData; timestamp: number } | null = null;

export const load: PageServerLoad = async ({ fetch }) => {
	const now = Date.now();
	if (internalCache && now - internalCache.timestamp < CACHE_DURATION_MS) {
		return internalCache.data;
	}
	const { complete, data } = await loadLanding(fetch);
	if (complete) internalCache = { data, timestamp: now };
	return data;
};
