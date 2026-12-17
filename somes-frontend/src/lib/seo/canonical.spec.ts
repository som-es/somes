import { describe, expect, it } from 'vitest';
import { canonical_url, robots_directive } from './canonical';

const url = (path: string) => new URL(`http://localhost:5173${path}`);

describe('canonical_url', () => {
	it('keeps only the delegate id on delegate pages', () => {
		expect(
			canonical_url(
				url('/at/delegates?delegate=785&date=1997-03-20&gp=XX'),
				'/[parliament=parliament]/delegates'
			)
		).toBe('https://somes.at/at/delegates?delegate=785');
		expect(
			canonical_url(
				url('/eu/delegates?gp=9&delegate=12&date=2020-01-01'),
				'/[parliament=parliament]/delegates'
			)
		).toBe('https://somes.at/eu/delegates?delegate=12');
	});

	it('strips query parameters that do not define the content', () => {
		expect(
			canonical_url(
				url('/at/vote_result/XXVII/A/1?search=x&party=SPÖ'),
				'/[parliament=parliament]/vote_result/[gp]/[ityp]/[inr]'
			)
		).toBe('https://somes.at/at/vote_result/XXVII/A/1');
		expect(canonical_url(url('/?utm_source=x'), '/')).toBe('https://somes.at/');
	});

	it('points page 1 of lists to the bare list, without filters', () => {
		const route = '/[parliament=parliament]/history/votes';
		expect(canonical_url(url('/at/history/votes?page=1&sort=Desc&search='), route)).toBe(
			'https://somes.at/at/history/votes'
		);
		expect(canonical_url(url('/at/history/votes?sort=asc'), route)).toBe(
			'https://somes.at/at/history/votes'
		);
		expect(robots_directive(url('/at/history/votes?page=1'), route)).toBeNull();
	});

	it('noindexes deeper list pages and gives them no canonical', () => {
		const route = '/[parliament=parliament]/history/votes';
		const deep = url('/at/history/votes?page=18&sort=Desc&search=');
		expect(robots_directive(deep, route)).toBe('noindex, follow');
		expect(canonical_url(deep, route)).toBeNull();
		expect(
			robots_directive(url('/eu/questions?page=2'), '/[parliament=parliament]/questions')
		).toBe('noindex, follow');
	});

	it('leaves non-list pages indexable', () => {
		expect(
			robots_directive(
				url('/at/delegates?delegate=785&page=4'),
				'/[parliament=parliament]/delegates'
			)
		).toBeNull();
		expect(robots_directive(url('/user'), null)).toBeNull();
	});

	it('emits nothing for private pages, errors and unknown routes', () => {
		expect(canonical_url(url('/user'), '/user')).toBeNull();
		expect(canonical_url(url('/at/nope'), null)).toBeNull();
		expect(canonical_url(url('/at/home'), '/[parliament=parliament]/home', 500)).toBeNull();
	});
});
