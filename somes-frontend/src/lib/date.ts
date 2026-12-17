import type { LegisPeriod } from './types';

export function dashDateToDotDate(date: string): string {
	const dateParts = date.split('-');

	return `${dateParts[2]}.${dateParts[1]}.${dateParts[0]}`;
}

export function dashDateToDate(date: string | null | undefined): Date | null {
	return date ? new Date(date) : null;
}

export function formatDate(dateString: Date | string) {
	return new Intl.DateTimeFormat('de-AT', {
		day: '2-digit',
		month: '2-digit',
		year: 'numeric'
	}).format(new Date(dateString));
}

export function formatDateTime(dateString: Date | string) {
	return new Intl.DateTimeFormat('de-AT', {
		dateStyle: 'medium',
		timeStyle: 'short'
	}).format(new Date(dateString));
}

export function legisDurationString(
	legisPeriod: LegisPeriod,
	next: LegisPeriod | undefined
): string {
	const startDate = formatDate(legisPeriod.start_date.toString());
	if (next == undefined) return `${startDate} -`;
	return `${startDate} - ${dashDateToDotDate(next.start_date.toString())}`;
}

export function isEntryNew(date: Date) {
	const today = new Date();
	const diffMs = today.getTime() - date.getTime();
	const diffDays = Math.abs(diffMs) / (1000 * 60 * 60 * 24);

	return diffDays <= 10;
}

export function viennaDate(date: Date | string) {
	return new Intl.DateTimeFormat('de-AT', {
		day: '2-digit',
		month: '2-digit',
		year: 'numeric',
		timeZone: 'Europe/Vienna'
	}).format(new Date(date));
}

export function formatDuration(seconds: number): string {
	const safeSeconds = Math.max(0, seconds);
	const hours = Math.floor(safeSeconds / 3600);
	const minutes = Math.round((safeSeconds % 3600) / 60);

	if (hours > 0) {
		return `${hours} h ${minutes} min`;
	}

	return `${minutes} min`;
}
