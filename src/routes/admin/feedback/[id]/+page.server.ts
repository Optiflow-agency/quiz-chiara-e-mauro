import { error } from '@sveltejs/kit';
import { feedback } from '$lib/content/feedback.it';
import { describe, isUuid, loadFeedback, shortRef } from '$lib/server/feedback';

/** One response in full, with its neighbours in the list. Guarded with /admin. */
export async function load({ locals, params }) {
	if (!isUuid(params.id)) error(404);
	let rows;
	try {
		rows = await loadFeedback(locals.createAdminClient(), feedback);
	} catch (e) {
		console.error('feedback response failed', e);
		error(500);
	}
	const index = rows.findIndex((r) => r.id === params.id);
	if (index === -1) error(404);
	const row = rows[index];
	return {
		ref: shortRef(row.id),
		submitted_on: row.submitted_on,
		position: index + 1,
		total: rows.length,
		newer: rows[index - 1]?.id ?? null,
		older: rows[index + 1]?.id ?? null,
		lines: describe(feedback, row.answers ?? { values: {}, other: {} })
	};
}
