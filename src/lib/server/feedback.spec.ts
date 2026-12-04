import { describe, expect, it, vi } from 'vitest';
import { feedback } from '$lib/content/feedback.it';
import type { FeedbackAnswers } from '$lib/feedback/types';
import { acceptAnswers, feedbackCsv, nps, summarize, verifyTurnstile } from './feedback';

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

describe('verifyTurnstile', () => {
	const reply = (body: unknown, ok = true) =>
		vi.fn().mockResolvedValue({ ok, json: async () => body }) as unknown as typeof fetch;

	it('passes only on an explicit success from Cloudflare', async () => {
		expect(await verifyTurnstile(reply({ success: true }), 'secret', 'token')).toBe(true);
		expect(await verifyTurnstile(reply({ success: false }), 'secret', 'token')).toBe(false);
		expect(await verifyTurnstile(reply({ success: true }, false), 'secret', 'token')).toBe(false);
	});

	it('fails closed without a secret, a token, or a network', async () => {
		const fetcher = reply({ success: true });
		expect(await verifyTurnstile(fetcher, undefined, 'token')).toBe(false);
		expect(await verifyTurnstile(fetcher, 'secret', '')).toBe(false);
		expect(fetcher).not.toHaveBeenCalled();
		const broken = vi.fn().mockRejectedValue(new Error('down')) as unknown as typeof fetch;
		expect(await verifyTurnstile(broken, 'secret', 'token')).toBe(false);
	});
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
