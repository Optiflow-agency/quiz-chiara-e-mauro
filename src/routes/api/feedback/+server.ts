import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { feedback } from '$lib/content/feedback.it';
import { parseAnswers } from '$lib/feedback/flow';
import { isAdmin } from '$lib/server/admin';
import { acceptAnswers, MAX_FEEDBACK_BYTES, saveFeedback } from '$lib/server/feedback';

/**
 * Stores one anonymous feedback response. Nothing about the sender is kept: no account, no IP,
 * no exact time. Staff accounts are answered as if stored, but nothing is written.
 */
export const POST: RequestHandler = async ({ request, locals }) => {
	if (Number(request.headers.get('content-length') ?? 0) > MAX_FEEDBACK_BYTES) {
		return json({ error: 'invalid' }, { status: 413 });
	}
	let body: unknown;
	try {
		const text = await request.text();
		if (new TextEncoder().encode(text).length > MAX_FEEDBACK_BYTES) {
			return json({ error: 'invalid' }, { status: 413 });
		}
		body = JSON.parse(text);
	} catch {
		return json({ error: 'invalid' }, { status: 400 });
	}
	const raw = (body as { answers?: unknown } | null)?.answers;

	const parsed = parseAnswers(raw);
	const answers = parsed && acceptAnswers(feedback, parsed);
	if (!answers) return json({ error: 'invalid' }, { status: 400 });

	const admin = locals.createAdminClient();
	if (await isAdmin(admin, await locals.getUser())) return json({ ok: true });

	if (!(await saveFeedback(admin, feedback, answers))) {
		console.error('feedback: insert failed');
		return json({ error: 'save' }, { status: 500 });
	}
	return json({ ok: true });
};
