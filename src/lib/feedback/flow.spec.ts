import { describe, expect, it } from 'vitest';
import { feedback } from '$lib/content/feedback.it';
import {
	buildScreens,
	firstGap,
	isComplete,
	isValidValue,
	parseAnswers,
	prune,
	visibleQuestions
} from './flow';
import type { FeedbackAnswers, Question } from './types';

const ids = (values: FeedbackAnswers['values']) =>
	visibleQuestions(feedback, values).map((q) => q.id);
const q = (id: string) => feedback.questions.find((x) => x.id === id) as Question;

const grid = (question: string, value: string) =>
	Object.fromEntries(
		(q(question) as Extract<Question, { type: 'grid' }>).rows.map((r) => [r.id, value])
	);

/** A complete set of answers for the shortest path. */
const base = (): FeedbackAnswers['values'] => ({
	d1: '5',
	d2: grid('d2', '4'),
	d4: 'giusto',
	d5: 'no',
	d6: grid('d6', '5'),
	d7: 'non_letti',
	d8: 'no_non_compilato',
	d10: 'non_sapevo',
	d13: ['investire'],
	d14: 'sicuramente',
	d15: '10',
	d16: ['passaparola'],
	d17: 'solo'
});

describe('the catalogue', () => {
	it('has unique ids, and each condition names an earlier question and its real values', () => {
		const seen = new Map<string, Question>();
		for (const question of feedback.questions) {
			expect(seen.has(question.id)).toBe(false);
			if (question.show) {
				const target = seen.get(question.show.q);
				expect(target, `${question.id} depends on ${question.show.q}`).toBeDefined();
				const values =
					target!.type === 'single' || target!.type === 'multi'
						? target!.options.map((o) => o.value)
						: [];
				for (const v of question.show.in) expect(values).toContain(v);
			}
			seen.set(question.id, question);
		}
		for (const section of feedback.sections) expect(seen.has(section.before)).toBe(true);
	});
});

describe('branching', () => {
	it('shows D5.1 only to who answered «Sì» to D5', () => {
		expect(ids({ d5: 'si' })).toContain('d5_1');
		expect(ids({ d5: 'non_ancora' })).not.toContain('d5_1');
	});

	it('D8: «Sì» goes to D9 and D9.1, «No, anche se…» to the message, the other «No» skips both', () => {
		expect(ids({ d8: 'si' })).toEqual(expect.arrayContaining(['d9', 'd9_1']));
		expect(ids({ d8: 'si' })).not.toContain('d8_msg');
		expect(ids({ d8: 'no_compilato' })).toContain('d8_msg');
		expect(ids({ d8: 'no_compilato' })).not.toContain('d9');
		const none = ids({ d8: 'no_non_compilato' });
		expect(none).not.toContain('d8_msg');
		expect(none).not.toContain('d9');
	});

	it('D10 leads to its own branch, then everyone reaches D13', () => {
		const branch = ['d10_1', 'd11', 'd11_1', 'd11_2', 'd12', 'd12_1', 'd12_2', 'd12_3'];
		const after = (d10: string, extra: FeedbackAnswers['values'] = {}) =>
			ids({ d10, ...extra }).filter((id) => branch.includes(id));
		expect(after('richiesta')).toEqual(['d11']);
		expect(after('richiesta', { d11: 'chiamata_fatta' })).toEqual(['d11', 'd11_1', 'd11_2']);
		expect(after('richiesta', { d11: 'non_ancora' })).toEqual(['d11']);
		expect(after('non_riuscito')).toEqual(['d10_1']);
		expect(after('scelto_no')).toEqual(['d12']);
		expect(after('non_sapevo')).toEqual([]);
		for (const d10 of ['richiesta', 'non_riuscito', 'scelto_no', 'non_sapevo']) {
			expect(ids({ d10 })).toContain('d13');
		}
	});

	it('D12 shows one follow-up for its reason', () => {
		const follow = (d12: string) =>
			ids({ d10: 'scelto_no', d12 }).filter((id) => id.startsWith('d12_'));
		expect(follow('vendita')).toEqual(['d12_1']);
		expect(follow('fiducia')).toEqual(['d12_1']);
		expect(follow('troppo_piccola')).toEqual(['d12_2']);
		expect(follow('da_solo')).toEqual(['d12_2']);
		expect(follow('ha_consulente')).toEqual(['d12_3']);
		expect(follow('momento')).toEqual([]);
		expect(follow('altro')).toEqual([]);
	});

	it('hides a whole branch when the answer that opened it changes', () => {
		const values = { d10: 'scelto_no', d12: 'vendita', d12_1: 'testo' };
		expect(ids(values)).toContain('d12_1');
		expect(ids({ ...values, d10: 'richiesta' })).not.toContain('d12_1');
	});
});

