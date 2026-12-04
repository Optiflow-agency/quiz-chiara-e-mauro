import { error } from '@sveltejs/kit';
import { feedback } from '$lib/content/feedback.it';
import { feedbackCsv, loadFeedback } from '$lib/server/feedback';

/** Every anonymous feedback response as CSV, one line each. Guarded with /admin. */
export async function GET({ locals }) {
	let rows;
	try {
		rows = await loadFeedback(locals.createAdminClient(), feedback);
	} catch (e) {
		console.error('feedback export failed', e);
		error(500);
	}
	return new Response(feedbackCsv(feedback, rows), {
		headers: {
			'content-type': 'text/csv; charset=utf-8',
			'content-disposition': `attachment; filename="feedback-${feedback.event}.csv"`,
			'cache-control': 'no-store'
		}
	});
}
