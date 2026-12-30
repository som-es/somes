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
import type { GovPropFilter } from '$lib/types';

export function convertGovPropFilterToUrl(
	filter: GovPropFilter | null,
	searchValue: string,
	currentUrl: URL | undefined,
	sort: SortOrder = 'relevance'
): URL {
	const nextUrl = currentUrl ? currentUrl : new URL(plink('/history/proposals'), page.url.origin);
	const currentParams = new URLSearchParams(nextUrl.search);
	nextUrl.search = '';

	// No stored filter: link to the clean URL, the server applies the same defaults.
	if (!filter && !currentUrl) return nextUrl;

	nextUrl.searchParams.set('page', '1');

	if (!filter) {
		nextUrl.searchParams.set('sort', DEFAULT_SORT);
		return nextUrl;
	}

	nextUrl.searchParams.set('page', filter.page?.toString() ?? '1');
	if (filter.has_vote_result !== null) {
		nextUrl.searchParams.set(
			'gov_proposal[ministrial_proposal][has_vote_result][eq]',
			filter.has_vote_result.toString()
		);
	}
	if (filter.legis_period !== null) {
		nextUrl.searchParams.set('gov_proposal[ministrial_proposal][gp][in][0]', filter.legis_period);
	}
	filter.topics?.forEach((topic, i) => {
		nextUrl.searchParams.set(`filter_topics[${i}]`, topic);
	});
	filter.departments?.forEach((department, i) => {
		nextUrl.searchParams.set(`gov_proposal[ministrial_proposal][ressort][in][${i}]`, department);
	});

	if (filter.date_from) {
		nextUrl.searchParams.set('date_from', filter.date_from);
	}
	if (filter.date_to) {
		nextUrl.searchParams.set('date_to', filter.date_to);
	}

	setSearchAndSort(nextUrl, searchValue, sort, currentParams);

	return nextUrl;
}

export function govPropFilterFromParams(params: URLSearchParams): GovPropFilter {
	return {
		has_vote_result: boolParam(params, 'gov_proposal[ministrial_proposal][has_vote_result][eq]'),
		legis_period: params.get('gov_proposal[ministrial_proposal][gp][in][0]'),
		topics: listParam(params, 'filter_topics'),
		departments: listParam(params, 'gov_proposal[ministrial_proposal][ressort][in]'),
		date_from: params.get('date_from'),
		date_to: params.get('date_to'),
		page: pageParam(params)
	};
}
