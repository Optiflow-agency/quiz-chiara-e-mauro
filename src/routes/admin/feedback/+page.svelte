<script lang="ts">
	import { resolve } from '$app/paths';
	import Heading from '$lib/components/Heading.svelte';
	import Icon from '$lib/components/Icon.svelte';
	import { messages as m } from '$lib/content/messages.it';
	import { feedbackMessages as fm } from '$lib/content/feedback.it';
	import type { Count } from '$lib/server/feedback';

	let { data } = $props();

	const a = fm.admin;
	const day = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short' });
	const dayOf = (iso: string) => day.format(new Date(`${iso}T12:00:00`));
	const max = (counts: Count[]) => Math.max(1, ...counts.map((c) => c.count));
	const pct = (count: number, total: number) =>
		total === 0 ? '0%' : `${Math.round((count / total) * 100)}%`;
	const signed = (n: number) => (n > 0 ? `+${n}` : String(n));

	/** The query of the list at a given page, keeping the search. */
	const pageQuery = (page: number) =>
		`?pagina=${page}${data.search ? `&q=${encodeURIComponent(data.search)}` : ''}`;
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

	{#if data.failed}
		<p class="alert" role="alert"><Icon name="alert" size={14} />{a.failed}</p>
	{:else}
		<dl class="kpis">
			<div class="kpi">
				<dt>{a.kpi.total}</dt>
				<dd>{data.kpis.total}</dd>
			</div>
			<div class="kpi">
				<dt>{a.kpi.liked}</dt>
				<dd>{data.kpis.liked ?? '–'}<small>{a.kpi.likedOf}</small></dd>
			</div>
			<div class="kpi">
				<dt>{a.kpi.nps}</dt>
				<dd>
					{data.kpis.nps === null ? '–' : signed(data.kpis.nps)}<small>{a.kpi.npsHint}</small>
				</dd>
			</div>
			<div class="kpi">
				<dt>{a.kpi.wouldReturn}</dt>
				<dd>{data.kpis.wouldReturn === null ? '–' : `${data.kpis.wouldReturn}%`}</dd>
			</div>
			<div class="kpi">
				<dt>{a.kpi.requestedCall}</dt>
				<dd>{data.kpis.requestedCall === null ? '–' : `${data.kpis.requestedCall}%`}</dd>
			</div>
		</dl>

		<div class="tabs">
			<nav aria-label={a.tabs.list}>
				<a
					href={resolve('/admin/feedback')}
					class="tab"
					aria-current={data.view === 'list' ? 'page' : undefined}>{a.tabs.list}</a
				>
				<a
					href="{resolve('/admin/feedback')}?vista=riepilogo"
					class="tab"
					aria-current={data.view === 'summary' ? 'page' : undefined}>{a.tabs.summary}</a
				>
			</nav>
			{#if data.kpis.total > 0}
				<a href={resolve('/admin/feedback/risposte.csv')} class="link">
					<Icon name="download" size={16} />{a.csv}
				</a>
			{/if}
		</div>

		{#if data.kpis.total === 0}
			<p class="intro">{a.none}</p>
			<p class="intro">{a.staffNote}</p>
		{:else if data.view === 'list'}
			<form method="GET" class="search" role="search">
				<label for="feedback-search">{a.searchLabel}</label>
				<div class="search__row">
					<input id="feedback-search" type="search" name="q" value={data.search} maxlength="100" />
					<button type="submit" class="btn btn--ghost">{a.search}</button>
					{#if data.search}<a href={resolve('/admin/feedback')} class="link">{a.clear}</a>{/if}
				</div>
			</form>
			<p class="status" role="status">{a.found(data.found, data.kpis.total)}</p>

			<ul class="list">
				{#each data.cards as c (c.id)}
					<li>
						<a href={resolve('/admin/feedback/[id]', { id: c.id })} class="row">
							<div class="row__text">
								<p class="row__title">
									{a.ref(c.ref)} <span class="date">· {dayOf(c.submitted_on)}</span>
								</p>
								<p class="chips">
									{#if c.liked}<span class="chip">{a.likedChip(c.liked)}</span>{/if}
									{#if c.nps}<span class="chip">{a.npsChip(c.nps)}</span>{/if}
									{#if c.call}<span class="chip chip--soft">{c.call}</span>{/if}
								</p>
								{#if c.quote}<p class="quote">«{c.quote}»</p>{/if}
							</div>
							<span class="open">{a.open}<Icon name="arrow" size={16} /></span>
						</a>
					</li>
				{/each}
			</ul>

			{#if data.pages > 1}
				<nav class="pager" aria-label={a.pageOf(data.page, data.pages)}>
					{#if data.page > 1}
						<a href="{resolve('/admin/feedback')}{pageQuery(data.page - 1)}" class="link"
							>{a.previous}</a
						>
					{:else}<span></span>{/if}
					<span aria-current="page">{a.pageOf(data.page, data.pages)}</span>
					{#if data.page < data.pages}
						<a href="{resolve('/admin/feedback')}{pageQuery(data.page + 1)}" class="link"
							>{a.next}</a
						>
					{:else}<span></span>{/if}
				</nav>
			{/if}
			<p class="intro small">{a.staffNote}</p>
		{:else}
			{#each data.summary as q (q.id)}
				<section aria-labelledby="q-{q.id}">
					<h2 id="q-{q.id}"><span class="code">{q.code}</span> {q.label}</h2>
					<p class="meta">
						{a.answered(q.answered)}
						{#if q.kind === 'scale' && q.average !== null}· {a.average}
							<strong>{q.average}</strong>{/if}
						{#if q.kind === 'scale' && q.nps !== null}
							· {a.nps} <strong>{signed(q.nps)}</strong> <span class="hint">({a.npsDetail})</span>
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
						<div class="table">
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
						</div>
					{:else if q.kind === 'texts' && q.texts.length}
						<details open={q.texts.length <= 5}>
							<summary>{a.texts} ({q.texts.length})</summary>
							<ul class="texts">
								{#each q.texts as text, i (i)}<li>{text}</li>{/each}
							</ul>
						</details>
					{/if}
				</section>
			{/each}
		{/if}
	{/if}
</main>

<style>
	main {
		--rule: rgba(220, 230, 245, 0.14);
		--panel: rgba(255, 255, 255, 0.04);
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
	.small {
		margin-top: 32px;
		font-size: 14px;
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

	/* Headline figures. */
	.kpis {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
		gap: 12px;
		margin: 36px 0 0;
	}
	.kpi {
		padding: 18px 20px;
		border: 1px solid var(--rule);
		border-radius: var(--radius-card);
		background: var(--panel);
	}
	dt {
		font-size: 13px;
		font-weight: 700;
		color: var(--muted-on-dark);
	}
	dd {
		margin: 6px 0 0;
		font: 600 32px/1.1 var(--font-display);
		color: #fff;
		font-variant-numeric: tabular-nums;
	}
	dd small {
		display: block;
		margin-top: 4px;
		font: 400 13px var(--font-body);
		color: var(--muted-on-dark);
	}

	/* Tabs and export. */
	.tabs {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 12px 24px;
		margin-top: 40px;
		border-bottom: 1px solid var(--rule);
	}
	.tabs nav {
		display: flex;
		gap: 4px;
	}
	.tab {
		padding: 12px 16px;
		border-bottom: 2px solid transparent;
		margin-bottom: -1px;
		color: var(--muted-on-dark);
		font-weight: 700;
		text-decoration: none;
	}
	.tab:hover {
		color: #fff;
	}
	.tab[aria-current='page'] {
		border-color: var(--accent-on-dark);
		color: #fff;
	}
	.link {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		color: var(--accent-on-dark);
		font-weight: 700;
		text-underline-offset: 3px;
	}
	.tabs .link {
		padding-bottom: 12px;
	}

	/* Search. */
	.search {
		margin-top: 28px;
	}
	.search label {
		display: block;
		margin-bottom: 8px;
		font-size: 14px;
		font-weight: 700;
	}
	.search__row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12px;
	}
	.search input {
		flex: 1 1 260px;
		min-height: 48px;
		padding: 10px 14px;
		border: 1.5px solid var(--line);
		border-radius: var(--radius-field);
		background: #fff;
		color: var(--navy);
		font: inherit;
	}
	.btn--ghost {
		gap: 8px;
		padding: 12px 20px;
		border-color: rgba(167, 187, 214, 0.45);
		background: transparent;
		color: var(--text-on-dark);
		font-size: 15px;
	}
	.btn--ghost:hover {
		border-color: var(--accent-on-dark);
		background: rgba(111, 163, 255, 0.1);
	}
	.status {
		margin-top: 20px;
		font-size: 14px;
		color: var(--muted-on-dark);
	}

	/* List of responses. */
	.list {
		margin: 12px 0 0;
		padding: 0;
		list-style: none;
	}
	.list li + li {
		margin-top: 10px;
	}
	.row {
		display: flex;
		align-items: center;
		gap: 16px;
		padding: 18px 20px;
		border: 1px solid var(--rule);
		border-radius: var(--radius-card);
		background: var(--panel);
		color: inherit;
		text-decoration: none;
		transition:
			border-color 0.15s,
			background 0.15s;
	}
	.row:hover {
		border-color: rgba(111, 163, 255, 0.5);
		background: rgba(111, 163, 255, 0.07);
	}
	.row__text {
		flex: 1;
		min-width: 0;
	}
	.row__title {
		font-weight: 700;
		color: #fff;
	}
	.date {
		font-weight: 400;
		color: var(--muted-on-dark);
	}
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		margin-top: 8px;
	}
	.chip {
		padding: 3px 10px;
		border-radius: 999px;
		background: rgba(111, 163, 255, 0.16);
		font-size: 13px;
		font-weight: 700;
		color: #dce8ff;
	}
	.chip--soft {
		background: rgba(255, 255, 255, 0.07);
		font-weight: 400;
		color: var(--text-on-dark);
	}
	.quote {
		margin-top: 10px;
		overflow: hidden;
		font-size: 15px;
		color: var(--muted-on-dark);
		display: -webkit-box;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		-webkit-box-orient: vertical;
	}
	.open {
		display: inline-flex;
		flex: none;
		align-items: center;
		gap: 6px;
		font-weight: 700;
		color: var(--accent-on-dark);
	}
	.pager {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-top: 24px;
		font-size: 14px;
		color: var(--muted-on-dark);
	}

	/* Summary per question. */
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
		grid-template-columns: minmax(0, 2fr) minmax(0, 3fr) 80px;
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
	.table {
		overflow-x: auto;
		margin-top: 16px;
	}
	table {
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
		background: var(--panel);
		white-space: pre-wrap;
	}
	@media (max-width: 640px) {
		.bars li {
			grid-template-columns: minmax(0, 1fr) 80px;
		}
		.bar {
			grid-column: 1 / -1;
			grid-row: 2;
		}
		.open {
			display: none;
		}
	}
</style>
