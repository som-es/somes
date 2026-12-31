<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { asset, resolve } from '$app/paths';
	import { Dialog } from 'bits-ui';
	import type { DialogEvent, LatestItem } from './types';
	import type { PageProps } from './$types';
	import { errorToNull } from '$lib/api/api';
	import { getUser } from '$lib/api/authed';
	import { formatDate } from '$lib/date';
	import { getLocale, t } from '$lib/i18n/i18n.svelte';
	import { getPartyColors } from '$lib/partyColor';
	import { json_ld_script } from '$lib/seo/delegate';
	import { SITE_URL } from '$lib/seo/sitemap';
	import AppBadges from '$lib/components/Apps/AppBadges.svelte';
	import CreateEventModal from '$lib/components/Events/CreateEventModal.svelte';
	import EditButton from '$lib/components/Events/EditButton.svelte';
	import VoteParliament2 from '$lib/components/Parliaments/VoteParliament2.svelte';
	import ModalCloseButton from '$lib/components/UI/ModalCloseButton.svelte';
	import LanguageSwitcher from '$lib/components/UI/LanguageSwitcher.svelte';
	import austriaMap from '$lib/assets/parliament_switch/austria_map_flag.svg?raw';
	import euMap from '$lib/assets/parliament_switch/EU_map_flag.svg?raw';
	import somesWithText from '$lib/assets/somes_with_text2.svg?raw';
	import checkmarkIcon from '$lib/assets/misc_icons/checkmark_small.svg?raw';
	import crossmarkIcon from '$lib/assets/misc_icons/crossmark_small.svg?raw';
	import democracyDay from '$lib/assets/landing/democracy-day.webp';
	import panelTeam from '$lib/assets/landing/panel-team.webp';
	import panelDiscussion from '$lib/assets/landing/panel-discussion.webp';
	import quiz from '$lib/assets/landing/quiz.webp';
	import audience from '$lib/assets/landing/audience.webp';
	import parliament from '$lib/assets/landing/parliament.webp';
	import workshop from '$lib/assets/landing/workshop.webp';

	let { data }: PageProps = $props();

	const JOIN_URL = 'https://forms.gle/mVx8K2cm3TPx8CJP9';

	const siteJsonLd = {
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'Organization',
				'@id': `${SITE_URL}/#organization`,
				name: 'somes – Verein für Demokratie und politische Transparenz',
				alternateName: 'Somes',
				url: `${SITE_URL}/`,
				logo: `${SITE_URL}/somes-logo.png`,
				sameAs: [
					'https://www.instagram.com/somes.at',
					'https://www.linkedin.com/company/somes-at',
					'https://github.com/som-es'
				]
			},
			{
				'@type': 'WebSite',
				'@id': `${SITE_URL}/#website`,
				name: 'Somes',
				url: `${SITE_URL}/`,
				inLanguage: ['de', 'en'],
				description:
					'Abstimmungen im österreichischen Nationalrat und im Europäischen Parlament, Abstimmungsverhalten der Abgeordneten, Reden, Ministerialentwürfe und Verordnungen.',
				publisher: { '@id': `${SITE_URL}/#organization` }
			}
		]
	};

	let heroVote = $derived(data.chamber.vote);

	let parliaments = $derived([
		{ href: '/at/home', name: t('landing.hero.toNationalCouncil'), map: austriaMap },
		{ href: '/eu/home', name: t('landing.hero.toEuParliament'), map: euMap }
	]);

	let features = $derived([
		{ href: '/at/history/votes', title: t('nav.votes'), text: t('landing.hero.votes') },
		{ href: '/at/delegates', title: t('nav.delegates'), text: t('landing.hero.delegates') },
		{
			href: '/at/history/proposals',
			title: t('landing.hero.laws.title'),
			text: t('landing.hero.laws')
		},
		{ href: '/at/statistics', title: t('nav.statistics'), text: t('landing.hero.statistics') }
	]);

	const galleries = [
		{ date: '2026-01-24', event: 'parliament', images: [parliament, workshop] },
		{ date: '2025-03-24', event: 'democracyDay', images: [democracyDay] },
		{ date: '2024-09-17', event: 'nr2024', images: [audience, quiz] },
		{ date: '2024-04-22', event: 'eu2024', images: [panelDiscussion] },
		{ date: '2023', event: 'noe2023', images: [panelTeam] }
	] as const;
	type Gallery = (typeof galleries)[number];

	interface PastEvent {
		date: string;
		place: string;
		title: string;
		text?: string;
		gallery?: Gallery;
	}

	let openEvent: PastEvent | null = $state(null);

	let votesDate = $derived(data.latestVotes[0]?.date);
	let latest = $derived<
		{
			title: string;
			text: string;
			href: string;
			items: LatestItem[];
			date?: string;
			more?: number;
		}[]
	>([
		{
			title: t('nav.votes'),
			text: votesDate ? t('landing.latest.votes', { date: formatDate(votesDate) }) : '',
			date: votesDate,
			href: '/at/history/votes',
			items: data.latestVotes,
			more: data.moreVotes
		},
		{
			title: t('nav.ministerialDrafts'),
			text: t('landing.latest.proposals'),
			href: '/at/history/proposals',
			items: data.latestProposals
		},
		{
			title: t('nav.decrees'),
			text: t('landing.latest.decrees'),
			href: '/at/history/decrees',
			items: data.latestDecrees
		}
	]);

	let teams = $derived([
		{
			title: t('landing.team.board'),
			members: [
				{
					name: 'Daniel Atzwanger',
					role: `${t('landing.role.chair')}\n${t('landing.role.communication')}`
				},
				{
					name: 'Clemens Bauer',
					role: `${t('landing.role.chair')}\n${t('landing.role.moderation')}`
				},
				{
					name: 'Florian Nagy',
					role: `${t('landing.role.chair')}\n${t('landing.role.platform')}`
				},
				{
					name: 'Martin Zambal',
					role: `${t('landing.role.treasurer')}\n${t('landing.role.finance')}`
				}
			]
		},
		{
			title: t('landing.team.devTeam'),
			funding: t('layout.netidee.funding'),
			members: [
				{ name: 'Fabian Cemerka', role: 'Fullstack Developer' },
				{ name: 'Christoph Handschuh', role: t('landing.role.frontend') },
				{ name: 'Florian Nagy', role: t('landing.role.fullstack') }
			]
		}
	]);

	let eventsData: DialogEvent[] = $state(
		$state.snapshot(untrack(() => data.somesEvents)).map((event) => {
			return { event, dialogOpen: false, hidden: false };
		})
	);
	const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Vienna' });
	let visibleEvents = $derived(
		eventsData
			.filter((e) => !e.hidden)
			.sort((a, b) => a.event.event_date.localeCompare(b.event.event_date))
	);
	let upcomingEvents = $derived(visibleEvents.filter((e) => e.event.event_date >= today));
	let pastEvents = $derived(visibleEvents.filter((e) => e.event.event_date < today).reverse());
	let galleriesWithoutEvent = $derived(
		galleries.filter((g) => !eventsData.some((e) => e.event.event_date === g.date))
	);

	let dialogOpen = $state(false);
	let isAdmin = $state(false);

	onMount(async () => {
		isAdmin = errorToNull(await getUser())?.is_admin ?? false;
	});

	function longDate(date: string) {
		return new Date(date).toLocaleDateString(getLocale() === 'de' ? 'de-AT' : 'en-AT', {
			weekday: 'long',
			day: 'numeric',
			month: 'long',
			timeZone: 'Europe/Vienna'
		});
	}
