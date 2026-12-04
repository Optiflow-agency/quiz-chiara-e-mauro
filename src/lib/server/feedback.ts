import type { SupabaseClient } from '@supabase/supabase-js';
import { isComplete, prune } from '$lib/feedback/flow';
import type { FeedbackAnswers, FeedbackCatalogue, Question } from '$lib/feedback/types';

/** A larger body is refused before parsing (the longest honest one is a few kilobytes). */
export const MAX_FEEDBACK_BYTES = 24_000;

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

/** Every response to the catalogue's event, newest day first (a few hundred at most). */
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
			.order('submitted_on', { ascending: false })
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

// ---------------------------------------------------------------------------
// Dashboard: headline figures, the list of responses, one response in full
// ---------------------------------------------------------------------------

export interface Kpis {
	total: number;
	/** Mean of D1 (1-5). */
	liked: number | null;
	/** NPS of D15. */
	nps: number | null;
	/** % of D14 «sicuramente» or «probabilmente». */
	wouldReturn: number | null;
	/** % of D10 «l'ho richiesta». */
	requestedCall: number | null;
}

const share = (part: number, whole: number) =>
	whole === 0 ? null : Math.round((part / whole) * 100);

export function kpis(responses: FeedbackAnswers[]): Kpis {
	const values = (id: string) =>
		responses.map((r) => r.values?.[id]).filter((v): v is string => typeof v === 'string');
	const d14 = values('d14');
	const d10 = values('d10');
	return {
		total: responses.length,
		liked: average(values('d1')),
		nps: nps(values('d15')),
		wouldReturn: share(
			d14.filter((v) => v === 'sicuramente' || v === 'probabilmente').length,
			d14.length
		),
		requestedCall: share(d10.filter((v) => v === 'richiesta').length, d10.length)
	};
}

/** A response as question / answer lines, in questionnaire order; unanswered ones are left out. */
export interface AnswerLine {
	code: string;
	label: string;
	/** One line, or several (a multi's choices, a grid's rows). */
	answer: string[];
	other?: string;
	/** Free text: shown as a quote. */
	text?: boolean;
}

export function describe(catalogue: FeedbackCatalogue, answers: FeedbackAnswers): AnswerLine[] {
	const lines: AnswerLine[] = [];
	for (const q of catalogue.questions) {
		const v = answers.values?.[q.id];
		if (v === undefined || q.type === 'message') continue;
		const base = { code: q.code, label: q.label };
		const scale = (x: string, min: number, max: number, skip?: { value: string; label: string }) =>
			x === skip?.value ? skip.label : `${x} su ${max}${min === 0 ? ' (da 0)' : ''}`;
		switch (q.type) {
			case 'text':
				lines.push({ ...base, answer: [String(v)], text: true });
				break;
			case 'scale':
				lines.push({ ...base, answer: [scale(String(v), q.min, q.max, q.skip)] });
				break;
			case 'grid': {
				const g = v as Record<string, string>;
				lines.push({
					...base,
					answer: q.rows
						.filter((r) => g[r.id] !== undefined)
						.map((r) => `${r.label}: ${scale(g[r.id], q.min, q.max, q.skip)}`)
				});
				break;
			}
			case 'single':
			case 'multi': {
				const picked = Array.isArray(v) ? v : [String(v)];
				lines.push({
					...base,
					answer: picked.map((x) => q.options.find((o) => o.value === x)?.label ?? x),
					other: answers.other?.[q.id]
				});
				break;
			}
		}
	}
	return lines;
}

/** One line in the list of responses. */
export interface ResponseCard {
	id: string;
	/** Short, stable reference shown to admins (from the random id; says nothing about the person). */
	ref: string;
	submitted_on: string;
	liked?: string;
	nps?: string;
	call?: string;
	/** The first open answer, to recognise the response at a glance. */
	quote?: string;
	/** Every free text of the response, lower-cased, for the search. */
	haystack: string;
}

export const shortRef = (id: string) => id.replace(/-/g, '').slice(0, 6).toUpperCase();

export function responseCard(catalogue: FeedbackCatalogue, row: FeedbackRow): ResponseCard {
	const a = row.answers ?? { values: {}, other: {} };
	const v = a.values ?? {};
	const d10 = catalogue.questions.find((q) => q.id === 'd10');
	const texts = catalogue.questions
		.filter((q) => q.type === 'text')
		.map((q) => v[q.id])
		.filter((t): t is string => typeof t === 'string');
	return {
		id: row.id,
		ref: shortRef(row.id),
		submitted_on: row.submitted_on,
		liked: typeof v.d1 === 'string' ? v.d1 : undefined,
		nps: typeof v.d15 === 'string' ? v.d15 : undefined,
		call:
			d10?.type === 'single' && typeof v.d10 === 'string'
				? d10.options.find((o) => o.value === v.d10)?.label
				: undefined,
		quote: texts[0],
		haystack: [...texts, ...Object.values(a.other ?? {})].join('\n').toLowerCase()
	};
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (id: string) => UUID.test(id);
