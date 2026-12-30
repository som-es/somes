import { unsupportedStatistic } from '$lib/statisticsSupport';
import { SITE_URL } from './sitemap';

const CONTENT_PARAMS: Record<string, string[]> = {
	'/[parliament=parliament]/delegates': ['delegate']
};

// Paginated lists: only the first page should show up in search results. Every
// entry is listed in the sitemap, so deeper pages are not needed for discovery.
const PAGINATED_LISTS = new Set([
	'/[parliament=parliament]/questions',
	'/[parliament=parliament]/history/votes',
	'/[parliament=parliament]/history/unfinished_votes',
	'/[parliament=parliament]/history/proposals',
	'/[parliament=parliament]/history/decrees'
]);

function is_deep_list_page(url: URL, routeId: string): boolean {
	return PAGINATED_LISTS.has(routeId) && Number(url.searchParams.get('page')) > 1;
}

function is_noindex(url: URL, routeId: string): boolean {
	return is_deep_list_page(url, routeId) || unsupportedStatistic(url.pathname) !== null;
}

/** `noindex, follow` for page 2+ of paginated lists and statistics without data, otherwise null. */
export function robots_directive(url: URL, routeId: string | null): string | null {
	if (routeId && is_noindex(url, routeId)) return 'noindex, follow';
	return null;
}

const NOT_INDEXABLE = new Set([
	'/user',
	'/admin/delegate-questions',
	'/resolve_token',
	'/[parliament=parliament]/questions/ask/[delegateId]',
	'/__eu_strasbourg_preview',
	'/__speechbar_preview'
]);

export function canonical_url(url: URL, routeId: string | null, status = 200): string | null {
	if (!routeId || status >= 400 || NOT_INDEXABLE.has(routeId)) return null;
	// A noindexed page must not also point a canonical elsewhere (mixed signals).
	if (is_noindex(url, routeId)) return null;

	const query = new URLSearchParams();
	for (const key of CONTENT_PARAMS[routeId] ?? []) {
		const value = url.searchParams.get(key);
		if (value) query.set(key, value);
	}

	const search = query.toString();
	return `${SITE_URL}${url.pathname}${search ? `?${search}` : ''}`;
}

export function delegate_canonical_url(parliament: string, delegateId: number | string): string {
	return `${SITE_URL}/${parliament}/delegates?delegate=${delegateId}`;
}
