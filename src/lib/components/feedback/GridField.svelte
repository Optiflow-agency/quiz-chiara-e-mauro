<script lang="ts">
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

	const done = $derived(question.rows.filter((r) => value?.[r.id] !== undefined).length);

	function set(row: string, point: string) {
		onchange({ ...(value ?? {}), [row]: point });
	}
</script>

<div class="grid">
	{#each question.rows as row, index (row.id)}
		<div class="row" class:is-done={value?.[row.id] !== undefined} style="--i: {index}">
			<p class="label" id="{question.id}-{row.id}">{row.label}</p>
			<ScaleField
				name="{question.id}-{row.id}"
				label={row.label}
				min={question.min}
				max={question.max}
				skip={question.skip}
				compact
				value={value?.[row.id]}
				onchange={(point) => set(row.id, point)}
			/>
		</div>
	{/each}
	<p class="f-hint" aria-live="polite">{fm.field.gridRowHint(done, question.rows.length)}</p>
</div>

<style>
	.grid {
		display: grid;
		gap: 14px;
	}
	.row {
		display: grid;
		gap: 10px;
		padding: 16px;
		border: 1.5px solid var(--line);
		border-radius: var(--radius-card);
		background: #fff;
		transition: border-color 0.2s;
		animation: option-in 360ms var(--ease-out) calc(90ms + min(var(--i, 0) * 30ms, 180ms)) backwards;
	}
	.row.is-done {
		border-color: #b9cdef;
	}
	.label {
		font-weight: 700;
	}
	@keyframes option-in {
		from {
			opacity: 0;
			transform: translateY(12px);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.row {
			animation: none;
		}
	}
</style>
