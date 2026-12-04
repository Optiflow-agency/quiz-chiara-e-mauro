<script lang="ts">
	import { onMount } from 'svelte';
	import { browser } from '$app/environment';
	import Icon from '$lib/components/Icon.svelte';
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

	async function submit(): Promise<string | null> {
		try {
			const response = await fetch('/api/feedback', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ answers: session.submission() })
			});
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
</script>

<svelte:head>
	<title>{fm.pageTitle}</title>
	<meta name="description" content={fm.description} />
	<meta name="robots" content="noindex" />
</svelte:head>

{#if sent}
	<main class="thanks">
		<section class="card">
			<span class="mark" aria-hidden="true"><Icon name="check" size={26} /></span>
			<h1>{fm.thanks.title}</h1>
			<p>{fm.thanks.body}</p>
			{#if sent === 'before'}<p class="note">{fm.thanks.again}</p>{/if}
			<p class="sign">{fm.thanks.sign}</p>
		</section>
	</main>
{:else}
	<FeedbackSurvey {session} onSubmit={submit} />
{/if}

<style>
	:global(html:has(.thanks)),
	:global(body:has(.thanks)) {
		background: #f4f7fb;
	}
	.thanks {
		display: grid;
		align-content: center;
		min-height: 100svh;
		padding: 48px 12px;
		background: radial-gradient(90% 60% at 100% 0%, #e3edfb 0%, transparent 60%), #f4f7fb;
	}
	.card {
		width: min(640px, 100%);
		margin: 0 auto;
		padding: clamp(28px, 6vw, 52px);
		border: 1px solid #e4eaf2;
		border-radius: 24px;
		background: #fff;
		box-shadow: 0 18px 48px -24px rgba(11, 37, 69, 0.18);
		font-size: clamp(17px, 2.2vw, 19px);
		color: #33475f;
	}
	.mark {
		display: grid;
		place-items: center;
		width: 56px;
		height: 56px;
		margin-bottom: 20px;
		border-radius: 50%;
		background: var(--blue);
		color: #fff;
	}
	h1 {
		margin-bottom: 14px;
		font: 600 clamp(30px, 6vw, 44px) / 1.1 var(--font-display);
		color: var(--navy);
	}
	.note {
		margin-top: 16px;
		font-size: 15px;
		color: var(--muted);
	}
	.sign {
		margin-top: 28px;
		font: italic 400 20px var(--font-display);
		color: var(--blue);
	}
</style>
