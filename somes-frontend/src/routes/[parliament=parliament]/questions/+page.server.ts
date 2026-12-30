import type { Parliament } from '$lib/api/parliament';
import { searchQuestionEntries } from '$lib/components/Questions/data';
import { withListDefaults } from '$lib/listParams';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ fetch, params, url }) => {
	const parliament = params.parliament as Parliament;
	const searchParams = withListDefaults(new URLSearchParams(url.search));

	return { result: await searchQuestionEntries(fetch, parliament, searchParams.toString()) };
};
