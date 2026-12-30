import { departments_per_gp, gov_proposals_by_search } from '$lib/api/api';
import type { Parliament } from '$lib/api/parliament';
import { withListDefaults } from '$lib/listParams';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ fetch, url, params }) => {
	const parliament = params.parliament as Parliament;
	const searchParams = withListDefaults(new URLSearchParams(url.search));

	const queryParams = searchParams.toString();
	const filter = `${queryParams}`;
	const govProposals = await gov_proposals_by_search(filter, fetch, parliament);
	const departmentsPerGp = await departments_per_gp(fetch, parliament);
	return {
		govProposals,
		selectedGp: searchParams.get('gov_proposal[ministrial_proposal][gp][in][0]'),
		departmentsPerGp
	};
};
