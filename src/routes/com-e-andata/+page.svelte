<script lang="ts">
	import { onMount } from 'svelte';
	import { browser } from '$app/environment';
	import Heading from '$lib/components/Heading.svelte';
	import FeedbackSurvey from '$lib/components/feedback/FeedbackSurvey.svelte';
	import { feedback, feedbackMessages as fm } from '$lib/content/feedback.it';
	import { FeedbackSession, SENT_KEY } from '$lib/feedback/session.svelte';

	// The draft lives only in this tab (sessionStorage): nothing stays on the device once it is closed.
	const session = new FeedbackSession(feedback, browser ? sessionStorage : null);

	/** 'fresh': this device sent the answers just now; 'before': on an earlier visit. */
	let sent = $state<'fresh' | 'before' | null>(null);

	onMount(() => {
		try {
			if (localStorage.getItem(SENT_KEY) === feedback.version) sent = 'before';
		} catch {
			// Storage blocked: the survey is simply shown.
		}
	});

	async function submit(captcha: string): Promise<string | null> {
		try {
			const response = await fetch('/api/feedback', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ answers: session.submission(), captcha })
			});
			if (response.status === 403) return fm.end.captchaMissing;
			if (!response.ok) return fm.end.failed;
		} catch {
			return fm.end.failed;
		}
		session.clear();
		try {
			localStorage.setItem(SENT_KEY, feedback.version);
		} catch {
			// Not remembered: the thanks still shows now.
		}
		sent = 'fresh';
		window.scrollTo(0, 0);
		return null;
	}

	const titleBefore = fm.thanks.title.replace(fm.thanks.accent, '');
</script>

<svelte:head>
	<title>{fm.pageTitle}</title>
	<meta name="description" content={fm.description} />
	<meta name="robots" content="noindex" />
</svelte:head>

{#if sent}
	<main class="thanks">
		<Heading id="thanks-title" before={titleBefore} accent={fm.thanks.accent} />
		<p>{fm.thanks.body}</p>
		{#if sent === 'before'}<p class="note">{fm.thanks.again}</p>{/if}
	</main>
{:else}
	<FeedbackSurvey {session} onSubmit={submit} />
{/if}

<style>
	.thanks {
		display: grid;
		align-content: center;
		gap: 24px;
		max-width: 640px;
		min-height: 100svh;
		margin: 0 auto;
		padding: 64px var(--gutter);
		color: var(--text-on-dark);
		font-size: clamp(17px, 2.4vw, 20px);
		background: var(--navy-deep);
		box-shadow: 0 0 0 100vmax var(--navy-deep);
		clip-path: inset(0 -100vmax);
	}
	.note {
		font-size: 16px;
		color: var(--muted-on-dark);
	}
</style>
