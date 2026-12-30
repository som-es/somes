import { page } from '$app/state';

export type Parliament = 'at' | 'eu';

export const PARLIAMENTS: Parliament[] = ['at', 'eu'];

export function getParliament(): Parliament {
	try {
		const param = (page.params as Record<string, string>).parliament;
		if (param) return param === 'eu' ? 'eu' : 'at';
		// Unknown URLs match no route and have no params (404 page).
		return /^\/eu(\/|$)/.test(page.url.pathname) ? 'eu' : 'at';
	} catch {
		return 'at';
	}
}
export function defaultGpByParliament(parliament: Parliament): string {
	switch (parliament) {
		case 'at':
			return 'XXVIII';
		case 'eu':
			return '10';
	}
}

export function defaultGp(): string {
	return defaultGpByParliament(getParliament());
}

export function plink(path: string): string {
	return `/${getParliament()}${path}`;
}
