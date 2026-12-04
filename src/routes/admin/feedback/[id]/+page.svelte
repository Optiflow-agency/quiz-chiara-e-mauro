<script lang="ts">
	import { resolve } from '$app/paths';
	import Heading from '$lib/components/Heading.svelte';
	import Icon from '$lib/components/Icon.svelte';
	import { messages as m } from '$lib/content/messages.it';
	import { feedbackMessages as fm } from '$lib/content/feedback.it';

	let { data } = $props();

	const d = fm.admin.detail;
	const day = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
</script>

<svelte:head>
	<title>{d.pageTitle(data.ref)}</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<main>
	<nav class="exits" aria-label={m.admin.navigation}>
		<a href={resolve('/admin/feedback')} class="exit">
			<span class="exit__back"><Icon name="arrow" size={16} /></span>
			{d.back}
		</a>
		<span class="position">{data.position} / {data.total}</span>
	</nav>

	<Heading id="response-title" before={fm.admin.ref(data.ref)} size="sheet" />
	<p class="intro">{d.received(day.format(new Date(`${data.submitted_on}T12:00:00`)))}</p>

	<ol class="answers">
		{#each data.lines as line (line.code)}
			<li>
				<p class="q"><span class="code">{line.code}</span>{line.label}</p>
				{#if line.text}
					<blockquote>{line.answer[0]}</blockquote>
				{:else if line.answer.length === 1}
					<p class="a">{line.answer[0]}</p>
				{:else}
					<ul class="a">
						{#each line.answer as item (item)}<li>{item}</li>{/each}
					</ul>
				{/if}
				{#if line.other}<p class="other"><strong>{d.other}</strong> {line.other}</p>{/if}
			</li>
		{/each}
	</ol>

	<nav class="steps" aria-label={d.back}>
		{#if data.newer}
			<a href={resolve('/admin/feedback/[id]', { id: data.newer })} class="btn btn--ghost">
				<span class="flip"><Icon name="arrow" size={16} /></span>{d.newer}
			</a>
		{:else}<span></span>{/if}
		{#if data.older}
			<a href={resolve('/admin/feedback/[id]', { id: data.older })} class="btn btn--ghost">
				{d.older}<Icon name="arrow" size={16} />
			</a>
		{/if}
	</nav>
</main>

<style>
	main {
		--rule: rgba(220, 230, 245, 0.14);
		max-width: 800px;
		min-height: 100dvh;
		margin: 0 auto;
		padding: 32px var(--gutter) 96px;
		color: var(--text-on-dark);
	}
	.exits {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-bottom: 40px;
	}
	.exit {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		padding: 10px 0;
		color: var(--muted-on-dark);
		font-size: 15px;
		font-weight: 700;
		text-decoration: none;
	}
	.exit:hover {
		color: #fff;
	}
	.exit__back,
	.flip {
		display: inline-flex;
		transform: scaleX(-1);
	}
	.position {
		font-size: 14px;
		color: var(--muted-on-dark);
		font-variant-numeric: tabular-nums;
	}
	.intro {
		margin-top: 12px;
		color: var(--muted-on-dark);
	}
	.answers {
		margin: 32px 0 0;
		padding: 0;
		list-style: none;
	}
	.answers > li {
		padding: 22px 0;
		border-top: 1px solid var(--rule);
	}
	.q {
		font-size: 15px;
		color: var(--muted-on-dark);
	}
	.code {
		margin-right: 8px;
		font-weight: 700;
		color: var(--accent-on-dark);
	}
	.a {
		margin: 8px 0 0;
		font: 600 19px/1.4 var(--font-display);
		color: #fff;
	}
	ul.a {
		display: grid;
		gap: 4px;
		padding-left: 20px;
		font-size: 17px;
	}
	blockquote {
		margin: 10px 0 0;
		padding: 14px 16px;
		border-left: 3px solid var(--accent-on-dark);
		background: rgba(255, 255, 255, 0.05);
		font-size: 17px;
		color: #fff;
		white-space: pre-wrap;
	}
	.other {
		margin-top: 8px;
		font-size: 15px;
	}
	.steps {
		display: flex;
		justify-content: space-between;
		gap: 12px;
		margin-top: 32px;
	}
	.btn--ghost {
		gap: 8px;
		padding: 12px 20px;
		border-color: rgba(167, 187, 214, 0.45);
		background: transparent;
		color: var(--text-on-dark);
		font-size: 15px;
		text-decoration: none;
	}
	.btn--ghost:hover {
		border-color: var(--accent-on-dark);
		background: rgba(111, 163, 255, 0.1);
	}
</style>
