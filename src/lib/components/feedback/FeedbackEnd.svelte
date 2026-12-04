<script lang="ts">
	import Heading from '../Heading.svelte';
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

<Heading id="end-title" before={fm.end.title.replace(fm.end.accent, '')} accent={fm.end.accent} />
<p class="body">{fm.end.body}</p>
<button type="button" class="btn submit" disabled={submitting} onclick={submit}>
	{submitting ? fm.end.submitting : fm.end.submit}
	{#if submitting}<Spinner />{:else}<Icon name="arrow" />{/if}
</button>
<p class="body note" role="status" aria-live="polite">{problem ?? ''}</p>

<style>
	.body {
		max-width: 52ch;
		margin-top: 24px;
		font-size: clamp(17px, 2.4vw, 20px);
		color: var(--text-on-dark);
	}
	.note {
		font-size: 16px;
		color: var(--error-on-dark);
	}
	.submit {
		margin-top: 36px;
	}
</style>
