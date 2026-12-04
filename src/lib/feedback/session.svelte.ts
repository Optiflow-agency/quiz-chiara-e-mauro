import { buildScreens, emptyAnswers, prune, questionCount } from './flow';
import type { FeedbackAnswers, FeedbackCatalogue, FeedbackValue } from './types';

/** Answers in progress, kept only for this browser tab (cleared when it is closed). */
const DRAFT_KEY = 'gnb-feedback-draft';
/** Set once the answers are sent, so the same device sees the thanks instead of the survey again. */
export const SENT_KEY = 'gnb-feedback-sent';

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function read(store: Store | null, version: string): FeedbackAnswers {
	try {
		const raw = store?.getItem(DRAFT_KEY);
		if (!raw) return emptyAnswers();
		const parsed = JSON.parse(raw) as { version?: string; answers?: FeedbackAnswers };
		if (parsed.version !== version || !parsed.answers) return emptyAnswers();
		return {
			values: { ...parsed.answers.values },
			other: { ...parsed.answers.other }
		};
	} catch {
		return emptyAnswers();
	}
}

export class FeedbackSession {
	readonly catalogue: FeedbackCatalogue;
	private readonly store: Store | null;
	answers = $state<FeedbackAnswers>(emptyAnswers());
	readonly screens = $derived.by(() => buildScreens(this.catalogue, this.answers.values));
	readonly questionCount = $derived(questionCount(this.screens));

	constructor(catalogue: FeedbackCatalogue, store: Store | null) {
		this.catalogue = catalogue;
		this.store = store;
		this.answers = read(store, catalogue.version);
	}

	setValue(id: string, value: FeedbackValue | undefined) {
		if (value === undefined) delete this.answers.values[id];
		else this.answers.values[id] = value;
		this.save();
	}

	setOther(id: string, text: string) {
		if (text.trim()) this.answers.other[id] = text;
		else delete this.answers.other[id];
		this.save();
	}

	/** What is sent: only the answers that still count. */
	submission(): FeedbackAnswers {
		return prune(this.catalogue, $state.snapshot(this.answers) as FeedbackAnswers);
	}

	clear() {
		this.answers = emptyAnswers();
		try {
			this.store?.removeItem(DRAFT_KEY);
		} catch {
			// Storage unavailable: nothing was kept.
		}
	}

	private save() {
		try {
			this.store?.setItem(
				DRAFT_KEY,
				JSON.stringify({ version: this.catalogue.version, answers: this.answers })
			);
		} catch {
			// Storage full or blocked: the answers stay in memory for this visit.
		}
	}
}
