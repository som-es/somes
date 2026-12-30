import { page } from '$app/state';
import { plink } from '$lib/api/parliament';
import {
	DEFAULT_SORT,
	listParam,
	pageParam,
	setSearchAndSort,
	type SortOrder
} from '$lib/listParams';
import type { DecreeFilter } from '../Delegates/Decrees/types';

export function convertDecreeFilterToUrl(
	filter: DecreeFilter | null,
	searchValue: string,
	currentUrl: URL | undefined,
	sort: SortOrder = 'relevance'
): URL {
	const nextUrl = currentUrl ? currentUrl : new URL(plink('/history/decrees'), page.url.origin);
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

	if (filter.legis_period !== null) {
		nextUrl.searchParams.set('decree[gp][in][0]', filter.legis_period);
	}
	filter.topics?.forEach((topic, i) => {
		nextUrl.searchParams.set(`filter_topics[${i}]`, topic);
	});

	filter.departments?.forEach((department, i) => {
		nextUrl.searchParams.set(`decree[ministrial_issuer][in][${i}]`, department);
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

export function decreeFilterFromParams(params: URLSearchParams): DecreeFilter {
	return {
		gov_officials: null,
		legis_period: params.get('decree[gp][in][0]'),
		topics: listParam(params, 'filter_topics'),
		departments: listParam(params, 'decree[ministrial_issuer][in]'),
		date_from: params.get('date_from'),
		date_to: params.get('date_to'),
		page: pageParam(params)
	};
}
