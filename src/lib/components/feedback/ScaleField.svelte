<script lang="ts">
	import type { Skip } from '$lib/feedback/types';

	let {
		name,
		label,
		min,
		max,
		minLabel,
		maxLabel,
		skip,
		compact = false,
		value,
		onchange
	}: {
		name: string;
		/** Accessible name of the group. */
		label: string;
		min: number;
		max: number;
		minLabel?: string;
		maxLabel?: string;
		skip?: Skip;
		/** Smaller, for the rows of a grid. */
		compact?: boolean;
		value: string | undefined;
		onchange: (value: string) => void;
	} = $props();

	const points = $derived(Array.from({ length: max - min + 1 }, (_, i) => String(min + i)));
</script>

<div class="scale" class:compact role="radiogroup" aria-label={label}>
	<div class="points" style="--n: {points.length}">
		{#each points as point, index (point)}
			<label class="point" class:is-selected={value === point} style="--i: {index}">
				<input
					type="radio"
					{name}
					value={point}
					checked={value === point}
					onchange={() => onchange(point)}
				/>
				<span>{point}</span>
			</label>
		{/each}
	</div>
	{#if minLabel || maxLabel}
		<div class="ends" aria-hidden="true">
			<span>{minLabel ?? ''}</span>
			<span>{maxLabel ?? ''}</span>
		</div>
	{/if}
	{#if skip}
		<label class="skip" class:is-selected={value === skip.value}>
			<input
				type="radio"
				{name}
				value={skip.value}
				checked={value === skip.value}
				onchange={() => onchange(skip.value)}
			/>
			<span>{skip.label}</span>
		</label>
	{/if}
</div>

<style>
	.scale {
		display: grid;
		gap: 10px;
	}
	.points {
		display: grid;
		grid-template-columns: repeat(var(--n), minmax(0, 1fr));
		gap: 8px;
	}
	/* 0-10 does not fit one row on a phone: two rows of six. */
	@media (max-width: 520px) {
		.points[style*='--n: 11'] {
			grid-template-columns: repeat(6, minmax(0, 1fr));
		}
	}
	.point,
	.skip {
		position: relative;
		display: grid;
		place-items: center;
		min-height: 52px;
		border: 1.5px solid var(--line);
		border-radius: var(--radius-field);
		background: #fff;
		font: 700 18px var(--font-display);
		color: var(--navy);
		cursor: pointer;
		transition:
			border-color 0.15s,
			background 0.15s,
			color 0.15s;
	}
	.point {
		animation: option-in 360ms var(--ease-out) calc(90ms + min(var(--i, 0) * 20ms, 120ms)) backwards;
	}
	.compact .point {
		min-height: 44px;
		font-size: 16px;
		animation: none;
	}
	.skip {
		justify-self: start;
		min-height: 44px;
		padding: 0 18px;
		font: 600 15px var(--font-body);
	}
	.point:hover,
	.skip:hover {
		border-color: #b9c6d8;
	}
	.point.is-selected,
	.skip.is-selected {
		border-color: var(--blue);
		background: var(--blue);
		color: #fff;
	}
	.point:has(input:focus-visible),
	.skip:has(input:focus-visible) {
		outline: 2px solid var(--blue);
		outline-offset: 3px;
	}
	input {
		position: absolute;
		inset: 0;
		margin: 0;
		opacity: 0;
		cursor: pointer;
	}
	.ends {
		display: flex;
		justify-content: space-between;
		gap: 16px;
		font-size: 14px;
		color: var(--muted);
	}
	@keyframes option-in {
		from {
			opacity: 0;
			transform: translateY(12px);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.point {
			animation: none;
		}
	}
</style>
