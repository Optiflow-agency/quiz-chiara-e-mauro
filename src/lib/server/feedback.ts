import type { SupabaseClient } from '@supabase/supabase-js';
import { isComplete, prune } from '$lib/feedback/flow';
import type { FeedbackAnswers, FeedbackCatalogue, Question } from '$lib/feedback/types';

/** A larger body is refused before parsing (the longest honest one is a few kilobytes). */
export const MAX_FEEDBACK_BYTES = 24_000;

const SITEVERIFY = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

/**
 * Asks Cloudflare whether a Turnstile token is genuine. Fails closed: no secret, no token, a
 * network error or any unexpected reply all count as a failed check.
 */
export async function verifyTurnstile(
	fetcher: typeof fetch,
	secret: string | undefined,
	token: string
): Promise<boolean> {
	if (!secret || !token || token.length > 4096) return false;
	try {
		const body = new URLSearchParams({ secret, response: token });
		const response = await fetcher(SITEVERIFY, { method: 'POST', body });
		if (!response.ok) return false;
		const result = (await response.json()) as { success?: unknown };
		return result.success === true;
	} catch {
		return false;
	}
}

/** The answers to store, or null when a required question is unanswered. */
export function acceptAnswers(
	catalogue: FeedbackCatalogue,
	answers: FeedbackAnswers
): FeedbackAnswers | null {
	const kept = prune(catalogue, answers);
	return isComplete(catalogue, kept) ? kept : null;
}

export async function saveFeedback(
	admin: SupabaseClient,
	catalogue: FeedbackCatalogue,
	answers: FeedbackAnswers
): Promise<boolean> {
	const { error } = await admin
		.from('event_feedback')
		.insert({ event: catalogue.event, version: catalogue.version, answers });
	return !error;
}

export interface FeedbackRow {
	id: string;
	version: string;
	submitted_on: string;
	answers: FeedbackAnswers;
}

/** Every response to the catalogue's event, oldest first (a few hundred at most). */
export async function loadFeedback(
	admin: SupabaseClient,
	catalogue: FeedbackCatalogue
): Promise<FeedbackRow[]> {
	const rows: FeedbackRow[] = [];
	const PAGE = 1000;
	for (let from = 0; ; from += PAGE) {
		const { data, error } = await admin
			.from('event_feedback')
			.select('id, version, submitted_on, answers')
			.eq('event', catalogue.event)
			.order('submitted_on')
			.order('id')
			.range(from, from + PAGE - 1);
		if (error) throw error;
		rows.push(...(data as FeedbackRow[]));
		if (data.length < PAGE) return rows;
	}
}

// ---------------------------------------------------------------------------
// Summary for the admin page
// ---------------------------------------------------------------------------

export interface Count {
	value: string;
	label: string;
	count: number;
}

export type QuestionSummary = {
	id: string;
	code: string;
	label: string;
	/** How many responses answered it. */
	answered: number;
} & (
	| { kind: 'choices'; counts: Count[]; others: string[] }
	| { kind: 'scale'; counts: Count[]; average: number | null; nps: number | null }
	| {
			kind: 'grid';
			rows: { id: string; label: string; counts: Count[]; average: number | null }[];
	  }
	| { kind: 'texts'; texts: string[] }
);

const range = (min: number, max: number) =>
	Array.from({ length: max - min + 1 }, (_, i) => String(min + i));

function tally(keys: { value: string; label: string }[], values: string[]): Count[] {
	return keys.map((k) => ({ ...k, count: values.filter((v) => v === k.value).length }));
}

function average(values: string[]): number | null {
	const numbers = values.map(Number).filter((n) => Number.isFinite(n));
	if (numbers.length === 0) return null;
	return Math.round((numbers.reduce((a, b) => a + b, 0) / numbers.length) * 10) / 10;
}

/** Net Promoter Score on a 0-10 scale: % of 9-10 minus % of 0-6, rounded. */
export function nps(values: string[]): number | null {
	const numbers = values.map(Number).filter((n) => Number.isInteger(n) && n >= 0 && n <= 10);
	if (numbers.length === 0) return null;
	const promoters = numbers.filter((n) => n >= 9).length;
	const detractors = numbers.filter((n) => n <= 6).length;
	return Math.round(((promoters - detractors) / numbers.length) * 100);
}

