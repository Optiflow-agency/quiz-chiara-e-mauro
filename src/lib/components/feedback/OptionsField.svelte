<script lang="ts">
	import { untrack } from 'svelte';
	import Icon from '../Icon.svelte';
	import { feedbackMessages as fm } from '$lib/content/feedback.it';
	import { OTHER_MAX_LENGTH, type QuestionOf } from '$lib/feedback/types';

	let {
		question,
		value,
		other,
		onchange,
		onother
	}: {
		question: QuestionOf<'single'> | QuestionOf<'multi'>;
		value: string | string[] | undefined;
		other: string | undefined;
		onchange: (value: string | string[] | undefined) => void;
		onother: (text: string) => void;
	} = $props();

	const multiple = $derived(question.type === 'multi');
	const maxChoices = $derived(question.type === 'multi' ? question.maxChoices : undefined);
	const selected = $derived(Array.isArray(value) ? value : value ? [value] : []);
	const full = $derived(maxChoices !== undefined && selected.length >= maxChoices);
	const otherValue = $derived(question.options.find((o) => o.other)?.value);
	const otherOpen = $derived(otherValue !== undefined && selected.includes(otherValue));

	let draft = $state(untrack(() => other ?? ''));

	function choose(option: string) {
		if (!multiple) return onchange(option);
		const next = selected.includes(option)
			? selected.filter((v) => v !== option)
			: [...selected, option];
		onchange(next.length ? next : undefined);
	}
</script>

{#each question.options as option, index (option.value)}
	{@const isSelected = selected.includes(option.value)}
	<label class="f-option" class:is-selected={isSelected} style="--i: {index}">
		<input
			type={multiple ? 'checkbox' : 'radio'}
			name={question.id}
			checked={isSelected}
			disabled={multiple && full && !isSelected}
			onchange={() => choose(option.value)}
		/>
		<span class="f-mark" class:is-round={!multiple} aria-hidden="true">
			{#if isSelected}<Icon name="check" size={14} />{/if}
		</span>
		<span>{option.label}</span>
	</label>
	{#if option.other && otherOpen}
		<input
			class="f-textarea other"
			type="text"
			maxlength={OTHER_MAX_LENGTH}
			aria-label={fm.field.otherLabel}
			placeholder={fm.field.otherPlaceholder}
			bind:value={draft}
			oninput={() => onother(draft)}
		/>
	{/if}
{/each}
{#if maxChoices}<p class="f-hint">{fm.field.maxChoices(maxChoices)}</p>{/if}

<style>
	.other {
		margin-top: -2px;
	}
</style>
