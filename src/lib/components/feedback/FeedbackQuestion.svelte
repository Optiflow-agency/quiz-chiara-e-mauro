<script lang="ts">
	import { untrack } from 'svelte';
	import '../fields/fields.css';
	import Icon from '../Icon.svelte';
	import GridField from './GridField.svelte';
	import OptionsField from './OptionsField.svelte';
	import ScaleField from './ScaleField.svelte';
	import { messages as m } from '$lib/content/messages.it';
	import { feedbackMessages as fm } from '$lib/content/feedback.it';
	import type { FeedbackValue, Question } from '$lib/feedback/types';

	let {
		question,
		value,
		other,
		canBack,
		canNext,
		onchange,
		onother,
		onback,
		onnext
	}: {
		question: Question;
		value: FeedbackValue | undefined;
		other: string | undefined;
		canBack: boolean;
		/** False while the question still needs an answer. */
		canNext: boolean;
		onchange: (value: FeedbackValue | undefined) => void;
		onother: (text: string) => void;
		onback: () => void;
		onnext: () => void;
	} = $props();

	let draft = $state(untrack(() => (typeof value === 'string' ? value : '')));
	const answered = $derived(value !== undefined);
	const optional = $derived(question.type === 'text');
</script>

<article class="q">
	<fieldset class="f-field" data-focus tabindex="-1">
		<legend class="f-label">{question.label}</legend>
		{#if question.note}<p class="f-hint note">{question.note}</p>{/if}

		{#if question.type === 'scale'}
			<ScaleField
				name={question.id}
				label={question.label}
				min={question.min}
				max={question.max}
				minLabel={question.minLabel}
				maxLabel={question.maxLabel}
				skip={question.skip}
				value={typeof value === 'string' ? value : undefined}
				onchange={(v) => onchange(v)}
			/>
		{:else if question.type === 'grid'}
			<GridField
				{question}
				value={value && typeof value === 'object' && !Array.isArray(value) ? value : undefined}
				onchange={(v) => onchange(v)}
			/>
		{:else if question.type === 'single' || question.type === 'multi'}
			<OptionsField
				{question}
				value={typeof value === 'string' || Array.isArray(value) ? value : undefined}
				{other}
				onchange={(v) => onchange(v)}
				{onother}
			/>
		{:else if question.type === 'text'}
			<textarea
				class="f-textarea"
				rows="5"
				maxlength={question.maxLength}
				aria-label={question.label}
				bind:value={draft}
				oninput={() => onchange(draft.trim() ? draft : undefined)}></textarea>
			<p class="f-hint">{fm.field.textHint}</p>
		{:else if question.type === 'message' && question.link}
			<a class="btn message-link" href={question.link.href} target="_blank" rel="noopener external">
				{question.link.label}
				<Icon name="arrow" />
			</a>
		{/if}
	</fieldset>

	<div class="actions">
		<button type="button" class="back" disabled={!canBack} onclick={onback}>
			<Icon name="arrow" size={18} />
			{m.nav.back}
		</button>
		<button type="button" class="btn" disabled={!canNext} onclick={onnext}>
			{optional && !answered ? m.nav.skip : m.nav.next}
			<Icon name="arrow" />
		</button>
	</div>
</article>

<style>
	.q {
		display: grid;
		gap: 14px;
	}
	/* One question per screen: the question itself is the headline. */
	.q :global(.f-label) {
		margin-bottom: 14px;
		font: 600 clamp(24px, 4.6vw, 36px) / 1.2 var(--font-display);
		letter-spacing: -0.02em;
		text-wrap: balance;
		animation: label-in 420ms var(--ease-out) 60ms backwards;
	}
	.note {
		margin-top: -8px;
		margin-bottom: 6px;
	}
	.q :global(.f-option),
	.q :global(.f-textarea) {
		animation: option-in 360ms var(--ease-out) calc(90ms + min(var(--i, 0) * 20ms, 120ms)) backwards;
	}
	.message-link {
		justify-self: start;
		margin-top: 8px;
		text-decoration: none;
	}
	@keyframes label-in {
		from {
			clip-path: inset(0 0 100% 0);
			transform: translateY(10px);
		}
		to {
			clip-path: inset(-0.3em -0.2em -0.3em -0.2em);
			transform: none;
		}
	}
	@keyframes option-in {
		from {
			opacity: 0;
			transform: translateY(12px);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.q :global(.f-label),
		.q :global(.f-option),
		.q :global(.f-textarea) {
			animation: none;
		}
	}
	.actions {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		margin-top: 14px;
	}
	.back {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		min-height: 44px;
		padding: 0 12px 0 0;
		border: 0;
		background: none;
		font: 700 15px var(--font-body);
		color: var(--blue-dark);
		cursor: pointer;
	}
	.back :global(svg) {
		transform: scaleX(-1);
	}
	.back:disabled {
		visibility: hidden;
	}
	@media (max-width: 640px) {
		/* Always reachable under long lists and grids. */
		.actions {
			position: sticky;
			bottom: 0;
			margin-inline: calc(var(--gutter) * -1);
			padding: 12px var(--gutter) calc(12px + env(safe-area-inset-bottom));
			background: #fff;
			box-shadow: 0 -10px 16px -8px #fff;
		}
	}
</style>
