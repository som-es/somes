import { page } from '$app/state';
import { plink } from '$lib/api/parliament';
import {
	DEFAULT_SORT,
	listParam,
	pageParam,
	setSearchAndSort,
	type SortOrder
} from '$lib/listParams';
import type { DelegateQuestionFilter } from '$lib/types';

export function convertDelegateQuestionFilterToUrl(
	filter: DelegateQuestionFilter | null,
	searchValue: string,
	currentUrl: URL | undefined,
	sort: SortOrder = 'relevance',
	topicIdByName: Map<string, string> = new Map()
): URL {
	const nextUrl = currentUrl ? currentUrl : new URL(plink('/questions'), page.url.origin);
	const currentParams = new URLSearchParams(nextUrl.search);
	nextUrl.search = '';

	nextUrl.searchParams.set('page', '1');

	if (!filter) {
		nextUrl.searchParams.set('sort', DEFAULT_SORT);
		return nextUrl;
	}

	nextUrl.searchParams.set('page', filter.page?.toString() ?? '1');

	filter.topics?.forEach((topic, i) => {
		nextUrl.searchParams.set(`filter_topics[${i}]`, topicIdByName.get(topic) ?? topic);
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

export function delegateQuestionFilterFromParams(params: URLSearchParams): DelegateQuestionFilter {
	return {
		topics: listParam(params, 'filter_topics'),
		date_from: params.get('date_from'),
		date_to: params.get('date_to'),
		page: pageParam(params)
	};
}
