import {
	OTHER_MAX_LENGTH,
	type FeedbackAnswers,
	type FeedbackCatalogue,
	type FeedbackValue,
	type Question,
	type Section
} from './types';

export type FeedbackScreen =
	| { kind: 'welcome'; id: 'welcome' }
	| {
			kind: 'question';
			id: string;
			question: Question;
			/** The chapter the question belongs to, shown above it as a small label. */
			section?: Section;
	  }
	| { kind: 'end'; id: 'end' };

export const emptyAnswers = (): FeedbackAnswers => ({ values: {}, other: {} });

/** Whether a question's condition holds for these answers (always, when it has none). */
export function isShown(question: Question, values: FeedbackAnswers['values']): boolean {
	if (!question.show) return true;
	const answer = values[question.show.q];
	if (typeof answer === 'string') return question.show.in.includes(answer);
	if (Array.isArray(answer)) return answer.some((v) => question.show!.in.includes(v));
	return false;
}

/**
 * The questions shown for these answers, in order. A condition may only name an earlier
 * question, so one pass is enough: a hidden question's answer does not show anything.
 */
export function visibleQuestions(
	catalogue: FeedbackCatalogue,
	values: FeedbackAnswers['values']
): Question[] {
	const shown: Question[] = [];
	const seen: FeedbackAnswers['values'] = {};
	for (const question of catalogue.questions) {
		if (!isShown(question, seen)) continue;
		shown.push(question);
		if (values[question.id] !== undefined) seen[question.id] = values[question.id];
	}
	return shown;
}

/** Free text and messages may be passed by; every other question needs a complete answer. */
export const mustAnswer = (question: Question) =>
	question.type !== 'text' && question.type !== 'message';

/** Whether `value` is a complete, valid answer to `question`. */
export function isValidValue(question: Question, value: FeedbackValue | undefined): boolean {
	if (value === undefined) return false;
	const scaleValues = (min: number, max: number, skip?: { value: string }) => {
		const allowed = new Set<string>();
		for (let n = min; n <= max; n++) allowed.add(String(n));
		if (skip) allowed.add(skip.value);
		return allowed;
	};
	switch (question.type) {
		case 'scale':
			return (
				typeof value === 'string' &&
				scaleValues(question.min, question.max, question.skip).has(value)
			);
		case 'grid': {
			if (typeof value !== 'object' || Array.isArray(value)) return false;
			const allowed = scaleValues(question.min, question.max, question.skip);
			const rows = question.rows.map((r) => r.id);
			return (
				Object.keys(value).length === rows.length &&
				rows.every((row) => typeof value[row] === 'string' && allowed.has(value[row]))
			);
		}
		case 'single':
			return typeof value === 'string' && question.options.some((o) => o.value === value);
		case 'multi':
			return (
				Array.isArray(value) &&
				value.length > 0 &&
				new Set(value).size === value.length &&
				(question.maxChoices === undefined || value.length <= question.maxChoices) &&
				value.every((v) => question.options.some((o) => o.value === v))
			);
		case 'text':
			return typeof value === 'string' && value.trim() !== '' && value.length <= question.maxLength;
		case 'message':
			return false;
	}
}

/** The «Altro» choice of a question, when it has one. */
export function otherChoice(question: Question): string | undefined {
	if (question.type !== 'single' && question.type !== 'multi') return undefined;
	return question.options.find((o) => o.other)?.value;
}

/** Whether the «Altro» choice of `question` is among the answers. */
function picksOther(question: Question, value: FeedbackValue | undefined): boolean {
	const other = otherChoice(question);
	if (!other || value === undefined) return false;
	return Array.isArray(value) ? value.includes(other) : value === other;
}

/**
 * The answers that still count: only those to visible questions, each one valid, and an «Altro»
 * text only next to its choice. Used on the device before sending and again on the server.
 */
export function prune(catalogue: FeedbackCatalogue, answers: FeedbackAnswers): FeedbackAnswers {
	const result = emptyAnswers();
	for (const question of visibleQuestions(catalogue, answers.values)) {
		const value = answers.values[question.id];
		if (!isValidValue(question, value)) continue;
		result.values[question.id] = question.type === 'text' ? (value as string).trim() : value!;
		const text = answers.other[question.id]?.trim();
		if (text && picksOther(question, value)) {
			result.other[question.id] = text.slice(0, OTHER_MAX_LENGTH);
		}
	}
	// A condition may hang on an answer that was just dropped: prune until nothing changes.
	const again = visibleQuestions(catalogue, result.values).map((q) => q.id);
	for (const id of Object.keys(result.values)) {
		if (!again.includes(id)) {
			delete result.values[id];
			delete result.other[id];
		}
	}
	return result;
}

/** Welcome, then each visible question (labelled with its chapter), then the end. */
export function buildScreens(
	catalogue: FeedbackCatalogue,
	values: FeedbackAnswers['values']
): FeedbackScreen[] {
	const screens: FeedbackScreen[] = [{ kind: 'welcome', id: 'welcome' }];
	const visible = visibleQuestions(catalogue, values);
	let section: Section | undefined;
	for (const question of catalogue.questions) {
		// The chapter follows catalogue order, so a hidden first question still opens it.
		section = catalogue.sections.find((s) => s.before === question.id) ?? section;
		if (!visible.includes(question)) continue;
		screens.push({ kind: 'question', id: question.id, question, section });
	}
	screens.push({ kind: 'end', id: 'end' });
	return screens;
}

/** The first question that still needs an answer, or -1: no screen after it can be reached. */
export function firstGap(screens: FeedbackScreen[], values: FeedbackAnswers['values']): number {
	return screens.findIndex(
		(s) =>
			s.kind === 'question' &&
			mustAnswer(s.question) &&
			!isValidValue(s.question, values[s.question.id])
	);
}

/** Questions (messages excluded) among the visible ones, for the progress bar. */
export const questionCount = (screens: FeedbackScreen[]) =>
	screens.filter((s) => s.kind === 'question' && s.question.type !== 'message').length;

/**
 * Parses a submitted body into answers, or null when its shape is wrong. Values are then
 * checked question by question with `prune`, which drops anything that does not fit.
 */
export function parseAnswers(input: unknown): FeedbackAnswers | null {
	const isRecord = (v: unknown): v is Record<string, unknown> =>
		typeof v === 'object' && v !== null && !Array.isArray(v);
	if (!isRecord(input) || !isRecord(input.values) || !isRecord(input.other)) return null;
	const values: FeedbackAnswers['values'] = {};
	for (const [id, v] of Object.entries(input.values)) {
		if (typeof v === 'string') values[id] = v;
		else if (Array.isArray(v) && v.every((x) => typeof x === 'string')) values[id] = v;
		else if (isRecord(v) && Object.values(v).every((x) => typeof x === 'string'))
			values[id] = v as Record<string, string>;
		else return null;
	}
	const other: FeedbackAnswers['other'] = {};
	for (const [id, v] of Object.entries(input.other)) {
		if (typeof v !== 'string') return null;
		other[id] = v;
	}
	return { values, other };
}

/** Whether every question that must be answered has a valid answer (the survey is complete). */
export function isComplete(catalogue: FeedbackCatalogue, answers: FeedbackAnswers): boolean {
	return visibleQuestions(catalogue, answers.values).every(
		(q) => !mustAnswer(q) || isValidValue(q, answers.values[q.id])
	);
}
