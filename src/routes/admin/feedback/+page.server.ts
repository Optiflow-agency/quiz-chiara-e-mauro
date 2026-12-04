import { feedback } from '$lib/content/feedback.it';
import { loadFeedback, summarize } from '$lib/server/feedback';

/** The admin guard in hooks.server.ts has already let only admins through. */
export async function load({ locals }) {
	try {
		const rows = await loadFeedback(locals.createAdminClient(), feedback);
		return {
			total: rows.length,
			summary: summarize(
				feedback,
				rows.map((r) => r.answers)
			)
		};
	} catch (error) {
		console.error('feedback summary failed', error);
		return { total: 0, summary: null };
	}
}