</script>

<svelte:head>
	<title>{t('landing.meta.title')}</title>
	<meta name="description" content={t('landing.meta.description')} />
	{@html json_ld_script(siteJsonLd)}
</svelte:head>

{#snippet editEvent(dialogEvent: DialogEvent)}
	{#if isAdmin}
		<Dialog.Root bind:open={dialogEvent.dialogOpen}>
			<Dialog.Trigger>
				<EditButton />
			</Dialog.Trigger>
			<CreateEventModal
				bind:dialogOpen={dialogEvent.dialogOpen}
				bind:event={dialogEvent.event}
				bind:events={eventsData}
			/>
		</Dialog.Root>
	{/if}
{/snippet}

{#snippet requirements(event: DialogEvent['event'])}
	{#if event.requires_membership}
		<span class="badge bg-tertiary-400 text-black">{t('landing.events.membershipRequired')}</span>
	{/if}
	{#if event.requires_registration}
		<span class="badge bg-tertiary-400 text-black">{t('landing.events.registrationRequired')}</span>
	{/if}
	{#if !event.requires_membership && !event.requires_registration}
		<span class="badge bg-tertiary-400 text-black">{t('landing.events.openToAll')}</span>
	{/if}
{/snippet}

{#snippet pastEvent(event: PastEvent, dialogEvent?: DialogEvent)}
	<article class="relative h-60 sm:first:col-span-2 lg:first:row-span-2 lg:first:h-auto">
		<button
			type="button"
			class="group relative h-full w-full cursor-pointer overflow-hidden rounded-[0.9rem] bg-surface-600 text-left text-white"
			onclick={() => (openEvent = event)}
		>
			{#if event.gallery}
				<img
					src={event.gallery.images[0]}
					alt=""
					loading="lazy"
					class="absolute inset-0 h-full w-full object-cover object-[center_30%] transition-transform duration-300 group-hover:scale-105"
				/>
			{/if}
			<span
				class="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/85 via-black/60 to-transparent p-4 pt-12"
			>
				<span class="block text-sm">{event.date}</span>
				<span class="block text-lg leading-snug font-bold text-balance">{event.title}</span>
			</span>
		</button>
		{#if dialogEvent}
			<div class="absolute top-3 right-3">{@render editEvent(dialogEvent)}</div>
		{/if}
	</article>
{/snippet}

<div class="text-black dark:text-white">
	<div class="flex flex-col bg-surface-600 text-white lg:min-h-[90svh]">
		<header class="mx-auto flex w-full max-w-7xl items-center gap-6 px-4 py-4 md:px-8">
			<div class="hidden w-32 shrink-0 fill-current stroke-current lg:block">
				{@html somesWithText}
			</div>
			<p class="mr-auto text-sm">{t('landing.badge')}</p>
			<nav class="hidden gap-6 font-medium lg:flex">
				<a href="/at/home" class="hover:underline">{t('landing.platform')}</a>
				<a href="{resolve('/')}#events" class="hover:underline">{t('landing.events')}</a>
				<a href="{resolve('/')}#team" class="hover:underline">{t('landing.team')}</a>
				<a href="{resolve('/')}#join" class="hover:underline">{t('landing.join')}</a>
			</nav>
			<LanguageSwitcher dark class="w-24 shrink-0" />
		</header>

		<div
			class="mx-auto grid w-full max-w-7xl flex-1 items-center gap-10 px-4 pt-6 pb-12 md:px-8 lg:grid-cols-2 lg:gap-12"
		>
			<div>
				<h1
					class="text-5xl leading-[1.05] font-extrabold tracking-tight text-balance sm:text-6xl xl:text-7xl"
				>
					{t('landing.hero.lead')}
					<span class="text-secondary-400">{t('landing.hero.highlight')}</span>
					{t('landing.hero.end')}
				</h1>
				<p class="mt-6 max-w-prose text-lg md:text-xl">{t('landing.hero.text')}</p>
				<ul class="mt-6 grid gap-x-8 gap-y-4 sm:grid-cols-2">
					{#each features as { href, title, text } (href)}
						<li>
							<a {href} class="group block text-sm">
								<span class="block text-base font-bold">
									{title}
									<span
										class="inline-block transition-transform group-hover:translate-x-1"
										aria-hidden="true">→</span
									>
								</span>
								{text}
							</a>
						</li>
					{/each}
				</ul>
				<div class="mt-8 flex flex-wrap gap-3">
					{#each parliaments as { href, name, map } (href)}
						<a
							{href}
							class="group flex items-center gap-3 rounded-container bg-tertiary-400 py-2 pr-5 pl-3 font-bold text-black transition-colors hover:bg-white"
						>
							<span class="h-10 w-10 [&_svg]:h-full [&_svg]:w-full" aria-hidden="true">
								{@html map}
							</span>
							<span>
								{name}
								<span
									class="inline-block transition-transform group-hover:translate-x-1"
									aria-hidden="true">→</span
								>
							</span>
						</a>
					{/each}
				</div>
				<div class="mt-8 flex flex-col gap-3 text-sm">
					{t('app.available')}
					<AppBadges />
				</div>
			</div>

			{#if heroVote && data.chamber.delegates.length > 0 && data.chamber.allSeats}
				{@const { gp, ityp, inr, accepted, nr_plenary_activity_date } =
					heroVote.legislative_initiative}
				<figure>
					<div inert>
						<VoteParliament2
							voteResult={heroVote}
							delegates={data.chamber.delegates}
							allSeats={data.chamber.allSeats}
							{gp}
							parliament="at"
							partyColoring={getPartyColors('at')}
							againstOpacity={0.45}
							noSeats={!data.chamber.hasSeatInfo}
							useOffset={data.chamber.hasSeatInfo}
							overrideDelegates
							preview
							enforceSvg
						/>
					</div>
					<figcaption class="text-center">
						<a href="/at/vote_result/{gp}/{ityp}/{inr}" class="group font-semibold">
							{heroVote.ai_summary?.short_title}
							<span
								class="inline-block transition-transform group-hover:translate-x-1"
								aria-hidden="true">→</span
							>
						</a>
						<p class="mt-1 text-sm">
							{accepted === 'a' ? t('landing.ticker.accepted') : t('landing.ticker.rejected')},
							{formatDate(nr_plenary_activity_date)}. {t('landing.hero.faded')}
						</p>
					</figcaption>
				</figure>
			{/if}
		</div>
	</div>

	<div class="mx-auto max-w-7xl px-4 py-16 md:px-8 md:py-24">
		<section id="platform">
			<div class="flex flex-wrap items-end justify-between gap-6">
				<h2 class="text-4xl font-bold">{t('landing.platform.title')}</h2>
				{#if data.nextSession}
					<p>
						{t('landing.platform.nextSession')}
						<span class="block text-xl font-bold">{longDate(data.nextSession)}</span>
					</p>
				{/if}
			</div>

			<div class="mt-8 grid gap-4 lg:grid-cols-3">
				{#each latest as column (column.href)}
					<div
						class="flex flex-col rounded-[0.9rem] bg-primary-300 p-5 shadow-md dark:bg-primary-500"
					>
						<h3 class="text-xl font-bold">{column.title}</h3>
						<p class="mt-1 text-sm lg:min-h-10">{column.text}</p>
						<ul
							class="my-4 divide-y divide-primary-400 border-y border-primary-400 dark:divide-primary-300 dark:border-primary-300"
						>
							{#each column.items as item (item.path)}
								<li>
									<a href={item.path} class="group flex items-start justify-between gap-3 py-3">
										<span>
											<span class="font-semibold hyphens-auto group-hover:underline"
												>{item.title}</span
											>
											{#if item.date !== column.date}<span class="block text-sm"
													>{formatDate(item.date)}</span
												>{/if}
										</span>
										{#if item.accepted !== undefined}
											<span
												class="h-6 w-6 shrink-0 stroke-green-600 dark:stroke-green-400"
												title={item.accepted
													? t('landing.ticker.accepted')
													: t('landing.ticker.rejected')}
											>
												{@html item.accepted ? checkmarkIcon : crossmarkIcon}
											</span>
										{/if}
									</a>
								</li>
							{:else}
								<li class="py-3">{t('landing.ticker.noData')}</li>
							{/each}
							{#if column.more}
								<li class="py-3 text-sm">{t('landing.latest.more', { count: column.more })}</li>
							{/if}
						</ul>
						<a href={column.href} class="group mt-auto flex items-center gap-1 font-semibold">
							{t('landing.latest.all')}<span class="sr-only">: {column.title}</span>
							<span class="transition-transform group-hover:translate-x-1" aria-hidden="true"
								>→</span
							>
						</a>
					</div>
				{/each}
			</div>
		</section>
	</div>

	<div class="bg-tertiary-200 dark:bg-surface-800">
		<div class="mx-auto flex max-w-7xl flex-col gap-24 px-4 py-16 md:px-8 md:py-24 lg:gap-32">
			<section class="grid gap-8 lg:grid-cols-[2fr_3fr] lg:gap-12">
				<div>
					<h2 class="text-4xl font-bold text-balance">{t('landing.facts.title')}</h2>
					<p class="mt-4 max-w-prose">{t('landing.platform.text')}</p>
					<div class="mt-4 flex flex-wrap gap-x-8 gap-y-3 font-semibold">
						<a
							href="https://github.com/som-es"
							target="_blank"
							rel="noopener noreferrer"
							class="group inline-flex items-center gap-1"
							>{t('landing.facts.open.link')}
							<span class="transition-transform group-hover:translate-x-1" aria-hidden="true"
								>→</span
							></a
						>
						<a
							href={asset('/statuten-somes-2025-07-07.pdf')}
							download
							class="group inline-flex items-center gap-1"
							>{t('landing.facts.statutes.link')}
							<span class="transition-transform group-hover:translate-y-0.5" aria-hidden="true"
								>↓</span
							></a
						>
					</div>
				</div>
				<dl class="grid gap-x-10 gap-y-8 sm:grid-cols-2">
					{#each ['party', 'official', 'free', 'ai'] as const as fact (fact)}
						<div>
							<dt class="text-xl font-bold">{t(`landing.facts.${fact}.title`)}</dt>
							<dd class="mt-1">
								{t(`landing.facts.${fact}.text`)}
							</dd>
						</div>
					{/each}
				</dl>
			</section>

			<section id="events" class="scroll-mt-20">
				<h2 class="text-4xl font-bold">{t('landing.events.title')}</h2>

				{#if upcomingEvents.length > 0 || isAdmin}
					<h3 class="mt-8 text-2xl font-bold">{t('landing.events.upcoming')}</h3>
					<div class="mt-4 grid gap-4 md:grid-cols-2">
						{#each upcomingEvents as dialogEvent (dialogEvent.event.id)}
							{@const event = dialogEvent.event}
							<article class="rounded-[0.9rem] bg-primary-300 p-5 shadow-md dark:bg-primary-500">
								<div class="flex justify-between gap-3">
									<p class="font-semibold">
										{longDate(event.event_date)}, {event.start_time.slice(0, 5)}
									</p>
									{@render editEvent(dialogEvent)}
								</div>
								<h4 class="mt-1 text-xl font-bold">{event.title}</h4>
								<p>{event.location}</p>
								<p class="mt-3">{event.description}</p>
								<div class="mt-4 flex flex-wrap gap-2">{@render requirements(event)}</div>
							</article>
						{/each}
						{#if isAdmin}
							<Dialog.Root bind:open={dialogOpen}>
								<Dialog.Trigger
									class="min-h-40 rounded-[0.9rem] border-2 border-dashed border-primary-500 text-5xl hover:bg-primary-200 dark:hover:bg-primary-800"
									aria-label="Create new event"
								>
									+
								</Dialog.Trigger>
								<CreateEventModal bind:dialogOpen bind:events={eventsData} />
							</Dialog.Root>
						{/if}
					</div>
					<h3 class="mt-14 text-2xl font-bold">{t('landing.events.past')}</h3>
				{/if}

				<div class="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
					{#each pastEvents as dialogEvent (dialogEvent.event.id)}
						{@const { event_date, location, title, description } = dialogEvent.event}
						{@render pastEvent(
							{
								date: formatDate(event_date),
								place: location,
								title,
								text: description,
								gallery: galleries.find((g) => g.date === event_date)
							},
							dialogEvent
						)}
					{/each}
					{#each galleriesWithoutEvent as gallery (gallery.event)}
						{@render pastEvent({
							date: gallery.date.slice(0, 4),
							place: t(`landing.gallery.${gallery.event}.place`),
							title: t(`landing.gallery.${gallery.event}.title`),
							gallery
						})}
					{/each}
				</div>
			</section>

			<section id="team" class="scroll-mt-20">
				<h2 class="text-4xl font-bold">{t('landing.team')}</h2>
				<div class="mt-8 grid gap-12 lg:grid-cols-2">
					{#each teams as team (team.title)}
						<div>
							<h3 class="text-2xl font-bold">{team.title}</h3>
							<ul class="mt-4 border-t border-primary-500">
								{#each team.members as member (member.name)}
									<li class="border-b border-primary-500 py-4">
										<span class="block text-xl font-bold">{member.name}</span>
										<span class="block whitespace-pre-line">{member.role}</span>
									</li>
								{/each}
							</ul>
							{#if team.funding}
								<p class="mt-4 text-sm">{team.funding}</p>
							{/if}
						</div>
					{/each}
				</div>
			</section>

			<section
				id="join"
				class="grid scroll-mt-20 items-center gap-6 rounded-[0.9rem] bg-surface-600 p-6 text-white md:p-10 lg:grid-cols-[3fr_2fr] lg:gap-12"
			>
				<div>
					<h2 class="text-4xl font-bold">{t('landing.join.title')}</h2>
					<p class="mt-4 max-w-prose">
						{t('landing.join.text1')}
						<strong>{t('landing.join.org')}</strong>
						{t('landing.join.text2')}
					</p>
				</div>
				<div class="flex flex-wrap gap-3 font-semibold lg:justify-end">
					<a
						href={JOIN_URL}
						target="_blank"
						rel="noopener noreferrer"
						class="rounded-container bg-secondary-500 px-6 py-3 text-black transition-colors hover:bg-secondary-400"
						>{t('landing.join.joinNow')}</a
					>
					<a
						href="mailto:kontakt@somes.at"
						class="rounded-container border border-primary-400 px-6 py-3 transition-colors hover:bg-surface-500"
						>{t('landing.join.contact')}</a
					>
				</div>
			</section>
		</div>
	</div>
</div>

<Dialog.Root
	open={openEvent !== null}
	onOpenChange={(open) => {
		if (!open) openEvent = null;
	}}
>
	<Dialog.Portal>
		<Dialog.Overlay class="fixed inset-0 z-70 bg-black/80" />
		<Dialog.Content
			class="fixed top-[50%] left-[50%] z-70 max-h-[90vh] w-[94vw] max-w-4xl translate-x-[-50%] translate-y-[-50%] overflow-y-auto rounded-[0.9rem] bg-tertiary-200 p-5 text-black outline-none md:p-8 dark:bg-surface-600 dark:text-white"
		>
			{#if openEvent}
				<div class="flex items-start justify-between gap-4">
					<div>
						<p class="text-sm">{openEvent.date}, {openEvent.place}</p>
						<Dialog.Title class="mt-1 text-2xl font-bold text-balance">
							{openEvent.title}
						</Dialog.Title>
					</div>
					<Dialog.Close>
						<ModalCloseButton class="p-1" />
					</Dialog.Close>
				</div>
				<Dialog.Description class="mt-3 max-w-prose">
					{#if openEvent.text}
						{openEvent.text}
					{:else if openEvent.gallery}
						{t(`landing.gallery.${openEvent.gallery.event}.text`)}
					{/if}
				</Dialog.Description>
				{#each openEvent.gallery?.images ?? [] as src (src)}
					<img {src} alt={openEvent.title} class="mt-5 w-full rounded-[0.9rem]" />
				{/each}
			{/if}
		</Dialog.Content>
	</Dialog.Portal>
</Dialog.Root>
