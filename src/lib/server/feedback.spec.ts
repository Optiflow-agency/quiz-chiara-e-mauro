import { describe, expect, it } from 'vitest';
import { feedback } from '$lib/content/feedback.it';
import type { FeedbackAnswers } from '$lib/feedback/types';
import {
	acceptAnswers,
	describe as describeAnswers,
	feedbackCsv,
	isUuid,
	kpis,
	nps,
	responseCard,
	shortRef,
	summarize
} from './feedback';

const grid = (rows: string[], value: string) => Object.fromEntries(rows.map((r) => [r, value]));
const d2Rows = [
	'apertura',
	'chiara_soldi',
	'mauro_mercati',
	'mauro_pensione',
	'mauro_successione',
	'domande'
];
const d6Rows = ['accoglienza', 'location', 'ritmo', 'audio_slide', 'aperitivo'];

const complete = (): FeedbackAnswers => ({
	values: {
		d1: '4',
		d2: grid(d2Rows, '5'),
		d3: 'La routine dello stipendio',
		d4: 'giusto',
		d5: 'no',
		d6: grid(d6Rows, '4'),
		d7: 'non_letti',
		d8: 'no_non_compilato',
		d10: 'non_sapevo',
		d13: ['investire', 'altro'],
		d14: 'sicuramente',
		d15: '9',
		d16: ['passaparola'],
		d17: 'solo'
	},
	other: { d13: '=cmd' }
});

describe('acceptAnswers', () => {
	it('accepts a complete response', () => {
		expect(acceptAnswers(feedback, complete())?.values.d1).toBe('4');
	});

	it('refuses a response with a required question unanswered', () => {
		const answers = complete();
		delete answers.values.d15;
		expect(acceptAnswers(feedback, answers)).toBeNull();
	});
});

describe('summary and export', () => {
	it('computes the NPS', () => {
		expect(nps(['10', '9', '7', '3'])).toBe(25);
		expect(nps([])).toBeNull();
	});

	it('counts choices, averages scales and keeps «Altro» texts', () => {
		const a = complete();
		const b = complete();
		b.values.d1 = '2';
		b.values.d15 = '5';
		const summary = summarize(feedback, [a, b]);
		const d1 = summary.find((s) => s.id === 'd1');
		expect(d1?.kind === 'scale' && d1.average).toBe(3);
		const d15 = summary.find((s) => s.id === 'd15');
		expect(d15?.kind === 'scale' && d15.nps).toBe(0);
		const d13 = summary.find((s) => s.id === 'd13');
		expect(d13?.kind === 'choices' && d13.counts.find((c) => c.value === 'investire')?.count).toBe(
			2
		);
		expect(d13?.kind === 'choices' && d13.others).toEqual(['=cmd', '=cmd']);
		const d7 = summary.find((s) => s.id === 'd7');
		expect(d7?.kind === 'scale' && d7.average).toBeNull();
		expect(summary.some((s) => s.id === 'd8_msg')).toBe(false);
	});

	it('writes one CSV line per response, with labels and formulas neutralised', () => {
		const csv = feedbackCsv(feedback, [
			{ id: '1', version: '1.0.0', submitted_on: '2026-12-05', answers: complete() }
		]);
		const [header, line] = csv.replace('﻿', '').trim().split('\r\n');
		expect(header.startsWith('Data;Versione;D1 ')).toBe(true);
		expect(line).toContain('Iniziare a investire | Altro');
		expect(line).toContain("'=cmd");
		expect(line).toContain('Non li ho letti');
	});
});

describe('dashboard', () => {
	it('computes the headline figures', () => {
		const a = complete();
		const b = complete();
		b.values.d1 = '2';
		b.values.d14 = 'no';
		b.values.d10 = 'richiesta';
		b.values.d11 = 'non_ancora';
		const k = kpis([a, b]);
		expect(k).toEqual({ total: 2, liked: 3, nps: 100, wouldReturn: 50, requestedCall: 50 });
		expect(kpis([])).toEqual({
			total: 0,
			liked: null,
			nps: null,
			wouldReturn: null,
			requestedCall: null
		});
	});

	it('spells a response out in questionnaire order, with labels', () => {
		const lines = describeAnswers(feedback, complete());
		expect(lines[0]).toEqual({
			code: 'D1',
			label: feedback.questions[0].label,
			answer: ['4 su 5']
		});
		const d2 = lines.find((l) => l.code === 'D2');
		expect(d2?.answer).toHaveLength(6);
		expect(lines.find((l) => l.code === 'D3')?.text).toBe(true);
		expect(lines.find((l) => l.code === 'D7')?.answer).toEqual(['Non li ho letti']);
		expect(lines.find((l) => l.code === 'D13')).toMatchObject({
			answer: ['Iniziare a investire', 'Altro'],
			other: '=cmd'
		});
		expect(lines.find((l) => l.code === 'D15')?.answer).toEqual(['9 su 10 (da 0)']);
		expect(lines.some((l) => l.code === 'D5.1')).toBe(false);
	});

	it('builds a list card with a searchable text', () => {
		const card = responseCard(feedback, {
			id: '3f2a9c10-0000-4000-8000-000000000000',
			version: '1.0.0',
			submitted_on: '2026-12-05',
			answers: complete()
		});
		expect(card).toMatchObject({
			ref: '3F2A9C',
			liked: '4',
			nps: '9',
			call: 'Non sapevo che si potesse fare',
			quote: 'La routine dello stipendio'
		});
		expect(card.haystack).toContain('routine');
		expect(card.haystack).toContain('=cmd');
	});

	it('accepts only uuids as response ids', () => {
		expect(isUuid('3f2a9c10-0000-4000-8000-000000000000')).toBe(true);
		expect(isUuid('../etc')).toBe(false);
		expect(shortRef('abcdef12-0000')).toBe('ABCDEF');
	});
});
