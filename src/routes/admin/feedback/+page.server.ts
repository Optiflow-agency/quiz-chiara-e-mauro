import { feedback } from '$lib/content/feedback.it';
import { kpis, loadFeedback, responseCard, summarize } from '$lib/server/feedback';

const PER_PAGE = 20;

/** The admin guard in hooks.server.ts has already let only admins through. */
export async function load({ locals, url }) {
	const view = url.searchParams.get('vista') === 'riepilogo' ? 'summary' : 'list';
	const search = (url.searchParams.get('q') ?? '').trim().slice(0, 100);
	let rows;
	try {
		rows = await loadFeedback(locals.createAdminClient(), feedback);
	} catch (error) {
		console.error('feedback dashboard failed', error);
		return { failed: true as const, view, search };
	}
	const answers = rows.map((r) => r.answers);
	const all = rows.map((r) => responseCard(feedback, r));
	const needle = search.toLowerCase();
	const found = needle ? all.filter((c) => c.haystack.includes(needle)) : all;
	const pages = Math.max(1, Math.ceil(found.length / PER_PAGE));
	const page = Math.min(Math.max(1, Number(url.searchParams.get('pagina')) || 1), pages);
	return {
		failed: false as const,
		view,
		search,
		kpis: kpis(answers),
		found: found.length,
		page,
		pages,
		cards: found.slice((page - 1) * PER_PAGE, page * PER_PAGE).map((c) => ({
			id: c.id,
			ref: c.ref,
			submitted_on: c.submitted_on,
			liked: c.liked,
			nps: c.nps,
			call: c.call,
			quote: c.quote
		})),
		summary: view === 'summary' ? summarize(feedback, answers) : []
	};
}
