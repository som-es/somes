<script lang="ts">
	import { browser } from '$app/environment';
	import { plink } from '$lib/api/parliament';
	import type { Bubble } from '$lib/parliament';
	import { onDestroy, onMount } from 'svelte';

	let active = $state(false);

	interface Props {
		circles2d: Bubble[][];
		selected?: Bubble | null;
		preview?: boolean;
		select: (bubble: Bubble, event: MouseEvent | KeyboardEvent | null) => void;
		forceColor?: string | null;
		width?: number;
		height?: number;
		class?: string;
		linkDelegates?: boolean;
	}

	let {
		circles2d,
		selected = null,
		preview = false,
		select,
		forceColor = null,
		width = 830,
		height = 900,
		class: clazz = '',
		linkDelegates = false
	}: Props = $props();

	function selectFromLink(circle: Bubble, event: MouseEvent) {
		if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
		event.preventDefault();
		select(circle, event);
	}

	function handleKey(e: KeyboardEvent) {
		if (!active || preview || !circles2d.length) return;
		if (!selected || !selected.del || !selected.del.seat_row || !selected.del.seat_col) return;

		let next: Bubble | undefined;
		if (e.key === 'ArrowRight') {
			next = circles2d[selected.del.seat_row - 1][selected.del.seat_col];
			if (!next || !next.del)
				next = circles2d[selected.del.seat_row - 1][selected.del.seat_col + 1];
		} else if (e.key === 'ArrowLeft') {
			next = circles2d[selected.del.seat_row - 1][selected.del.seat_col - 2];
			if (!next || !next.del)
				next = circles2d[selected.del.seat_row - 1][selected.del.seat_col - 3];
		} else if (e.key === 'ArrowUp') {
			next = circles2d[selected.del.seat_row][selected.del.seat_col - 1];
		} else if (e.key === 'ArrowDown') {
			next = circles2d[selected.del.seat_row - 2][selected.del.seat_col - 1];
		}

		if (next) {
			select(next, e);
			e.preventDefault();
		}
	}

	function deactivateOnOutsideClick(e: MouseEvent) {
		const svg = document.querySelector('.parliament-svg');
		if (svg && !svg.contains(e.target as Node)) {
			active = false;
		}
	}

	onMount(() => {
		window.addEventListener('keydown', handleKey);
		window.addEventListener('mousedown', deactivateOnOutsideClick);
	});

	onDestroy(() => {
		if (browser) {
			window.removeEventListener('keydown', handleKey);
			window.removeEventListener('mousedown', deactivateOnOutsideClick);
		}
	});
</script>

<div class={clazz}>
	<svg
		viewBox="0 0 {width}
		{height}"
		class="parliament-svg w-full outline-hidden select-none hover:cursor-default"
		onclick={() => (active = true)}
		onkeydown={() => (active = true)}
		role="button"
		tabindex="0"
	>
		{#snippet seat(circle: Bubble, linked: boolean)}
			<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
			<circle
				class="translated-circle outline-hidden"
				type={linked ? undefined : 'button'}
				cx={circle.x}
				cy={circle.y}
				r={circle.r}
				role={linked ? undefined : 'button'}
				onclick={(event) => {
					if (preview || linked) return;
					select(circle, event);
				}}
				onkeypress={(event) => {
					if (preview || linked) return;
					select(circle, event);
				}}
				fill={forceColor ? forceColor : circle.color}
				fill-opacity={circle.opacity}
				tabindex={linked ? undefined : 0}
				stroke={circle.del != null &&
				circle.del?.id == selected?.del?.id &&
				selected !== selected?.del
					? 'orange'
					: ''}
				stroke-width={circle.del != null && circle.del?.id == selected?.del?.id ? '4' : ''}
			>
				{#if !preview && circle.title !== null && circle.del}
					<title>
						{circle.del.name}: {circle.title}
					</title>
				{/if}
			</circle>
		{/snippet}
		{#each circles2d.flat(1) as circle, i}
			{#if linkDelegates && !preview && circle.del}
				<a
					href={plink(`/delegates?delegate=${circle.del.id}`)}
					aria-label={circle.del.name}
					data-sveltekit-preload-data="off"
					onclick={(event) => selectFromLink(circle, event)}
				>
					{@render seat(circle, true)}
				</a>
			{:else}
				{@render seat(circle, false)}
			{/if}
		{/each}
	</svg>
</div>

<style>
</style>
