<script lang="ts">
	import Icon from '../Icon.svelte';
	import Spinner from '../Spinner.svelte';
	import { feedbackMessages as fm } from '$lib/content/feedback.it';

	let {
		onSubmit
	}: {
		/** Sends the answers; resolves to an error message, or null when stored. */
		onSubmit: () => Promise<string | null>;
	} = $props();

	let submitting = $state(false);
	let problem = $state<string | null>(null);

	async function submit() {
		if (submitting) return;
		submitting = true;
		problem = null;
		problem = await onSubmit();
		submitting = false;
	}
</script>

<span class="mark" aria-hidden="true"><Icon name="check" size={26} /></span>
<h2 class="title" tabindex="-1" data-focus>{fm.end.title}</h2>
<p class="body">{fm.end.body}</p>
<button type="button" class="btn submit" disabled={submitting} onclick={submit}>
	{submitting ? fm.end.submitting : fm.end.submit}
	{#if submitting}<Spinner />{:else}<Icon name="arrow" />{/if}
</button>
<p class="problem" role="status" aria-live="polite">{problem ?? ''}</p>

<style>
	.mark {
		display: grid;
		place-items: center;
		width: 56px;
		height: 56px;
		margin-bottom: 20px;
		border-radius: 50%;
		background: var(--ice);
		color: var(--blue);
	}
	.title {
		font: 600 clamp(26px, 5vw, 36px) / 1.15 var(--font-display);
	}
	.title:focus {
		outline: none;
	}
	.body {
		max-width: 46ch;
		margin-top: 14px;
		font-size: clamp(17px, 2.2vw, 19px);
		color: #33475f;
	}
	.submit {
		margin-top: 28px;
	}
	.problem {
		margin-top: 14px;
		font-size: 15px;
		font-weight: 700;
		color: var(--error);
	}
</style>
