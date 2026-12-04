<script lang="ts">
	import { resolve } from '$app/paths';
	import Heading from '$lib/components/Heading.svelte';
	import Icon from '$lib/components/Icon.svelte';
	import { messages as m } from '$lib/content/messages.it';
	import { feedbackMessages as fm } from '$lib/content/feedback.it';
	import type { Count } from '$lib/server/feedback';

	let { data } = $props();

	const a = fm.admin;
	const max = (counts: Count[]) => Math.max(1, ...counts.map((c) => c.count));
	const pct = (count: number, total: number) =>
		total === 0 ? '0%' : `${Math.round((count / total) * 100)}%`;
</script>

<svelte:head>
	<title>{a.pageTitle}</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<main>
	<nav class="exits" aria-label={m.admin.navigation}>
		<a href={resolve('/admin')} class="exit">
			<span class="exit__back"><Icon name="arrow" size={16} /></span>
			{a.back}
		</a>
	</nav>

	<Heading id="feedback-title" before={a.title} accent={a.accent} />
	<p class="intro">{a.intro}</p>
	<p class="intro">{a.staffNote}</p>

	{#if data.summary === null}
		<p class="alert" role="alert"><Icon name="alert" size={14} />{a.failed}</p>
	{:else}
		<div class="head">
			<p class="total">{a.total(data.total)}</p>
			{#if data.total > 0}
				<a href={resolve('/admin/feedback/risposte.csv')} class="link">{a.csv}</a>
			{/if}
		</div>

		{#if data.total === 0}
			<p class="intro">{a.none}</p>
		{:else}
			{#each data.summary as q (q.id)}
				<section aria-labelledby="q-{q.id}">
					<h2 id="q-{q.id}"><span class="code">{q.code}</span> {q.label}</h2>
					<p class="meta">
						{a.answered(q.answered)}
						{#if q.kind === 'scale' && q.average !== null}· {a.average}
							<strong>{q.average}</strong>{/if}
						{#if q.kind === 'scale' && q.nps !== null}
							· {a.nps} <strong>{q.nps}</strong> <span class="hint">({a.npsDetail})</span>
						{/if}
					</p>

					{#if q.kind === 'choices' || q.kind === 'scale'}
						{@const top = max(q.counts)}
						<ul class="bars">
							{#each q.counts as c (c.value)}
								<li>
									<span class="bar-label">{c.label}</span>
									<span class="bar"><span style="width: {(c.count / top) * 100}%"></span></span>
									<span class="bar-n">{c.count} <small>{pct(c.count, q.answered)}</small></span>
								</li>
							{/each}
						</ul>
						{#if q.kind === 'choices' && q.others.length}
							<details>
								<summary>{a.others} ({q.others.length})</summary>
								<ul class="texts">
									{#each q.others as text, i (i)}<li>{text}</li>{/each}
								</ul>
							</details>
						{/if}
					{:else if q.kind === 'grid'}
						<table>
							<thead>
								<tr>
									<th scope="col"></th>
									{#each q.rows[0].counts as c (c.value)}<th scope="col">{c.label}</th>{/each}
									<th scope="col">{a.average}</th>
								</tr>
							</thead>
							<tbody>
								{#each q.rows as row (row.id)}
									<tr>
										<th scope="row">{row.label}</th>
										{#each row.counts as c (c.value)}<td>{c.count}</td>{/each}
										<td><strong>{row.average ?? '–'}</strong></td>
									</tr>
								{/each}
							</tbody>
						</table>
					{:else if q.kind === 'texts'}
						{#if q.texts.length}
							<details open={q.texts.length <= 5}>
								<summary>{a.texts} ({q.texts.length})</summary>
								<ul class="texts">
									{#each q.texts as text, i (i)}<li>{text}</li>{/each}
								</ul>
							</details>
						{/if}
					{/if}
				</section>
			{/each}
		{/if}
	{/if}
</main>

<style>
	main {
		--rule: rgba(220, 230, 245, 0.14);
		max-width: 1000px;
		min-height: 100dvh;
		margin: 0 auto;
		padding: 32px var(--gutter) 96px;
		color: var(--text-on-dark);
	}
	.intro {
		margin-top: 16px;
		max-width: 60ch;
		color: var(--muted-on-dark);
	}
	.exits {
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
	.exit__back {
		display: inline-flex;
		transform: scaleX(-1);
	}
	.alert {
		display: flex;
		align-items: center;
		gap: 8px;
		margin-top: 32px;
		color: var(--error-on-dark);
		font-weight: 700;
	}
	.head {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 12px 24px;
		margin-top: 40px;
		padding-bottom: 16px;
		border-bottom: 1px solid var(--rule);
	}
	.total {
		font: 600 24px var(--font-display);
		color: #fff;
	}
	.link {
		color: var(--accent-on-dark);
		font-weight: 700;
		text-underline-offset: 3px;
	}
	section {
		padding: 28px 0;
		border-bottom: 1px solid var(--rule);
	}
	h2 {
		font: 600 19px/1.35 var(--font-display);
		color: #fff;
	}
	.code {
		margin-right: 6px;
		color: var(--accent-on-dark);
	}
	.meta {
		margin-top: 6px;
		font-size: 14px;
		color: var(--muted-on-dark);
	}
	.meta strong {
		color: #fff;
	}
	.hint {
		font-size: 13px;
	}
	.bars {
		display: grid;
		gap: 8px;
		margin: 16px 0 0;
		padding: 0;
		list-style: none;
	}
	.bars li {
		display: grid;
		grid-template-columns: minmax(0, 2fr) minmax(0, 3fr) 72px;
		align-items: center;
		gap: 12px;
		font-size: 14px;
	}
	.bar {
		height: 10px;
		border-radius: 999px;
		background: var(--rule);
		overflow: hidden;
	}
	.bar span {
		display: block;
		height: 100%;
		border-radius: inherit;
		background: var(--accent-on-dark);
	}
	.bar-n {
		text-align: right;
		font-variant-numeric: tabular-nums;
		color: #fff;
	}
	.bar-n small {
		color: var(--muted-on-dark);
	}
	@media (max-width: 640px) {
		.bars li {
			grid-template-columns: minmax(0, 1fr) 72px;
		}
		.bar {
			grid-column: 1 / -1;
			grid-row: 2;
		}
	}
	table {
		display: block;
		overflow-x: auto;
		margin-top: 16px;
		border-collapse: collapse;
		font-size: 14px;
		font-variant-numeric: tabular-nums;
	}
	th,
	td {
		padding: 8px 10px;
		border-bottom: 1px solid var(--rule);
		text-align: center;
	}
	th[scope='row'] {
		min-width: 220px;
		text-align: left;
		font-weight: 400;
	}
	thead th {
		color: var(--muted-on-dark);
		font-weight: 700;
	}
	details {
		margin-top: 16px;
	}
	summary {
		color: var(--accent-on-dark);
		font-weight: 700;
		cursor: pointer;
	}
	.texts {
		display: grid;
		gap: 10px;
		margin: 12px 0 0;
		padding: 0;
		list-style: none;
	}
	.texts li {
		padding: 12px 14px;
		border-left: 2px solid var(--accent-on-dark);
		background: rgba(255, 255, 255, 0.04);
		white-space: pre-wrap;
	}
</style>
