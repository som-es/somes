import type { Document } from '$lib/types';

export function is_pdf(document: Document): boolean {
	return document.document_type.includes('PDF');
}
