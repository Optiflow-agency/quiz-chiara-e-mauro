/**
 * The post-event feedback questionnaire: a second, anonymous survey, separate from the map
 * questionnaire (its own content, screens, storage and admin page; nothing here is shared with
 * `src/lib/survey`).
 */

/** A question is shown only when the answer to `q` is (or, for a multi, contains) one of `in`. */
export interface ShowWhen {
	q: string;
	in: readonly string[];
}

export interface Choice {
	value: string;
	label: string;
	/** "Altro (specifica)": choosing it opens a short text field. */
	other?: boolean;
}

/** An extra answer outside the numbers, such as «Non ricordo». */
export interface Skip {
	value: string;
	label: string;
}

interface Base {
	id: string;
	/** Short code shown to admins (D1, D5.1, …). */
	code: string;
	label: string;
	note?: string;
	show?: ShowWhen;
}

export type Question = Base &
	(
		| {
				type: 'scale';
				min: number;
				max: number;
				minLabel?: string;
				maxLabel?: string;
				skip?: Skip;
		  }
		| {
				type: 'grid';
				min: number;
				max: number;
				minLabel?: string;
				maxLabel?: string;
				rows: readonly { id: string; label: string }[];
				skip?: Skip;
		  }
		| { type: 'single'; options: readonly Choice[] }
		| { type: 'multi'; options: readonly Choice[]; maxChoices?: number }
		| { type: 'text'; maxLength: number }
		/** Not a question: a message on its own screen. */
		| { type: 'message'; link?: { label: string; href: string } }
	);

export type QuestionOf<T extends Question['type']> = Extract<Question, { type: T }>;

/** A chapter screen; it is placed before the question with id `before`. */
export interface Section {
	id: string;
	before: string;
	title: string;
	accent?: string;
	intro?: string;
}

export interface FeedbackCatalogue {
	/** Stored with every response, so a later edit of the questions can be told apart. */
	version: string;
	/** Which event the responses are about. */
	event: string;
	sections: readonly Section[];
	questions: readonly Question[];
}

/** A scale or single choice: the value; a multi: the values; a grid: row id -> value. */
export type FeedbackValue = string | string[] | Record<string, string>;

export interface FeedbackAnswers {
	/** Question id -> answer. Unanswered questions have no entry. */
	values: Record<string, FeedbackValue>;
	/** Question id -> the text typed under its «Altro» choice. */
	other: Record<string, string>;
}

export const OTHER_MAX_LENGTH = 200;
