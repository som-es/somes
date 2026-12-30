import { fetchDelegates } from '$lib/api/fetch_delegates';
import { isVoteInFavor } from '$lib/partyInfavor';
import type { Delegate, VoteResult } from '$lib/types';

export function isDecided({ legislative_initiative: { accepted } }: VoteResult) {
	return accepted !== null && accepted !== 'u';
}

export function contestedVotes(votes: VoteResult[], count: number): VoteResult[] {
	return votes
		.filter((vote) => {
			const infavor = vote.votes.filter(isVoteInFavor).length;
			return isDecided(vote) && vote.ai_summary && infavor > 0 && infavor < vote.votes.length;
		})
		.slice(0, count)
		.map((vote) => ({ ...vote, speeches: [], absences: [], documents: [], article_links: [] }));
}

export async function chamberDelegates(vote: VoteResult, fetcher: typeof fetch) {
	const { gp, nr_plenary_activity_date: date } = vote.legislative_initiative;
	const { delegates, hasSeatInfo } = await fetchDelegates(date, gp, fetcher, 'at');
	return {
		hasSeatInfo,
		delegates: (delegates ?? [])
			.filter((delegate) => delegate.council === 'nr')
			.map(
				({ id, name, party, council, seat_row, seat_col }) =>
					({ id, name, party, council, seat_row, seat_col }) as Delegate
			)
	};
}
