<script lang="ts">
	import { tick } from 'svelte';
	import { cubicOut } from 'svelte/easing';
	import { fly } from 'svelte/transition';
	import { afterNavigate, pushState, replaceState } from '$app/navigation';
	import { page } from '$app/state';
	import FeedbackEnd from './FeedbackEnd.svelte';
	import FeedbackQuestion from './FeedbackQuestion.svelte';
	import Icon from '../Icon.svelte';
	import { reducedMotion } from '../motion';
	import { messages as m } from '$lib/content/messages.it';
	import { feedbackMessages as fm } from '$lib/content/feedback.it';
	import { firstGap, isValidValue, mustAnswer, type FeedbackScreen } from '$lib/feedback/flow';
	import type { FeedbackSession } from '$lib/feedback/session.svelte';
	import type { FeedbackValue } from '$lib/feedback/types';

	let {
		session,
		onSubmit
	}: {
		session: FeedbackSession;
		onSubmit: () => Promise<string | null>;
	} = $props();

	const AUTO_ADVANCE_MS = 350;

	let stage: HTMLElement;
	// Shallow routing is only usable once the router has started; until then the SSR'd welcome stays.
	let ready = $state(false);
	afterNavigate(() => (ready = true));

	/** Every screen id seen so far, in order, so a vanished one falls back to the next that exists. */
	let canon: string[] = [];
	function mergeOrder(known: string[], ids: string[]): string[] {
		const out = [...known];
		ids.forEach((id, i) => {
			if (out.includes(id)) return;
			out.splice(i > 0 ? out.indexOf(ids[i - 1]) + 1 : 0, 0, id);
		});
		return out;
	}

	let lastScreen: FeedbackScreen | undefined;
	let lastBack = false;

	const view = $derived.by(() => {
		const visible = session.screens;
		canon = mergeOrder(
			canon,
			visible.map((s) => s.id)
		);
		const wanted = ready ? page.state.screen : undefined;
		let screen = visible.find((s) => s.id === wanted);
		if (!screen && wanted) {
			const at = canon.indexOf(wanted);
			screen = canon
				.slice(at + 1)
				.map((id) => visible.find((s) => s.id === id))
				.find(Boolean);
		}
		screen ??= visible[0];
		// Nothing past an unanswered question is reachable, whatever the history entry asks for.
		const gap = firstGap(visible, session.answers.values);
		if (gap !== -1 && visible.indexOf(screen) > gap) screen = visible[gap];
		if (screen.id !== lastScreen?.id) {
			lastBack = lastScreen ? canon.indexOf(screen.id) < canon.indexOf(lastScreen.id) : false;
			lastScreen = screen;
		}
		return { screen, back: lastBack, visible, index: visible.indexOf(screen) };
	});

	const current = $derived(view.screen);
	const previous = $derived(view.visible[view.index - 1]);
	const following = $derived(view.visible[view.index + 1]);
	const blocked = $derived(
		current.kind === 'question' &&
			mustAnswer(current.question) &&
			!isValidValue(current.question, session.answers.values[current.question.id])
	);

	// A history entry that names no screen (or a vanished one) is corrected in place.
	$effect(() => {
		if (!ready) return;
		if (page.state.screen !== current.id) {
			replaceState('', { ...page.state, screen: current.id });
		}
	});

	/** «Domanda n di N»: messages are not counted and show no number. */
	const counted = $derived(
		view.visible.filter((s) => s.kind === 'question' && s.question.type !== 'message')
	);
	const number = $derived(counted.findIndex((s) => s.id === current.id) + 1);
	const progress = $derived.by(() => {
		if (current.kind === 'welcome') return 0;
		if (current.kind === 'end') return 1;
		const before = view.visible
			.slice(0, view.index)
			.filter((s) => s.kind === 'question' && s.question.type !== 'message').length;
		return before / Math.max(counted.length, 1);
	});

	let autoTimer: ReturnType<typeof setTimeout> | undefined;
	const cancelAuto = () => clearTimeout(autoTimer);
	$effect(() => cancelAuto);

	function answer(
		screen: Extract<FeedbackScreen, { kind: 'question' }>,
		value: FeedbackValue | undefined
	) {
		session.setValue(screen.question.id, value);
		cancelAuto();
		const q = screen.question;
		// A single pick moves on by itself, except «Altro», which waits for its text.
		const picksOther = q.type === 'single' && q.options.some((o) => o.other && o.value === value);
		if ((q.type === 'single' || q.type === 'scale') && value !== undefined && !picksOther) {
			autoTimer = setTimeout(() => {
				if (current.id === screen.id) next();
			}, AUTO_ADVANCE_MS);
		}
	}

	function go(target: FeedbackScreen, how: 'push' | 'replace') {
		cancelAuto();
		window.scrollTo(0, 0);
		const step = (page.state.step ?? 0) + (how === 'push' ? 1 : 0);
		(how === 'push' ? pushState : replaceState)('', { screen: target.id, step });
	}

	function next() {
		if (following && !blocked) go(following, 'push');
	}

	function back() {
		cancelAuto();
		if ((page.state.step ?? 0) > 0) history.back();
		else if (previous) go(previous, 'replace');
	}

	// After each step the new card's heading takes focus, for keyboard and screen reader users.
	let focused: string | undefined;
	$effect(() => {
		const id = current.id;
		if (focused === id) return;
		const first = focused === undefined;
		focused = id;
		if (first) return;
		let cancelled = false;
		tick().then(() => {
			if (cancelled) return;
			const cards = stage.querySelectorAll<HTMLElement>('.card');
			cards[cards.length - 1]
				?.querySelector<HTMLElement>('[data-focus]')
				?.focus({ preventScroll: true });
		});
		return () => (cancelled = true);
	});

	function onkeydown(event: KeyboardEvent) {
		if (event.key !== 'Enter' || event.defaultPrevented || event.isComposing) return;
		if (current.kind === 'end' || event.altKey || event.shiftKey) return;
		const target = event.target instanceof Element ? event.target : null;
		if (target?.closest('a, button')) return;
		const inText = target?.closest('textarea');
		if (inText ? !(event.metaKey || event.ctrlKey) : event.metaKey || event.ctrlKey) return;
		event.preventDefault();
		next();
	}

	/** Cards slide in from the side they come from; a plain fade with reduced motion. */
	function slide(node: Element, { dir }: { dir: 1 | -1 }) {
		return fly(node, {
			x: reducedMotion() ? 0 : 40 * dir,
			duration: reducedMotion() ? 120 : 280,
			easing: cubicOut
		});
	}

	const optional = $derived(current.kind === 'question' && current.question.type === 'text');
	const answered = $derived(
		current.kind === 'question' && session.answers.values[current.question.id] !== undefined
	);