const scaleKeys = (q: Extract<Question, { type: 'scale' | 'grid' }>) => [
	...range(q.min, q.max).map((v) => ({ value: v, label: v })),
	...(q.skip ? [q.skip] : [])
];

/** Counts, averages and texts per question; messages are left out. */
export function summarize(
	catalogue: FeedbackCatalogue,
	responses: FeedbackAnswers[]
): QuestionSummary[] {
	const out: QuestionSummary[] = [];
	for (const q of catalogue.questions) {
		const given = responses.filter((r) => r.values?.[q.id] !== undefined);
		const values = given.map((r) => r.values[q.id]);
		const base = { id: q.id, code: q.code, label: q.label, answered: given.length };
		switch (q.type) {
			case 'message':
				break;
			case 'text':
				out.push({ ...base, kind: 'texts', texts: values.map(String) });
				break;
			case 'single':
			case 'multi':
				out.push({
					...base,
					kind: 'choices',
					counts: tally([...q.options], values.flat() as string[]),
					others: given.map((r) => r.other?.[q.id]).filter((t): t is string => Boolean(t))
				});
				break;
			case 'scale': {
				const strings = values as string[];
				const numeric = strings.filter((v) => v !== q.skip?.value);
				out.push({
					...base,
					kind: 'scale',
					counts: tally(scaleKeys(q), strings),
					average: average(numeric),
					nps: q.min === 0 && q.max === 10 ? nps(numeric) : null
				});
				break;
			}
			case 'grid': {
				const grids = values as Record<string, string>[];
				out.push({
					...base,
					kind: 'grid',
					rows: q.rows.map((row) => {
						const cells = grids.map((g) => g[row.id]).filter((v) => v !== undefined);
						return {
							id: row.id,
							label: row.label,
							counts: tally(scaleKeys(q), cells),
							average: average(cells.filter((v) => v !== q.skip?.value))
						};
					})
				});
				break;
			}
		}
	}
	return out;
}

// ---------------------------------------------------------------------------
// CSV export: one row per response, one column per question (grid rows and «Altro» texts apart)
// ---------------------------------------------------------------------------

function cell(value: string): string {
	// Spreadsheet formula injection: a leading =, +, -, @ (or tab/CR) is neutralised.
	const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
	return /[";\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function feedbackCsv(catalogue: FeedbackCatalogue, rows: FeedbackRow[]): string {
	const columns: { header: string; get: (a: FeedbackAnswers) => string }[] = [];
	const labelOf = (q: Question, v: string) =>
		q.type === 'single' || q.type === 'multi'
			? (q.options.find((o) => o.value === v)?.label ?? v)
			: q.type === 'scale' || q.type === 'grid'
				? v === q.skip?.value
					? q.skip.label
					: v
				: v;
	for (const q of catalogue.questions) {
		if (q.type === 'message') continue;
		if (q.type === 'grid') {
			for (const row of q.rows) {
				columns.push({
					header: `${q.code} ${row.label}`,
					get: (a) => {
						const v = (a.values[q.id] as Record<string, string> | undefined)?.[row.id];
						return v === undefined ? '' : labelOf(q, v);
					}
				});
			}
			continue;
		}
		columns.push({
			header: `${q.code} ${q.label}`,
			get: (a) => {
				const v = a.values[q.id];
				if (v === undefined) return '';
				return Array.isArray(v) ? v.map((x) => labelOf(q, x)).join(' | ') : labelOf(q, String(v));
			}
		});
		if ((q.type === 'single' || q.type === 'multi') && q.options.some((o) => o.other)) {
			columns.push({ header: `${q.code} Altro (testo)`, get: (a) => a.other?.[q.id] ?? '' });
		}
	}
	const header = ['Data', 'Versione', ...columns.map((c) => c.header)];
	const lines = rows.map((r) => [
		r.submitted_on,
		r.version,
		...columns.map((c) => c.get(r.answers ?? { values: {}, other: {} }))
	]);
	// BOM so Excel opens the accents right; semicolons for Italian-locale Excel.
	return '﻿' + [header, ...lines].map((line) => line.map(cell).join(';')).join('\r\n') + '\r\n';
}
