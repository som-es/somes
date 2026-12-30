<script lang="ts">
	import Container from '$lib/components/Layout/Container.svelte';
	import { parliament_name } from '$lib/seo/text';
	import AbsencesStatistics from './absences/+page.svelte';
	import ActivityStatistics from './activity/+page.svelte';
	import AgeStatistics from './age/+page.svelte';
	import CallToOrdersStatistics from './call_to_orders/+page.svelte';
	import OrientationStatistics from './orientation/+page.svelte';
	import SpeechTimeStatistics from './speech_time/+page.svelte';
	import TotalSpeechesStatistics from './total_speeches/+page.svelte';
	import { t } from '$lib/i18n/i18n.svelte';
	import { getParliament } from '$lib/api/parliament';
	import { hasStatistic, type Statistic } from '$lib/statisticsSupport';

	const allSections = $derived([
		{
			id: 'speech-time',
			label: t('statistics.section.speechTime'),
			component: SpeechTimeStatistics
		},
		{
			id: 'total-speeches',
			label: t('statistics.section.totalSpeeches'),
			component: TotalSpeechesStatistics
		},
		{ id: 'absences', label: t('statistics.section.absences'), component: AbsencesStatistics },
		{ id: 'activity', label: t('statistics.section.activity'), component: ActivityStatistics },
		{
			id: 'call-to-orders',
			label: t('statistics.section.callToOrders'),
			component: CallToOrdersStatistics
		},
		{ id: 'age', label: t('statistics.section.age'), component: AgeStatistics },
		{
			id: 'orientation',
			label: t('statistics.section.orientation'),
			component: OrientationStatistics
		}
	]);
	const sections = $derived(
		allSections.filter((section) => hasStatistic(getParliament(), section.id as Statistic))
	);

	function scrollToSection(index: number) {
		const section = sections[index];
		if (!section) return;

		document.getElementById(section.id)?.scrollIntoView({
			behavior: 'smooth',
			block: 'start'
		});
		window.history.replaceState(null, '', `#${section.id}`);
	}
</script>

<svelte:head>
	<title>{t('seo.statistics.title', { parliament: parliament_name() })}</title>
	<meta
		name="description"
		content={t('seo.statistics.description', { parliament: parliament_name() })}
	/>
</svelte:head>

<div class="statistics-snap-page">
	{#each sections as section, index (section.id)}
		{@const Section = section.component}
		<section id={section.id} class="statistics-snap-section">
			<div class="statistics-section-inner" class:has-page-title={index === 0}>
				{#if index === 0}
					<Container>
						<h1 class="mt-2 text-3xl font-bold sm:text-4xl">
							{t('statistics.page.h1', { parliament: parliament_name() })}
						</h1>
					</Container>
				{:else}
					<div class="statistics-section-nav">
						<button
							type="button"
							class="statistics-section-button"
							aria-label={t('statistics.nav.prev') + ': ' + sections[index - 1].label}
							title={t('statistics.nav.prev')}
							onclick={() => scrollToSection(index - 1)}
						>
							<span aria-hidden="true">↑</span>
						</button>
					</div>
				{/if}
				<Section headingTag="h2" />
				<div class="statistics-section-nav">
					{#if index < sections.length - 1}
						<button
							type="button"
							class="statistics-section-button"
							aria-label={t('statistics.nav.next') + ': ' + sections[index + 1].label}
							title={t('statistics.nav.next')}
							onclick={() => scrollToSection(index + 1)}
						>
							<span aria-hidden="true">↓</span>
						</button>
					{/if}
				</div>
			</div>
		</section>
	{/each}
</div>

<style>
	:global(html) {
		scroll-behavior: smooth;
		scroll-snap-type: y mandatory;
		scroll-padding-top: 0;
	}

	/* Keep snapped sections clear of the sticky mobile navbar. */
	@media (max-width: 1023px) {
		:global(html) {
			scroll-padding-top: 5rem;
		}
	}

	.statistics-snap-page {
		scroll-snap-type: y mandatory;
	}

	.statistics-snap-section {
		position: relative;
		min-height: 100svh;
		scroll-snap-align: start;
		scroll-snap-stop: always;
		display: grid;
		align-items: start;
		padding-block: 0.5rem 1rem;
	}

	.statistics-section-inner {
		display: grid;
		grid-template-rows: 1.25rem minmax(0, 1fr) 2.75rem;
		min-height: calc(100svh - 1.5rem);
	}

	.statistics-section-inner.has-page-title {
		grid-template-rows: auto minmax(0, 1fr) 2.75rem;
	}

	.statistics-section-nav {
		display: flex;
		align-items: center;
		justify-content: center;
	}

	:global(.statistics-snap-section [class*='pb-12']) {
		padding-bottom: 0;
	}

	:global(.statistics-snap-section .container) {
		width: 100%;
		max-width: 100%;
	}

	:global(.statistics-snap-section [class*='mb-6']) {
		margin-bottom: 0.75rem;
	}

	@media (min-width: 1280px) {
		:global(.statistics-snap-section .container) {
			width: 100%;
			max-width: 116rem;
		}
	}

	.statistics-section-button {
		display: grid;
		height: 1.75rem;
		width: 1.75rem;
		place-items: center;
		border-radius: 9999px;
		border: 1px solid rgb(209 213 219);
		background: rgb(255 255 255 / 0.9);
		color: rgb(31 41 55);
		font-size: 1rem;
		font-weight: 700;
		box-shadow: 0 4px 14px rgb(15 23 42 / 0.1);
		backdrop-filter: blur(8px);
		transition:
			background-color 150ms ease,
			transform 150ms ease,
			box-shadow 150ms ease;
	}

	.statistics-section-button:hover {
		background: rgb(195 205 217);
		transform: scale(1.06);
		box-shadow: 0 10px 24px rgb(15 23 42 / 0.16);
	}

	:global(.dark) .statistics-section-button {
		border-color: rgb(55 65 81);
		background: rgb(22 24 37 / 0.88);
		color: rgb(249 250 251);
	}

	:global(.dark) .statistics-section-button:hover {
		background: rgb(78 97 121);
	}
</style>