</script>

<svelte:window {onkeydown} />

<div class="fb">
	<header class="top">
		<div class="top__row">
			<span class="brand">{m.brand.before}<em>{m.brand.accent}</em><span>{m.brand.plus}</span></span
			>
			{#if current.kind === 'question' && number > 0}
				<span class="count">{fm.nav.counter(number, counted.length)}</span>
			{/if}
		</div>
		<div
			class="progress"
			role="progressbar"
			aria-label={m.nav.progress}
			aria-valuemin="0"
			aria-valuemax="100"
			aria-valuenow={Math.round(progress * 100)}
		>
			<div class="progress__fill" style="transform: scaleX({progress})"></div>
		</div>
	</header>

	<main class="stage" bind:this={stage}>
		{#key current.id}
			{@const screen = current}
			<section
				class="card"
				in:slide={{ dir: view.back ? -1 : 1 }}
				out:slide={{ dir: view.back ? 1 : -1 }}
			>
				{#if screen.kind === 'welcome'}
					<p class="eyebrow">{fm.welcome.eyebrow}</p>
					<h1 class="title" tabindex="-1" data-focus>{fm.welcome.title}</h1>
					<div class="lede">
						{#each fm.welcome.body as paragraph, i (i)}
							<p>{paragraph}</p>
						{/each}
					</div>
					<p class="privacy">
						<Icon name="shield" size={16} />
						<span>
							{fm.welcome.privacy}
							<a href={m.privacyUrl} target="_blank" rel="noopener external">
								{fm.welcome.privacyLink}
							</a>
						</span>
					</p>
					<div class="start">
						<button type="button" class="btn" onclick={next}>
							{fm.welcome.cta}
							<Icon name="arrow" />
						</button>
						<span class="duration"><Icon name="clock" size={16} />{fm.welcome.duration}</span>
					</div>
				{:else if screen.kind === 'question'}
					{#if screen.section}<p class="eyebrow">{screen.section.title}</p>{/if}
					<FeedbackQuestion
						question={screen.question}
						value={session.answers.values[screen.question.id]}
						other={session.answers.other[screen.question.id]}
						onchange={(value) => answer(screen, value)}
						onother={(text) => session.setOther(screen.question.id, text)}
					/>
				{:else}
					<FeedbackEnd {onSubmit} />
				{/if}
			</section>
		{/key}
	</main>

	{#if current.kind !== 'welcome'}
		<nav class="bar" aria-label={m.nav.progress}>
			<div class="bar__row">
				<button type="button" class="ghost" disabled={!previous} onclick={back}>
					<Icon name="arrow" size={18} />
					{m.nav.back}
				</button>
				{#if current.kind !== 'end'}
					<button type="button" class="btn" disabled={blocked} onclick={next}>
						{optional && !answered ? m.nav.skip : m.nav.next}
						<Icon name="arrow" />
					</button>
				{/if}
			</div>
		</nav>
	{/if}
</div>

<style>
	/* This page only: a light ground under the whole document, not the site's navy. */
	:global(html:has(.fb)),
	:global(body:has(.fb)) {
		background: #f4f7fb;
		scrollbar-color: #b9c6d8 #f4f7fb;
	}
	.fb {
		--card-pad: clamp(22px, 5vw, 44px);
		min-height: 100svh;
		color: var(--navy);
		background:
			radial-gradient(90% 60% at 100% 0%, #e3edfb 0%, transparent 60%),
			radial-gradient(70% 50% at 0% 100%, #eef3fa 0%, transparent 60%), #f4f7fb;
	}
	.top {
		position: sticky;
		top: 0;
		z-index: 10;
		background: rgba(244, 247, 251, 0.88);
		backdrop-filter: blur(10px);
	}
	.top__row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		max-width: 720px;
		margin: 0 auto;
		padding: calc(16px + env(safe-area-inset-top)) var(--gutter) 12px;
	}
	.brand {
		font: 600 15px var(--font-display);
		letter-spacing: -0.01em;
		white-space: nowrap;
	}
	.brand em {
		font-style: italic;
		font-weight: 400;
	}
	.brand span {
		margin-left: 1px;
		color: var(--blue);
	}
	.count {
		font-size: 14px;
		font-weight: 700;
		color: var(--muted);
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
	.progress {
		height: 4px;
		background: var(--line);
	}
	.progress__fill {
		height: 100%;
		background: var(--blue);
		border-radius: 0 999px 999px 0;
		transform-origin: left;
		transition: transform 0.5s var(--ease-out);
	}
	/* The leaving and arriving cards share one grid cell, so neither pushes the other. */
	.stage {
		display: grid;
		max-width: 720px;
		margin: 0 auto;
		padding: clamp(20px, 5vh, 56px) var(--gutter) 128px;
		overflow-x: clip;
	}
	.card {
		grid-area: 1 / 1;
		align-self: start;
		min-width: 0;
		padding: var(--card-pad);
		border: 1px solid #e4eaf2;
		border-radius: 24px;
		background: #fff;
		box-shadow:
			0 1px 2px rgba(11, 37, 69, 0.04),
			0 18px 48px -24px rgba(11, 37, 69, 0.18);
	}
	.eyebrow {
		margin-bottom: 10px;
		font-size: 13px;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--blue);
	}
	.title {
		font: 600 clamp(30px, 6vw, 44px) / 1.1 var(--font-display);
		letter-spacing: -0.025em;
	}
	.title:focus {
		outline: none;
	}
	.lede {
		display: grid;
		gap: 14px;
		margin-top: 22px;
		font-size: clamp(17px, 2.2vw, 19px);
		color: #33475f;
		text-wrap: pretty;
	}
	.privacy {
		display: flex;
		gap: 10px;
		margin-top: 24px;
		padding: 14px 16px;
		border-radius: var(--radius-field);
		background: var(--ice);
		font-size: 14px;
		line-height: 1.5;
		color: #33475f;
	}
	.privacy :global(svg) {
		flex: none;
		margin-top: 2px;
		color: var(--blue);
	}
	.privacy a {
		color: var(--blue-dark);
		font-weight: 700;
		text-underline-offset: 3px;
	}
	.start {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 14px 24px;
		margin-top: 32px;
	}
	.duration {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		font-size: 15px;
		color: var(--muted);
	}
	.bar {
		position: fixed;
		inset: auto 0 0 0;
		z-index: 10;
		border-top: 1px solid #e4eaf2;
		background: rgba(255, 255, 255, 0.92);
		backdrop-filter: blur(10px);
	}
	.bar__row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		max-width: 720px;
		margin: 0 auto;
		padding: 12px var(--gutter) calc(12px + env(safe-area-inset-bottom));
	}
	.ghost {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		min-height: 48px;
		padding: 0 18px;
		border: 1.5px solid var(--line);
		border-radius: 999px;
		background: #fff;
		font: 700 15px var(--font-body);
		color: var(--navy);
		cursor: pointer;
		transition: border-color 0.15s;
	}
	.ghost:hover:not(:disabled) {
		border-color: #b9c6d8;
	}
	.ghost :global(svg) {
		transform: scaleX(-1);
	}
	.ghost:disabled {
		visibility: hidden;
	}
	.bar .btn {
		min-height: 48px;
		padding-block: 0;
	}
	@media (max-width: 520px) {
		.stage {
			padding-inline: 12px;
		}
		.card {
			border-radius: 20px;
		}
	}
</style>
