import { page } from '$app/state';
import { plink } from '$lib/api/parliament';
import {
	DEFAULT_SORT,
	boolParam,
	listParam,
	pageParam,
	setSearchAndSort,
	type SortOrder
} from '$lib/listParams';
import type { PartyVote, VoteResultFilter } from '$lib/types';

export function convertVoteResultFilterToUrl(
	filter: VoteResultFilter | null,
	searchValue: string,
	currentUrl: URL | undefined,
	isFinished: boolean = true,
	sort: SortOrder = 'relevance'
): URL {
	const nextUrl = currentUrl
		? currentUrl
		: new URL(
				isFinished ? plink('/history/votes') : plink('/history/unfinished_votes'),
				page.url.origin
			);

	const currentParams = new URLSearchParams(nextUrl.search);
	nextUrl.search = '';

	// No stored filter: link to the clean URL, the server applies the same defaults.
	if (filter === null && !currentUrl) return nextUrl;

	const pageValue = 1;
	nextUrl.searchParams.set('page', pageValue.toString());
	if (filter === null) {
		nextUrl.searchParams.set('sort', DEFAULT_SORT);
		return nextUrl;
	}

	nextUrl.searchParams.set('page', (filter.page ?? pageValue).toString());

	if (filter.is_named_vote !== null) {
		nextUrl.searchParams.set(
			'legislative_initiative[voted_by_name][eq]',
			filter.is_named_vote.toString()
		);
	}
	if (filter.accepted !== null) {
		nextUrl.searchParams.set('legislative_initiative[accepted][eq]', filter.accepted);
	}
	if (filter.vote_type.length > 0) {
		nextUrl.searchParams.set('legislative_initiative[voting][in][0]', filter.vote_type[0]);
	}

	if (filter.gps.length > 0) {
		nextUrl.searchParams.set('legislative_initiative[gp][in][0]', filter.gps[0]);
	}

	if (filter.simple_majority !== null) {
		nextUrl.searchParams.set(
			'legislative_initiative[requires_simple_majority][eq]',
			filter.simple_majority.toString()
		);
	}

	if (filter.is_urgent !== null) {
		nextUrl.searchParams.set('legislative_initiative[is_urgent][eq]', filter.is_urgent.toString());
	}

	filter.party_votes?.forEach((partyVotes, i) => {
		nextUrl.searchParams.set(`party_votes[${i}][infavor]`, partyVotes.infavor.toString());
		nextUrl.searchParams.set(`party_votes[${i}][party]`, partyVotes.party);
	});

	if (filter.date_from) {
		nextUrl.searchParams.set('date_from', filter.date_from);
	}
	if (filter.date_to) {
		nextUrl.searchParams.set('date_to', filter.date_to);
	}

	if (filter.is_from_governemnt !== null) {
		nextUrl.searchParams.set(
			`legislative_initiative[doktyp][${filter.is_from_governemnt ? 'in' : 'nin'}][0]`,
			'RV'
		);
	}

	setSearchAndSort(nextUrl, searchValue, sort, currentParams);

	// filter.topics?.forEach((topic, i) => {
	// 	nextUrl.searchParams.set(`filters[0][or][0][eurovoc_topics][${i}][topic][cn]`, topic);
	// 	nextUrl.searchParams.set(`filters[0][or][1][ai_summary][full_summary][topics][in][${i}]`, topic);
	// });
	filter.topics?.forEach((topic, i) => {
		nextUrl.searchParams.set(`filter_topics[${i}]`, topic);
	});

	filter.issuer_parties?.forEach((party, i) => {
		nextUrl.searchParams.set(`meilisearch_helper[issuer_parties][in][${i}]`, party);
	});

	return nextUrl;
}

export function voteResultFilterFromParams(
	params: URLSearchParams,
	isFinished: boolean
): VoteResultFilter {
	const gp = params.get('legislative_initiative[gp][in][0]');
	const voteType = params.get('legislative_initiative[voting][in][0]');
	const partyVotes: PartyVote[] = [];
	for (let i = 0; params.has(`party_votes[${i}][party]`); i++) {
		partyVotes.push({
			party: params.get(`party_votes[${i}][party]`)!,
			infavor: params.get(`party_votes[${i}][infavor]`) === 'true'
		});
	}

	return {
		page: pageParam(params),
		is_finished: isFinished,
		is_named_vote: boolParam(params, 'legislative_initiative[voted_by_name][eq]'),
		accepted: params.get('legislative_initiative[accepted][eq]'),
		simple_majority: boolParam(params, 'legislative_initiative[requires_simple_majority][eq]'),
		gps: gp ? [gp] : [],
		vote_type: voteType ? [voteType] : [],
		topics: listParam(params, 'filter_topics'),
		party_votes: partyVotes.length > 0 ? partyVotes : null,
		is_urgent: boolParam(params, 'legislative_initiative[is_urgent][eq]'),
		date_from: params.get('date_from'),
		date_to: params.get('date_to'),
		issuer_parties: listParam(params, 'meilisearch_helper[issuer_parties][in]'),
		is_from_governemnt: params.has('legislative_initiative[doktyp][in][0]')
			? true
			: params.has('legislative_initiative[doktyp][nin][0]')
				? false
				: null,
		issuer_association: null
	};
}
