<script lang="ts">
	import { tick } from 'svelte';
	import { afterNavigate, pushState, replaceState } from '$app/navigation';
	import { page } from '$app/state';
	import FeedbackEnd from './FeedbackEnd.svelte';
	import FeedbackQuestion from './FeedbackQuestion.svelte';
	import Frame from '../Frame.svelte';
	import Heading from '../Heading.svelte';
	import Icon from '../Icon.svelte';
	import SectionNode from '../SectionNode.svelte';
	import { enter, leave, type Plan } from '../motion';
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
		onSubmit: (captcha: string) => Promise<string | null>;
	} = $props();

	const AUTO_ADVANCE_MS = 300;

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
	let lastPlan: Plan = { kind: 'fade', back: false, rect: null };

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
			const back = lastScreen ? canon.indexOf(screen.id) < canon.indexOf(lastScreen.id) : false;
			const kind = !lastScreen
				? 'fade'
				: screen.kind === 'question' && lastScreen.kind === 'question'
					? 'rise'
					: 'wipe';
			lastPlan = { kind, back, rect: null };
			lastScreen = screen;
		}
		return { screen, plan: lastPlan, visible, index: visible.indexOf(screen) };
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

	const tone = $derived(current.kind === 'question' ? 'light' : 'dark');
	const progress = $derived.by(() => {
		const total = Math.max(session.questionCount, 1);
		const before = view.visible
			.slice(0, view.index)
			.filter((s) => s.kind === 'question' && s.question.type !== 'message').length;
		return Math.min(before / total, 1);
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

	// After each step the new screen's heading takes focus, for keyboard and screen reader users.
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
			stage
				.querySelector<HTMLElement>('.slot:not([data-leaving]) [data-focus]')
				?.focus({ preventScroll: true });
		});
		return () => (cancelled = true);
	});

	function onkeydown(event: KeyboardEvent) {
		if (event.key !== 'Enter' || event.defaultPrevented || event.isComposing) return;
		if (current.kind === 'end' || event.altKey || event.shiftKey) return;
		const target = event.target instanceof Element ? event.target : null;
		if (target?.closest('a, button, form, header')) return;
		const inText = target?.closest('textarea');
		if (inText ? !(event.metaKey || event.ctrlKey) : event.metaKey || event.ctrlKey) return;
		event.preventDefault();
		next();
	}

	const welcomeTitle = fm.welcome.title.replace(fm.welcome.accent, '');
</script>

<svelte:window {onkeydown} />

<div class="shell" data-tone={tone}>
	<header class="top">
		<span class="brand">{m.brand.before}<em>{m.brand.accent}</em><span>{m.brand.plus}</span></span>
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
			<div class="slot" data-tone={tone} in:enter|global={view.plan} out:leave|global={view.plan}>
				{#if screen.kind === 'welcome'}
					<Frame tone="dark" labelledby="welcome-title">
						<Heading id="welcome-title" before={welcomeTitle} accent={fm.welcome.accent} />
						<div class="lede">
							{#each fm.welcome.body as paragraph, i (i)}
								<p class="intro">{paragraph}</p>
							{/each}
							<p class="privacy">
								{fm.welcome.privacy}
								<a href={m.privacyUrl} target="_blank" rel="noopener external">
									{fm.welcome.privacyLink}
								</a>
							</p>
						</div>
						<div class="start">
							<button type="button" class="btn" onclick={next}>
								{fm.welcome.cta}
								<Icon name="arrow" />
							</button>
							<span class="duration"><Icon name="clock" size={16} />{fm.welcome.duration}</span>
						</div>
					</Frame>
				{:else if screen.kind === 'section'}
					<Frame tone="dark" labelledby="{screen.id}-title">
						<SectionNode
							id={screen.id}
							content={{
								title: screen.section.title,
								accent: screen.section.accent,
								intro: screen.section.intro,
								cta: m.nav.next
							}}
							onNext={next}
						/>
					</Frame>
				{:else if screen.kind === 'question'}
					<Frame tone="light">
						<FeedbackQuestion
							question={screen.question}
							value={session.answers.values[screen.question.id]}
							other={session.answers.other[screen.question.id]}
							canBack={previous !== undefined}
							canNext={!blocked}
							onchange={(value) => answer(screen, value)}
							onother={(text) => session.setOther(screen.question.id, text)}
							onback={back}
							onnext={next}
						/>
					</Frame>
				{:else}
					<Frame tone="flat" labelledby="end-title">
						<FeedbackEnd {onSubmit} />
						<button type="button" class="back-dark" onclick={back}>
							<Icon name="arrow" size={18} />
							{m.nav.back}
						</button>
					</Frame>
				{/if}
			</div>
		{/key}
	</main>
</div>

<style>
	.shell {
		--chrome-fg: #fff;
		--chrome-track: rgba(255, 255, 255, 0.14);
		--chrome-bg: var(--navy);
		--chrome-plus: var(--accent-on-dark);
	}
	.shell[data-tone='light'] {
		--chrome-fg: var(--navy);
		--chrome-track: var(--line);
		--chrome-bg: #fff;
		--chrome-plus: var(--blue);
	}
	.top {
		position: fixed;
		inset: 0 0 auto 0;
		z-index: 10;
		display: flex;
		align-items: center;
		padding: calc(16px + env(safe-area-inset-top)) var(--gutter) 14px;
		background: var(--chrome-bg);
		color: var(--chrome-fg);
		transition:
			background 0.3s,
			color 0.3s;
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
		color: var(--chrome-plus);
	}
	.progress {
		position: absolute;
		inset: auto 0 0 0;
		height: 3px;
		background: var(--chrome-track);
	}
	.progress__fill {
		height: 100%;
		background: var(--blue);
		transform-origin: left;
		transition: transform 0.5s var(--ease-out);
	}
	.stage {
		display: grid;
		min-height: 100vh;
		min-height: 100svh;
		overflow-x: clip;
	}
	.shell[data-tone='light'] .stage {
		background: #fff;
	}
	.slot {
		display: grid;
		grid-area: 1 / 1;
		min-width: 0;
	}
	.slot[data-tone='light'] {
		background: #fff;
	}
	.lede {
		display: grid;
		gap: 16px;
		max-width: 36rem;
		margin-top: 28px;
	}
	.intro {
		font-size: clamp(17px, 2.4vw, 20px);
		color: var(--text-on-dark);
		text-wrap: pretty;
	}
	.privacy {
		margin-top: 8px;
		font-size: 15px;
		color: var(--muted-on-dark);
	}
	.privacy a {
		color: #fff;
		text-underline-offset: 3px;
	}
	.start {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 14px 24px;
		margin-top: 40px;
	}
	.duration {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		font-size: 15px;
		color: var(--muted-on-dark);
	}
	.back-dark {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		min-height: 44px;
		margin-top: 12px;
		padding: 0;
		border: 0;
		background: none;
		font: 700 15px var(--font-body);
		color: var(--muted-on-dark);
		cursor: pointer;
	}
	.back-dark :global(svg) {
		transform: scaleX(-1);
	}
</style>
