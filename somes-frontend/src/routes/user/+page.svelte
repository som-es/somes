<script lang="ts">
	import { goto } from '$app/navigation';
	import { plink, type Parliament } from '$lib/api/parliament';
	import {
		delegate_by_id,
		errorToNull,
		get_eurovoc_topics,
		isHasError,
		vote_result_by_id
	} from '$lib/api/api';
	import {
		addUserTopic,
		anonymize_email,
		change_email,
		delete_account,
		getMailSendInfo,
		getUser,
		removeUserTopic,
		renew_token,
		updateMailSendInfo,
		userInit,
		verify_email_change
	} from '$lib/api/authed';
	import { cachedDelegateFavos, cachedLegisInitFavos } from '$lib/caching/favos';
	import { jwtStore } from '$lib/caching/stores/stores.svelte';
	import { cachedUserTopics } from '$lib/caching/user_topics_cache.svelte';
	import Container from '$lib/components/Layout/Container.svelte';
	import SelectableTopics from '$lib/components/Topics/SelectableTopics.svelte';
	import SButton from '$lib/components/UI/SButton.svelte';
	import ExpandablePlaceholder from '$lib/components/VoteResults/Expandable/Placeholders/ExpandablePlaceholder.svelte';
	import VoteResultExpandableBar from '$lib/components/VoteResults/Expandable/VoteResultExpandableBar.svelte';
	import { gotoHistory } from '$lib/goto';
	import {
		getUserFromJwt,
		type BasicUserInfo,
		type DelegateFavo,
		type ExtendedUserInfo,
		type MailSendInfo,
		type UniqueTopic
	} from '$lib/types';
	import { AlertDialog, Switch } from 'bits-ui';
	import { onMount } from 'svelte';
	import SearchBar from '$lib/components/Filtering/SearchBar.svelte';
	import { SvelteMap, SvelteSet } from 'svelte/reactivity';
	import DelegateUserCard from '$lib/components/Delegates/DelegateUserCard.svelte';
	import MailTopicCard from '$lib/components/UI/MailTopicCard.svelte';
	import McpTokenCard from '$lib/components/UI/McpTokenCard.svelte';
	import { t } from '$lib/i18n';

	// State with Svelte 5 runes
	let topics = $state<UniqueTopic[]>([]);
	let selectedTopics = $state<SvelteSet<string>>(new SvelteSet<string>());
	let user = $state<BasicUserInfo | null>(null);
	let extendedUser = $state<ExtendedUserInfo | null>(null);
	let mailSendInfo = $state<MailSendInfo | null>(null);
	let favoDelegates = $state<SvelteMap<number, DelegateFavo> | null>(null);
	let favoLegisInits = $state<SvelteSet<number> | null>(null);

	let topicSearchValue = $state('');
	let isSearchPopupOpen = $state(false);
	let parliament: Parliament = $state('at');

	let showChangeEmail = $state(false);
	let finished = $derived.by(() => {
		showChangeEmail;
		return false;
	});
	let newEmail = $state('');
	let otp = $state('');
	let otpStep = $state(false);
	let error = $state('');
	let success = $state('');
	let sent = $state(false);

	// Filtered topics based on search input
	let filteredTopics = $derived(
		topics.filter((t) => t.topic.toLowerCase().includes(topicSearchValue.toLowerCase()))
	);

	// Selected topics first, then unselected
	let selectedFilteredTopics = $derived(filteredTopics.filter((t) => selectedTopics.has(t.id)));
	let unselectedFilteredTopics = $derived(filteredTopics.filter((t) => !selectedTopics.has(t.id)));

	let searchWrapper: HTMLDivElement | undefined = $state();
	function handleFocusOut(e: FocusEvent) {
		const relatedTarget = e.relatedTarget as Node | null;
		if (relatedTarget) {
			if (searchWrapper?.contains(relatedTarget)) return;
			if ((relatedTarget as Element).closest('.search-filter-portal')) return;
		}
		isSearchPopupOpen = false;
	}

	onMount(async () => {
		const jwtToken = jwtStore.value;
		if (isHasError(await renew_token()) || jwtToken == null) {
			goto(plink('/home'));
			return;
		}

		await fetchData(jwtToken, parliament);
	});

	$effect(() => {
		favoDelegates = null;
		favoLegisInits = null;
		const jwtToken = jwtStore.value;
		if (jwtToken == null) {
			goto(plink('/home'));
			return;
		}
		fetchData(jwtToken, parliament).then();
	});

	type MailFieldMeta = {
		title: string;
		description: string;
		category: MailFieldCategory;
	};
	type MailFieldCategory = 'interest' | 'favorite';
	type MailFieldConfig = Record<keyof MailSendInfo, MailFieldMeta>;

	const mailFieldConfig: MailFieldConfig = {
		send_new_vote_results_mails: {
			title: t('user.mailTitle.votes'),
			description: t('user.voteNewByInterest'),
			category: 'interest'
		},
		send_new_vote_result_by_favo_mails: {
			title: t('user.mailTitle.votes'),
			description: t('user.voteNewByFavo'),
			category: 'favorite'
		},
		send_new_delegate_activity_mails: {
			title: t('user.mailTitle.activities'),
			description: t('user.activityNewByFavo'),
			category: 'favorite'
		},
		send_new_ministrial_prop_mails: {
			title: t('user.mailTitle.drafts'),
			description: t('user.draftNewByInterest'),
			category: 'interest'
		},
		send_new_ministrial_prop_by_favo_mails: {
			title: t('user.mailTitle.drafts'),
			description: t('user.draftNewByFavo'),
			category: 'favorite'
		},
		send_new_decree_mails: {
			title: t('user.mailTitle.decrees'),
			description: t('user.decreeNewByTopic'),
			category: 'interest'
		},
		send_new_decree_by_favo_mails: {
			title: t('user.mailTitle.decrees'),
			description: t('user.decreeNewByFavo'),
			category: 'favorite'
		},
		send_new_proposal_mails: {
			title: t('user.mailTitle.proposals'),
			description: t('user.proposalNewByTopic'),
			category: 'interest'
		},
		send_new_proposal_by_favo_mails: {
			title: t('user.mailTitle.proposals'),
			description: t('user.proposalNewByFavo'),
			category: 'favorite'
		}
	};
	const allMailFields: (keyof MailSendInfo)[] = $derived.by(() => {
		switch (parliament) {
			case 'at':
				return [
					'send_new_vote_results_mails',
					'send_new_vote_result_by_favo_mails',
					'send_new_delegate_activity_mails',
					'send_new_ministrial_prop_mails',
					'send_new_ministrial_prop_by_favo_mails',
					'send_new_decree_mails',
					'send_new_decree_by_favo_mails',
					'send_new_proposal_mails',
					'send_new_proposal_by_favo_mails'
				];
			case 'eu':
				return ['send_new_vote_results_mails', 'send_new_proposal_mails'];
		}
	});

	const interestFields = $derived(
		allMailFields.filter((f) => mailFieldConfig[f].category === 'interest')
	);
	const favoriteFields = $derived(
		allMailFields.filter((f) => mailFieldConfig[f].category === 'favorite')
	);
	let allChecked = $derived(!!mailSendInfo && allMailFields.every((f) => mailSendInfo![f]));

	const toggleAll = async (checked: boolean) => {
		if (!mailSendInfo) return;
		for (const field of allMailFields) {
			mailSendInfo[field] = checked;
		}
		await updateMailSendInfo(mailSendInfo);
	};

	const updateThisMailSendInfo = async () => {
		if (!mailSendInfo) {
			return;
		}

		await updateMailSendInfo(mailSendInfo, parliament);
	};

	async function fetchData(jwtToken: string, parliament: Parliament) {
		await userInit(parliament);
		topics = errorToNull(await get_eurovoc_topics(parliament)) ?? [];
		user = getUserFromJwt(jwtToken);
		mailSendInfo = errorToNull(await getMailSendInfo(parliament));
		extendedUser = errorToNull(await getUser());
		favoDelegates = errorToNull(await cachedDelegateFavos(true, parliament));
		favoLegisInits = errorToNull(await cachedLegisInitFavos(true, parliament));

		// get interest topics from api
		const data = await cachedUserTopics(true, parliament);

		if (data) {
			selectedTopics = new SvelteSet<string>(data.map((topic) => topic.id));
		}
	}

	function handleTopicToggle(topic: UniqueTopic) {
		if (selectedTopics.has(topic.id)) {
			selectedTopics.delete(topic.id);
			removeUserTopic({ id: topic.id, topic: '' }, parliament);
		} else {
			selectedTopics.add(topic.id);
			addUserTopic({ id: topic.id, topic: '' }, parliament);
		}
		// Trigger reactivity
		selectedTopics = new SvelteSet(selectedTopics);
	}

	async function handleLogout() {
		jwtStore.value = null;
		gotoHistory('/home');
	}

	let confirmDelete = $state(false);
	let deleting = $state(false);
	let deleteFailed = $state(false);

	async function handleDeleteAccount() {
		deleting = true;
		deleteFailed = isHasError(await delete_account());
		deleting = false;
		if (deleteFailed) return;
		confirmDelete = false;
		jwtStore.value = null;
		gotoHistory('/home');
	}

	async function toggleEmailAnonymization() {
		const result = await anonymize_email();

		if (result && !isHasError(result) && result.access_token) {
			jwtStore.value = result.access_token;
			user = getUserFromJwt(result.access_token);
		}

		extendedUser = errorToNull(await getUser());
	}

	function resetEmailDialog() {
		showChangeEmail = false;
		newEmail = '';
		otp = '';
		otpStep = false;
		error = '';
		success = '';
		sent = false;
	}

	async function changeEmail() {
		if (!newEmail) return;

		error = '';
		success = '';
		sent = false;

		try {
			const result = await change_email(newEmail);

			if (isHasError(result)) {
				if (result.error.includes('fehlt')) {
					error = t('user.emailMissing');
				} else if (result.error.includes('Fehlerhafte')) {
					error = t('user.emailInvalid');
				} else {
					error = t('user.serverError');
				}
			} else {
				if (!result.requires_otp) {
					if (result.access_token) {
						jwtStore.value = result.access_token;
						user = getUserFromJwt(result.access_token);
					}
					extendedUser = errorToNull(await getUser());
					success = t('user.emailChanged');
					setTimeout(() => {
						resetEmailDialog();
					}, 2500);
					finished = true;
					sent = true;
					return;
				}
				// Success - OTP sent
				otpStep = true;
				sent = true;
				success = t('user.otpSent');
			}
		} catch (e) {
			error = t('user.serverError');
			console.error('Email change error:', e);
		}
	}

	async function verifyOtp() {
		if (!otp || !newEmail) return;

		error = '';
		success = '';

		try {
			const result = await verify_email_change(newEmail, otp);

			if (isHasError(result)) {
				error = t('user.serverErrorShort');
				return;
			}

			if (result.access_token) {
				jwtStore.value = result.access_token;
				user = getUserFromJwt(result.access_token);
			}

			extendedUser = errorToNull(await getUser());

			success = t('user.emailChanged');
			finished = true;

			setTimeout(() => {
				resetEmailDialog();
			}, 2500);
		} catch (e) {
			error = t('user.serverErrorShort');
			console.error(e);
		}
	}
