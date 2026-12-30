export type SortOrder = 'relevance' | 'Desc' | 'Asc';

export const DEFAULT_SORT = 'Desc';

export function withListDefaults(params: URLSearchParams): URLSearchParams {
	const result = new URLSearchParams(params);
	if (!/^[1-9]\d*$/.test(result.get('page') ?? '')) result.set('page', '1');

	const sort = result.get('sort');
	if (sort !== 'Desc' && sort !== 'Asc') {
		result.delete('sort');
		if (!result.get('search')) result.set('sort', DEFAULT_SORT);
	}
	return result;
}

export function sortOrderFromParams(params: URLSearchParams): SortOrder {
	const sort = params.get('sort');
	return sort === 'Desc' || sort === 'Asc' ? sort : 'relevance';
}

/** Oldest first without a search term is only kept if the current URL already asks for it. */
export function setSearchAndSort(
	nextUrl: URL,
	searchValue: string,
	sort: SortOrder,
	currentParams: URLSearchParams
) {
	const keepAsc =
		sort === 'Asc' &&
		(searchValue || (!currentParams.get('search') && currentParams.get('sort') === 'Asc'));

	if (keepAsc) nextUrl.searchParams.set('sort', 'Asc');
	else if (!searchValue || sort === 'Desc') nextUrl.searchParams.set('sort', DEFAULT_SORT);

	nextUrl.searchParams.set('search', searchValue);
}

export function isSameList(a: URL, b: URL): boolean {
	return a.pathname === b.pathname && comparable(a) === comparable(b);
}

function comparable(url: URL): string {
	const params = withListDefaults(url.searchParams);
	if (!params.get('search')) params.delete('search');
	params.sort();
	return params.toString();
}

export function boolParam(params: URLSearchParams, key: string): boolean | null {
	const value = params.get(key);
	return value === 'true' ? true : value === 'false' ? false : null;
}

export function listParam(params: URLSearchParams, prefix: string): string[] | null {
	const values: string[] = [];
	for (let i = 0; params.has(`${prefix}[${i}]`); i++) values.push(params.get(`${prefix}[${i}]`)!);
	return values.length > 0 ? values : null;
}

export function pageParam(params: URLSearchParams): number {
	return Number(withListDefaults(params).get('page'));
}
