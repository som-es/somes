import { departments_per_gp } from '$lib/api/api';
import type { Parliament } from '$lib/api/parliament';
import { decrees_by_search } from '$lib/components/Delegates/Decrees/api';
import { withListDefaults } from '$lib/listParams';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ fetch, url, params }) => {
	const parliament = params.parliament as Parliament;
	const searchParams = withListDefaults(new URLSearchParams(url.search));

	const queryParams = searchParams.toString();
	const filter = `${queryParams}`;
	const decrees = await decrees_by_search(filter, fetch, parliament);
	const departmentsPerGp = await departments_per_gp(fetch, parliament);
	return { decrees, selectedGp: searchParams.get('decree[gp][in][0]'), departmentsPerGp };
};