</script>

<svelte:head>
	<title>{t('user.meta.title')}</title>
	<meta name="description" content={t('user.meta.description')} />
</svelte:head>

<Container>
	{#if extendedUser}
		<!-- Header Section -->
		<h1 class="px-1 pt-2 text-3xl font-bold sm:p-0 sm:text-4xl">{t('user.title')}</h1>
		<span class="mb-2 ml-1 block text-base text-gray-800 sm:mt-1 sm:ml-0 dark:text-gray-300">
			{t('user.subtitle')}
		</span>

		<div class="mt-5 flex flex-col gap-4">
			<!-- User Info Card -->
			<div class="w-full rounded-xl bg-primary-300 p-4 dark:bg-primary-500">
				<div class="flex flex-col gap-3">
					<!-- OBERE ZEILE -->
					<div class="flex flex-wrap items-center justify-between gap-3">
						<div class="flex flex-wrap items-center gap-3">
							<h2 class="text-xl font-bold text-gray-900 dark:text-gray-50">
								{t('user.userInfo')}
							</h2>
							<div class="flex items-center gap-2 text-base text-gray-800 dark:text-gray-200">
								<span class="font-medium">{t('user.email')}</span>
								{#if extendedUser?.is_email_hashed}
									<span class="font-serif">{t('user.anonymized')}</span>
									{#if user}
										<span class="text-sm text-gray-600 dark:text-gray-400"
											>...{user.sub.slice(36, 60)}...</span
										>
									{/if}
								{:else if user}
									<span>{user.sub}</span>
								{/if}
							</div>
						</div>

						<div class="flex gap-2">
							<SButton
								class="bg-secondary-500 text-white hover:bg-secondary-600"
								onclick={handleLogout}
							>
								{t('user.logout')}
							</SButton>
							{#if !extendedUser?.is_email_hashed}
								<SButton
									class="bg-primary-400 text-black hover:bg-primary-500"
									onclick={toggleEmailAnonymization}
								>
									{t('user.anonymize')}
								</SButton>
							{/if}
							<SButton
								class="bg-tertiary-500 text-black hover:bg-tertiary-600"
								onclick={() => (showChangeEmail = !showChangeEmail)}
							>
								{t('user.changeEmail')}
							</SButton>
						</div>
					</div>
					<!-- ENDE obere Zeile -->
					{#if showChangeEmail}
						<div class="flex items-end justify-end gap-4 border-t pt-3">
							{#if !finished}
								<!-- EMAIL -->
								<div class="flex flex-col items-end">
									<label for="email" class="text-l font-medium text-gray-700">
										{#if extendedUser?.is_email_hashed}
											<span class="ml-1 text-sm text-gray-600 dark:text-gray-400"
												>{t('user.deAnonymize')}</span
											>
										{/if}
										{t('user.newEmail')}
									</label>
									<input
										id="email"
										type="email"
										placeholder="dergertrud@gmail.com"
										class="w-48 rounded-lg border px-3 py-2 text-right text-sm dark:bg-gray-800"
										bind:value={newEmail}
									/>
								</div>

								<!-- OTP -->
								{#if otpStep}
									<div class="flex flex-col items-end">
										<label for="otp" class="text-l font-medium text-gray-700">
											{t('user.otp')}
										</label>
										<input
											id="otp"
											type="text"
											placeholder="MAS DS5 4DA"
											class="w-48 rounded-lg border px-3 py-2 text-right text-sm dark:bg-gray-800"
											bind:value={otp}
										/>
									</div>
								{/if}

								<!-- BUTTONS -->
								<div class="flex items-end gap-2">
									{#if !otpStep}
										<SButton class="bg-secondary-500 text-white" onclick={changeEmail}>
											{t('user.next')}
										</SButton>
									{:else}
										<SButton class="bg-secondary-500 text-white" onclick={verifyOtp}>
											{t('user.save')}
										</SButton>
									{/if}

									<SButton
										class="bg-gray-300"
										onclick={() => {
											showChangeEmail = false;
											newEmail = '';
											otp = '';
											otpStep = false;
											error = '';
											success = '';
										}}
									>
										{t('user.cancel')}
									</SButton>
								</div>
							{/if}
						</div>

						<!-- Success and Error Messages -->
						{#if sent && success}
							<div
								class="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700"
							>
								{success}
							</div>
						{/if}

						{#if error}
							<p class="text-sm text-red-500">{error}</p>
						{/if}
					{/if}
				</div>
			</div>
			<!-- MCP Access Card -->
			<McpTokenCard />

			<div class="mt-1 mb-2 flex w-full gap-1 rounded-xl bg-primary-300 p-1 dark:bg-surface-600">
				<button
					class="flex-1 rounded-lg px-4 py-2.5 text-sm font-medium {parliament === 'at'
						? 'bg-primary-600 text-white'
						: 'text-gray-700 hover:bg-primary-400 dark:text-gray-300 dark:hover:bg-primary-500'}"
					onclick={() => {
						if (parliament == 'at') return;
						favoDelegates = null;
						favoLegisInits = null;
						return (parliament = 'at');
					}}
				>
					{t('user.parliament.at')}
				</button>
				<button
					class="flex-1 rounded-lg px-4 py-2.5 text-sm font-medium {parliament === 'eu'
						? 'bg-primary-600 text-white'
						: 'text-gray-700 hover:bg-primary-400 dark:text-gray-400 dark:hover:bg-primary-500'}"
					onclick={() => {
						if (parliament == 'eu') return;
						favoDelegates = null;
						favoLegisInits = null;
						return (parliament = 'eu');
					}}
				>
					EU
				</button>
			</div>
			<!-- Email Notifications Card -->
			<div class="w-full rounded-xl bg-primary-300 p-4 dark:bg-primary-500">
				<div class="flex items-center justify-between">
					<h2 class="text-xl font-bold text-gray-900 dark:text-gray-50">
						{t('user.notifications')}
					</h2>

					{#if !extendedUser?.is_email_hashed}
						<div class="flex items-center gap-2">
							<p class="text-sm">{t('user.all')}</p>
							<Switch.Root
								checked={allChecked}
								onCheckedChange={toggleAll}
								class="peer inline-flex h-[24px] w-[44px] shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-white focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-secondary-500 data-[state=unchecked]:bg-gray-300"
							>
								<Switch.Thumb
									class="pointer-events-none block h-5 w-5 rounded-full bg-white shadow-lg ring-0 transition-transform data-[state=checked]:translate-x-5 data-[state=unchecked]:translate-x-0"
								/>
							</Switch.Root>
						</div>
					{/if}
				</div>

				{#if !extendedUser?.is_email_hashed}
					{#if mailSendInfo}
						{#if interestFields.length > 0}
							<div>
								<p class="text-sm font-semibold text-gray-600 dark:text-gray-300">
									{t('user.byInterests')}
								</p>
								<div class="mt-2 flex flex-wrap gap-2">
									{#each interestFields as field (field)}
										<MailTopicCard
											title={mailFieldConfig[field].title}
											description={mailFieldConfig[field].description}
											bind:checked={mailSendInfo[field]}
											onchange={updateThisMailSendInfo}
										/>
									{/each}
								</div>
							</div>
						{/if}

						{#if favoriteFields.length > 0}
							<div>
								<p class="mt-3 text-sm font-semibold text-gray-600 dark:text-gray-300">
									{t('user.byFavos')}
								</p>
								<div class="mt-2 flex flex-wrap gap-2">
									{#each favoriteFields as field (field)}
										<MailTopicCard
											title={mailFieldConfig[field].title}
											description={mailFieldConfig[field].description}
											bind:checked={mailSendInfo[field]}
											onchange={updateThisMailSendInfo}
										/>
									{/each}
								</div>
							</div>
						{/if}
					{/if}
				{:else}
					<p class="mt-3 text-gray-600 dark:text-gray-300">
						{t('user.notAvailableAnonymized')}
					</p>
				{/if}
			</div>

			<!-- Interest Topics Card -->
			<div class="w-full rounded-xl bg-primary-300 p-4 dark:bg-primary-500">
				<div class="flex flex-wrap items-center justify-between gap-2">
					<h2 class="text-xl font-bold text-gray-900 dark:text-gray-50">
						{t('user.chooseInterests')}
					</h2>
					{#if selectedTopics.size > 0}
						<span
							class="rounded-full bg-secondary-500 px-2.5 py-0.5 text-sm font-semibold text-white"
						>
							{t('user.selectedCount', { count: selectedTopics.size })}
						</span>
					{/if}
				</div>

				<!-- Inline search with dropdown (like MultiValuesFilter) -->
				<!-- svelte-ignore a11y_no_static_element_interactions -->
				<div class="relative mt-3" bind:this={searchWrapper} onfocusout={handleFocusOut}>
					<SearchBar
						bind:searchValue={topicSearchValue}
						placeholder={t('user.searchTopics')}
						name="topic-search"
						onfocus={() => (isSearchPopupOpen = true)}
						oninput={() => (isSearchPopupOpen = true)}
					/>
					{#if isSearchPopupOpen}
						<div
							class="absolute top-full left-0 z-[1000] mt-1.5 w-full rounded-xl border border-gray-300 bg-surface-50 shadow-lg dark:bg-surface-600"
							onmousedown={(e) => e.preventDefault()}
						>
							<div class="flex max-h-72 flex-col gap-1 overflow-y-auto px-3 py-2">
								{#if filteredTopics.length === 0}
									<p class="py-2 text-center text-sm text-gray-500 dark:text-gray-400">
										{t('user.noTopicsFound')}
									</p>
								{:else}
									<!-- Selected topics first -->
									{#each selectedFilteredTopics as topic (topic.id)}
										<button
											class="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-primary-100 dark:hover:bg-primary-700"
											onclick={() => handleTopicToggle(topic)}
										>
											<div class="min-h-4 min-w-4 rounded-md bg-secondary-500"></div>
											<span class="text-left text-sm font-semibold text-gray-800 dark:text-gray-200"
												>{topic.topic}</span
											>
										</button>
									{/each}
									<!-- Unselected topics -->
									{#each unselectedFilteredTopics as topic (topic.id)}
										<button
											class="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-primary-100 dark:hover:bg-primary-700"
											onclick={() => handleTopicToggle(topic)}
										>
											<div
												class="min-h-4 min-w-4 rounded-md border-[2px] border-secondary-500"
											></div>
											<span class="text-left text-sm text-gray-800 dark:text-gray-300"
												>{topic.topic}</span
											>
										</button>
									{/each}
								{/if}
							</div>
						</div>
					{/if}
				</div>

				<div class="mt-4">
					{#if topics.length > 0}
						<SelectableTopics bind:selectedTopics {topics} />
					{/if}
				</div>
			</div>

			<!-- Favorite Delegates Card -->
			<div class="w-full rounded-xl bg-primary-300 p-4 dark:bg-primary-500">
				<h2 class="text-xl font-bold text-gray-900 dark:text-gray-50">
					{t('user.favoritePersons')}
				</h2>
				<div class="mt-3 flex flex-wrap gap-3">
					{#if favoDelegates}
						{#if favoDelegates.size == 0}
							<p class="text-gray-600 dark:text-gray-300">
								{t('user.noFavoritePersons')}
							</p>
						{:else}
							{#each favoDelegates as favoDelegateId (favoDelegateId[0])}
								{#await delegate_by_id(favoDelegateId[0], fetch, parliament)}
									<ExpandablePlaceholder class="!w-80" />
								{:then maybeDelegate}
									{#if !isHasError(maybeDelegate)}
										<DelegateUserCard
											delegate={maybeDelegate}
											currentNotifyInfoDays={favoDelegateId[1].user_info_days}
										/>
									{/if}
								{/await}
							{/each}
						{/if}
					{:else}
						<ExpandablePlaceholder />
					{/if}
				</div>
			</div>

			<!-- Favorite Votes Card -->
			<h2 class="text-xl font-bold text-gray-900 dark:text-gray-50">{t('user.favoriteVotes')}</h2>
			<div class="flex flex-wrap gap-3">
				{#if favoLegisInits}
					{#if favoLegisInits.size == 0}
						<p class="text-gray-600 dark:text-gray-300">
							{t('user.noFavoriteVotes')}
						</p>
					{:else}
						{#each favoLegisInits as favoLegisInitId (favoLegisInitId)}
							{#await vote_result_by_id(favoLegisInitId.toString(), fetch, parliament)}
								<ExpandablePlaceholder class="w-80!" />
							{:then voteResult}
								{#if !isHasError(voteResult)}
									<VoteResultExpandableBar {voteResult} class="mt-1!" />
								{/if}
							{/await}
						{/each}
					{/if}
				{:else}
					<ExpandablePlaceholder />
				{/if}
			</div>

			<!-- Favorite gov proposals Card -->
			<!-- <h2 class="text-xl font-bold text-gray-900 dark:text-gray-50">Favorisierte Ministerialentwürfe</h2>
			<div class="flex flex-wrap gap-3">
				{#if favoLegisInits}
					{#if favoLegisInits.size == 0}
						<p class="text-gray-600 dark:text-gray-300">
							Keine favorisierten Abstimmungen vorhanden.
						</p>
					{:else}
						{#each favoLegisInits as favoLegisInitId}
							{#await vote_result_by_id(favoLegisInitId.toString())}
								<ExpandablePlaceholder class="!w-80" />
							{:then voteResult}
								{#if !isHasError(voteResult)}
									<VoteResultExpandableBar {voteResult} class="mt-1!" />
								{/if}
							{/await}
						{/each}
					{/if}
				{:else}
					<ExpandablePlaceholder />
				{/if}
			</div> -->

			<!-- Danger Zone Card -->
			<div
				class="mt-7 w-full rounded-xl border border-red-300 bg-red-50 p-4 dark:border-red-500 dark:bg-red-900/20"
			>
				<h2 class="text-xl font-bold text-red-700 dark:text-red-400">{t('user.dangerZone')}</h2>
				<p class="mt-1 text-sm text-gray-600 dark:text-gray-300">
					{t('user.dangerText')}
				</p>
				<div class="mt-3">
					<SButton
						class="bg-red-500 text-white hover:bg-red-600"
						onclick={() => {
							deleteFailed = false;
							confirmDelete = true;
						}}
					>
						{t('user.deleteAccount')}
					</SButton>
				</div>
			</div>
		</div>
	{/if}
</Container>

<AlertDialog.Root bind:open={confirmDelete}>
	<AlertDialog.Portal>
		<AlertDialog.Overlay class="fixed inset-0 z-70 bg-black/80" />
		<AlertDialog.Content
			class="fixed top-[50%] left-[50%] z-70 w-[94vw] max-w-md translate-x-[-50%] translate-y-[-50%] rounded-xl bg-tertiary-200 p-6 text-black outline-none dark:bg-surface-600 dark:text-white"
		>
			<AlertDialog.Title class="text-xl font-bold">{t('user.deleteConfirm')}</AlertDialog.Title>
			<AlertDialog.Description class="mt-2">{t('user.dangerText')}</AlertDialog.Description>
			{#if deleteFailed}
				<p class="mt-3 text-sm font-semibold text-red-700 dark:text-red-400" role="alert">
					{t('user.deleteFailed')}
				</p>
			{/if}
			<div class="mt-6 flex flex-wrap justify-end gap-2">
				<SButton
					class="bg-gray-300 text-black"
					disabled={deleting}
					onclick={() => (confirmDelete = false)}
				>
					{t('user.cancel')}
				</SButton>
				<SButton
					class="bg-red-500 text-white hover:bg-red-600"
					disabled={deleting}
					onclick={handleDeleteAccount}
				>
					{t('user.deleteForever')}
				</SButton>
			</div>
		</AlertDialog.Content>
	</AlertDialog.Portal>
</AlertDialog.Root>
