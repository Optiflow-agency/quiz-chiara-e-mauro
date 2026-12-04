<script lang="ts">
	import { untrack } from 'svelte';
	import '../fields/fields.css';
	import Icon from '../Icon.svelte';
	import GridField from './GridField.svelte';
	import OptionsField from './OptionsField.svelte';
	import ScaleField from './ScaleField.svelte';
	import { feedbackMessages as fm } from '$lib/content/feedback.it';
	import type { FeedbackValue, Question } from '$lib/feedback/types';

	let {
		question,
		value,
		other,
		onchange,
		onother
	}: {
		question: Question;
		value: FeedbackValue | undefined;
		other: string | undefined;
		onchange: (value: FeedbackValue | undefined) => void;
		onother: (text: string) => void;
	} = $props();

	let draft = $state(untrack(() => (typeof value === 'string' ? value : '')));
</script>

<fieldset class="f-field q" data-focus tabindex="-1">
	<legend class="f-label">{question.label}</legend>
	{#if question.note}<p class="f-hint note">{question.note}</p>{/if}

	<div class="answer">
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
			<div class="options">
				<OptionsField
					{question}
					value={typeof value === 'string' || Array.isArray(value) ? value : undefined}
					{other}
					onchange={(v) => onchange(v)}
					{onother}
				/>
			</div>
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
	</div>
</fieldset>

<style>
	.q:focus {
		outline: none;
	}
	.q :global(.f-label) {
		font: 600 clamp(22px, 4vw, 30px) / 1.25 var(--font-display);
		letter-spacing: -0.02em;
		text-wrap: balance;
	}
	.note {
		margin-top: 2px;
	}
	.answer {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 10px;
		margin-top: 18px;
	}
	.options {
		display: grid;
		gap: 10px;
	}
	.message-link {
		justify-self: start;
		text-decoration: none;
	}
</style>
