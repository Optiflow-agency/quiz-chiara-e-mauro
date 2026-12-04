<script lang="ts">
	import { env } from '$env/dynamic/public';
	import Heading from '../Heading.svelte';
	import Icon from '../Icon.svelte';
	import Spinner from '../Spinner.svelte';
	import Turnstile from '../Turnstile.svelte';
	import { feedbackMessages as fm } from '$lib/content/feedback.it';

	let {
		onSubmit
	}: {
		/** Sends the answers with the security token; resolves to an error message, or null when stored. */
		onSubmit: (captcha: string) => Promise<string | null>;
	} = $props();

	let captcha = $state('');
	let submitting = $state(false);
	let problem = $state<string | null>(null);
	/** Tokens are single-use: a failed send gets a fresh widget. */
	let attempt = $state(0);

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		if (submitting) return;
		if (!captcha) {
			problem = fm.end.captchaMissing;
			return;
		}
		submitting = true;
		problem = null;
		const error = await onSubmit(captcha);
		submitting = false;
		if (error) {
			problem = error;
			captcha = '';
			attempt += 1;
		}
	}
</script>

<Heading id="end-title" before={fm.end.title.replace(fm.end.accent, '')} accent={fm.end.accent} />
<p class="body">{fm.end.body}</p>
<form onsubmit={submit}>
	{#key attempt}
		<Turnstile
			siteKey={env.PUBLIC_TURNSTILE_SITE_KEY}
			bind:token={captcha}
			unavailable={fm.end.unavailable}
		/>
	{/key}
	<button type="submit" class="btn submit" disabled={submitting}>
		{submitting ? fm.end.submitting : fm.end.submit}
		{#if submitting}<Spinner />{:else}<Icon name="arrow" />{/if}
	</button>
</form>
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