describe('answers', () => {
	it('checks each kind of answer', () => {
		expect(isValidValue(q('d1'), '5')).toBe(true);
		expect(isValidValue(q('d1'), '6')).toBe(false);
		expect(isValidValue(q('d7'), 'non_letti')).toBe(true);
		expect(isValidValue(q('d1'), 'non_letti')).toBe(false);
		expect(isValidValue(q('d15'), '0')).toBe(true);
		expect(isValidValue(q('d15'), '11')).toBe(false);
		expect(isValidValue(q('d2'), grid('d2', 'nr'))).toBe(true);
		expect(isValidValue(q('d6'), grid('d6', 'nr'))).toBe(false);
		expect(isValidValue(q('d2'), { apertura: '3' })).toBe(false);
		expect(isValidValue(q('d13'), ['investire', 'pensione'])).toBe(true);
		expect(isValidValue(q('d13'), ['investire', 'pensione', 'coppia'])).toBe(false);
		expect(isValidValue(q('d13'), [])).toBe(false);
		expect(isValidValue(q('d4'), 'boh')).toBe(false);
		expect(isValidValue(q('d3'), '   ')).toBe(false);
		expect(isValidValue(q('d3'), 'x'.repeat(1001))).toBe(false);
	});

	it('blocks the way at the first required question without an answer', () => {
		const values = base();
		delete values.d4;
		const screens = buildScreens(feedback, values);
		expect(screens[firstGap(screens, values)].id).toBe('d4');
		expect(firstGap(buildScreens(feedback, base()), base())).toBe(-1);
	});

	it('lets free text and messages be passed by', () => {
		expect(isComplete(feedback, { values: base(), other: {} })).toBe(true);
		const withMessage = { ...base(), d8: 'no_compilato' };
		expect(isComplete(feedback, { values: withMessage, other: {} })).toBe(true);
	});

	it('drops answers to hidden questions, invalid values and «Altro» texts without their choice', () => {
		const answers: FeedbackAnswers = {
			values: { ...base(), d5_1: 'nascosta', d4: 'boh', d16: ['passaparola'], d3: '  utile  ' },
			other: { d16: 'non scelto', d13: 'x' }
		};
		const pruned = prune(feedback, answers);
		expect(pruned.values.d5_1).toBeUndefined();
		expect(pruned.values.d4).toBeUndefined();
		expect(pruned.values.d3).toBe('utile');
		expect(pruned.other).toEqual({});

		const withOther = prune(feedback, {
			values: { ...base(), d16: ['altro'] },
			other: { d16: '  un podcast ' }
		});
		expect(withOther.other).toEqual({ d16: 'un podcast' });
	});

	it('parses only the expected shape', () => {
		expect(parseAnswers({ values: { d1: '5' }, other: {} })).toEqual({
			values: { d1: '5' },
			other: {}
		});
		expect(parseAnswers({ values: { d1: 5 }, other: {} })).toBeNull();
		expect(parseAnswers({ values: {} })).toBeNull();
		expect(parseAnswers([])).toBeNull();
		expect(parseAnswers({ values: { d2: { a: 1 } }, other: {} })).toBeNull();
	});
});
