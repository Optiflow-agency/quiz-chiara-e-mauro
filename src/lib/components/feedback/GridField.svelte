<script lang="ts">
	import { tick, untrack } from 'svelte';
	import Icon from '../Icon.svelte';
	import ScaleField from './ScaleField.svelte';
	import { feedbackMessages as fm } from '$lib/content/feedback.it';
	import type { QuestionOf } from '$lib/feedback/types';

	let {
		question,
		value,
		onchange
	}: {
		question: QuestionOf<'grid'>;
		value: Record<string, string> | undefined;
		onchange: (value: Record<string, string> | undefined) => void;
	} = $props();

	/** How long the chosen vote stays visible before the next row opens. */
	const NEXT_ROW_MS = 320;

	const total = $derived(question.rows.length);
	const done = $derived(question.rows.filter((r) => value?.[r.id] !== undefined).length);
	const firstOpen = () => question.rows.find((r) => value?.[r.id] === undefined)?.id ?? null;

	/** The one row shown in full; the others are one line each. Null once all are answered. */
	let open = $state<string | null>(untrack(firstOpen));
	let host: HTMLElement;
	let timer: ReturnType<typeof setTimeout> | undefined;
	$effect(() => () => clearTimeout(timer));

	const labelOf = (point: string) => (point === question.skip?.value ? question.skip.label : point);

	async function reveal(id: string | null) {
		open = id;
		if (!id) return;
		await tick();
		host
			.querySelector<HTMLElement>(`[data-row="${id}"]`)
			?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
	}

	function set(row: string, point: string) {
		const next = { ...(value ?? {}), [row]: point };
		onchange(next);
		clearTimeout(timer);
		// The next unanswered row after this one, else any unanswered one, else none.
		const at = question.rows.findIndex((r) => r.id === row);
		const after = [...question.rows.slice(at + 1), ...question.rows.slice(0, at)].find(
			(r) => next[r.id] === undefined
		);
		timer = setTimeout(() => reveal(after?.id ?? null), NEXT_ROW_MS);
	}
</script>

<div class="grid" bind:this={host}>
	{#each question.rows as row, index (row.id)}
		{@const answer = value?.[row.id]}
		{#if open === row.id}
			<div class="row row--open" data-row={row.id}>
				<p class="step">{fm.field.gridStep(index + 1, total)}</p>
				<p class="label" id="{question.id}-{row.id}">{row.label}</p>
				<ScaleField
					name="{question.id}-{row.id}"
					label={row.label}
					min={question.min}
					max={question.max}
					minLabel={question.minLabel}
					maxLabel={question.maxLabel}
					compact
					value={answer === question.skip?.value ? undefined : answer}
					onchange={(point) => set(row.id, point)}
				/>
				{#if question.skip}
					<button
						type="button"
						class="skip"
						class:is-selected={answer === question.skip.value}
						aria-pressed={answer === question.skip.value}
						onclick={() => set(row.id, question.skip!.value)}>{question.skip.label}</button
					>
				{/if}
			</div>
		{:else}
			<button
				type="button"
				class="row row--closed"
				class:is-done={answer !== undefined}
				data-row={row.id}
				onclick={() => reveal(row.id)}
			>
				<span class="tick" aria-hidden="true">
					{#if answer !== undefined}<Icon name="check" size={14} />{:else}{index + 1}{/if}
				</span>
				<span class="closed-label">{row.label}</span>
				{#if answer !== undefined}
					<span class="vote">{labelOf(answer)}</span>
					<span class="sr-only">{fm.field.gridChange}</span>
				{/if}
			</button>
		{/if}
	{/each}
	<p class="progress" class:is-complete={done === total} aria-live="polite">
		{fm.field.gridDone(done, total)}
	</p>
</div>

<style>
	.grid {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 8px;
	}
	.row {
		border-radius: 16px;
	}
	/* The row being answered: framed, with room to breathe. */
	.row--open {
		display: grid;
		gap: 12px;
		padding: 18px 16px 16px;
		border: 1.5px solid var(--blue);
		background: #f6f9ff;
		box-shadow: 0 8px 24px -16px rgba(30, 111, 232, 0.45);
		animation: open-in 260ms var(--ease-out);
	}
	.step {
		font-size: 12px;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--blue);
	}
	.label {
		margin-top: -6px;
		font: 600 18px/1.35 var(--font-display);
		color: var(--navy);
	}
	.skip {
		justify-self: center;
		min-height: 40px;
		padding: 0 16px;
		border: 0;
		border-radius: 999px;
		background: none;
		font: 600 15px var(--font-body);
		color: var(--muted);
		text-decoration: underline;
		text-underline-offset: 3px;
		cursor: pointer;
	}
	.skip.is-selected {
		background: var(--navy);
		color: #fff;
		text-decoration: none;
	}
	/* Answered and upcoming rows: one tappable line each. */
	.row--closed {
		display: flex;
		min-width: 0;
		align-items: center;
		gap: 12px;
		width: 100%;
		min-height: 52px;
		padding: 10px 14px;
		border: 1px solid var(--line);
		background: #fff;
		font: inherit;
		text-align: left;
		color: var(--muted);
		cursor: pointer;
		transition: border-color 0.15s;
	}
	.row--closed:hover {
		border-color: #b9c6d8;
	}
	.row--closed.is-done {
		color: var(--navy);
	}
	.tick {
		display: grid;
		place-items: center;
		flex: none;
		width: 24px;
		height: 24px;
		border-radius: 50%;
		background: var(--line);
		font-size: 12px;
		font-weight: 700;
		color: var(--muted);
	}
	.is-done .tick {
		background: var(--blue);
		color: #fff;
	}
	.closed-label {
		flex: 1;
		min-width: 0;
		overflow: hidden;
		font-size: 15px;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.vote {
		flex: none;
		padding: 2px 10px;
		border-radius: 999px;
		background: var(--ice);
		font: 700 14px var(--font-display);
		color: var(--blue-dark);
	}
	.progress {
		margin-top: 4px;
		font-size: 14px;
		color: var(--muted);
	}
	.progress.is-complete {
		font-weight: 700;
		color: var(--blue-dark);
	}
	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	@keyframes open-in {
		from {
			opacity: 0;
			transform: translateY(6px);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.row--open {
			animation: none;
		}
	}
</style>
