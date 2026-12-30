import { goto } from '$app/navigation';
import { page } from '$app/state';
import { isSameList } from './listParams';

export function createListNavigation() {
	let pending: URL | null = null;

	return (nextUrl: URL, onNavigate?: () => void) => {
		if (isSameList(pending ?? page.url, nextUrl)) return;

		pending = nextUrl;
		onNavigate?.();
		goto(nextUrl, { keepFocus: true, replaceState: true, noScroll: true }).finally(() => {
			if (pending === nextUrl) pending = null;
		});
	};
}
