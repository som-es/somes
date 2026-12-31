<script lang="ts">
	import Container from '$lib/components/Layout/Container.svelte';
	import { Switch } from 'bits-ui';
	import { onMount } from 'svelte';

	const OPT_OUT_KEY = 'umami.disabled';
	let statisticsEnabled = $state(true);

	onMount(() => {
		statisticsEnabled = !localStorage.getItem(OPT_OUT_KEY);
	});

	function toggleStatistics(enabled: boolean) {
		if (enabled) localStorage.removeItem(OPT_OUT_KEY);
		else localStorage.setItem(OPT_OUT_KEY, '1');
	}
</script>

<svelte:head>
	<title>Datenschutzerklärung</title>
	<meta
		name="description"
		content="Datenschutzerklärung von somes.at: welche Daten wir verarbeiten, wenn Sie die Webseite besuchen, ein Konto anlegen oder Abgeordneten Fragen stellen."
	/>
</svelte:head>

<Container>
	<!-- Main Content Card -->
	<div
		class="mt-6 rounded-3xl border border-surface-200 bg-surface-50 p-6 shadow-sm md:p-10 dark:border-surface-700 dark:bg-surface-800"
	>
		<!-- Header -->
		<div class="mb-8 border-b border-surface-200 pb-6 dark:border-surface-700">
			<h1
				class="font-heading text-3xl font-bold text-primary-900 md:text-4xl dark:text-primary-100"
			>
				Datenschutzerklärung
			</h1>
		</div>

		<div class="space-y-8 leading-relaxed text-surface-700 dark:text-surface-300">
			<!-- Intro -->
			<section>
				<p>
					In folgender Datenschutzerklärung informieren wir Sie über die wichtigsten Aspekte der
					Datenverarbeitung im Rahmen unserer Webseite. Wir erheben und verarbeiten personenbezogene
					Daten nur auf Grundlage der gesetzlichen Bestimmungen (Datenschutzgrundverordnung,
					Telekommunikationsgesetz 2021).
				</p>
			</section>

			<!-- Sections -->
			<section>
				<h2 class="mb-3 text-xl font-bold text-primary-800 dark:text-primary-200">
					Zugriff auf unsere Webseite
				</h2>
				<p>
					Wenn Sie unsere Webseite aufrufen, speichert unser Server in Protokolldateien Ihre
					IP-Adresse, den Zeitpunkt des Zugriffs, die aufgerufene Adresse, die zuvor besuchte Seite
					und Angaben zu Ihrem Browser. Das ist für den sicheren Betrieb der Webseite notwendig und
					beruht auf unserem berechtigten Interesse (Art 6 Abs 1 lit f DSGVO). Die Protokolldateien
					werden nach rund drei Monaten automatisch gelöscht. Der Server wird bei easyname in
					Österreich betrieben. Dort speichern wir auch die Daten Ihres Nutzerkontos und die
					Besuchsstatistik.
				</p>
			</section>

			<section>
				<h2 class="mb-3 text-xl font-bold text-primary-800 dark:text-primary-200">
					Besuchsstatistik
				</h2>
				<p>
					Um zu verstehen, welche Bereiche genutzt werden, führen wir eine einfache Besuchsstatistik
					mit der Open-Source-Software Umami. Sie läuft auf unserem eigenen Server
					(analytics.somes.at). Die Daten werden nicht an Dritte weitergegeben und nicht für Werbung
					verwendet.
				</p>
				<p class="mt-4">
					Erfasst werden die aufgerufene Seite, die zuvor besuchte Seite, Browser, Betriebssystem,
					Gerätetyp, Bildschirmgröße, Sprache und der aus der IP-Adresse abgeleitete ungefähre
					Standort. Umami setzt keine Cookies und speichert Ihre IP-Adresse nicht. Damit mehrere
					Aufrufe zu einem Besuch zusammengefasst werden können, wird aus IP-Adresse und
					Browserangaben ein Prüfwert (Hash) gebildet, aus dem sich die IP-Adresse nicht ablesen
					lässt.
				</p>
				<p class="mt-4">
					Rechtsgrundlage ist unser berechtigtes Interesse an der Verbesserung unseres Angebots (Art
					6 Abs 1 lit f DSGVO). Sie können der Erfassung jederzeit widersprechen, indem Sie sie hier
					ausschalten. Das gilt für den Browser, den Sie gerade verwenden.
				</p>
				<div class="mt-4 flex items-center gap-3">
					<Switch.Root
						id="statistics"
						bind:checked={statisticsEnabled}
						onCheckedChange={toggleStatistics}
						class="inline-flex h-[24px] w-[44px] shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus-visible:ring-2 focus-visible:outline-none data-[state=checked]:bg-secondary-500 data-[state=unchecked]:bg-gray-400"
					>
						<Switch.Thumb
							class="pointer-events-none block h-5 w-5 rounded-full bg-white shadow-lg transition-transform data-[state=checked]:translate-x-5 data-[state=unchecked]:translate-x-0"
						/>
					</Switch.Root>
					<label for="statistics" class="cursor-pointer font-bold">
						Besuchsstatistik {statisticsEnabled ? 'eingeschaltet' : 'ausgeschaltet'}
					</label>
				</div>
			</section>

			<section>
				<h2 class="mb-3 text-xl font-bold text-primary-800 dark:text-primary-200">Nutzerkonto</h2>
				<p>
					Ein Konto ist freiwillig. Dafür speichern wir Ihre E-Mail-Adresse sowie die Angaben, die
					Sie selbst machen: ausgewählte Themen, gemerkte Abgeordnete und Abstimmungen, Ihre
					Einschätzungen zu Ministerialentwürfen und Ihre Einstellungen für Benachrichtigungen. Auf
					Wunsch speichern wir Ihre E-Mail-Adresse nur als Prüfwert (Hash). Wir verarbeiten diese
					Daten, um Ihnen das Konto und seine Funktionen bereitzustellen (Art 6 Abs 1 lit b DSGVO).
				</p>
				<p class="mt-4">
					Zur Anmeldung senden wir Ihnen ein Einmalpasswort per E-Mail. Alternativ können Sie sich
					mit Google anmelden. Dabei werden Sie zu Google weitergeleitet, und wir erhalten von
					Google Ihre E-Mail-Adresse. Für die Verarbeitung durch Google gilt dessen
					Datenschutzerklärung.
				</p>
				<p class="mt-4">
					Sie können Ihr Konto jederzeit in Ihrem Profil löschen. Dabei werden auch die damit
					verknüpften Daten gelöscht, einschließlich Ihrer Fragen an Abgeordnete.
				</p>
			</section>

			<section>
				<h2 class="mb-3 text-xl font-bold text-primary-800 dark:text-primary-200">
					Benachrichtigungen
				</h2>
				<p>
					Wenn Sie ein Konto haben, können wir Sie per E-Mail oder in der App über neue
					Abstimmungen, Entwürfe, Verordnungen und Aktivitäten von Abgeordneten informieren. Welche
					Benachrichtigungen Sie erhalten, stellen Sie in Ihrem Profil ein.
				</p>
				<p class="mt-4">
					Für Benachrichtigungen in der App speichern wir eine Gerätekennung (Push-Token). Der
					Versand erfolgt über den Dienst Expo (USA) und die Benachrichtigungsdienste von Apple bzw.
					Google, die dafür die Kennung und den Inhalt der Benachrichtigung erhalten.
				</p>
			</section>

			<section>
				<h2 class="mb-3 text-xl font-bold text-primary-800 dark:text-primary-200">
					Inhalte vom Europäischen Parlament
				</h2>
				<p>
					Fotos von EU-Abgeordneten werden direkt von der Webseite des Europäischen Parlaments
					(europarl.europa.eu) geladen. Dabei wird Ihre IP-Adresse dorthin übertragen.
				</p>
			</section>

			<section>
				<h2 class="mb-3 text-xl font-bold text-primary-800 dark:text-primary-200">
					Kontakt mit uns
				</h2>
				<p>
					Wenn Sie uns per E-Mail kontaktieren, dann werden die von Ihnen an uns übermittelten Daten
					zwecks Bearbeitung Ihrer Anfrage oder für den Fall von weiteren Anschlussfragen für sechs
					Monate bei uns gespeichert. Es erfolgt, ohne Ihre Einwilligung, keine Weitergabe Ihrer
					übermittelten Daten.
				</p>
			</section>

			<section>
				<h2 class="mb-3 text-xl font-bold text-primary-800 dark:text-primary-200">
					Fragesystem an Abgeordnete
				</h2>
				<p>
					Über unser Fragesystem können angemeldete Nutzer:innen Fragen an Abgeordnete stellen.
					Diese Fragen können mit dem jeweiligen somes-Nutzeraccount verknüpft werden, um Missbrauch
					zu verhindern. Die Verknüpfung ist ausschließlich für uns einsehbar – für andere
					Nutzer:innen erscheint die Frage anonym. Nach der redaktionellen Prüfung wird die Frage
					per E-Mail an die betreffende Person bzw. den Parteiklub weitergeleitet.
				</p>
			</section>

			<section>
				<h2 class="mb-3 text-xl font-bold text-primary-800 dark:text-primary-200">
					Cookies und lokaler Speicher
				</h2>
				<p class="mb-3">
					Wir verwenden ausschließlich technisch notwendige Cookies. Sie werden nicht für Tracking-
					oder Marketingzwecke verwendet und nach spätestens einem Jahr gelöscht.
				</p>
				<ul class="list-disc space-y-1 pl-5 marker:text-secondary-500">
					<li>
						<span class="font-bold">theme:</span> merkt sich den Dunkel- oder Hellmodus, damit die Seite
						beim Laden nicht flackert.
					</li>
					<li><span class="font-bold">locale:</span> merkt sich die von Ihnen gewählte Sprache.</li>
				</ul>
				<p class="mt-4">
					Außerdem speichert die Webseite Daten im lokalen Speicher Ihres Browsers: Ihre Anmeldung,
					Ihre Einstellungen und Filter sowie zwischengespeicherte Parlamentsdaten, damit Seiten
					schneller laden. Sie können diese Daten jederzeit in Ihrem Browser löschen.
				</p>
			</section>

			<section>
				<h2 class="mb-3 text-xl font-bold text-primary-800 dark:text-primary-200">
					Ihre Rechte als Betroffener
				</h2>
				<p class="mb-3">
					Sie als Betroffener haben bezüglich Ihrer Daten, welche bei uns gespeichert sind
					grundsätzlich ein Recht auf:
				</p>
				<ul class="list-disc space-y-1 pl-5 marker:text-secondary-500">
					<li>Auskunft</li>
					<li>Löschung der Daten</li>
					<li>Berichtigung der Daten</li>
					<li>Übertragbarkeit der Daten</li>
					<li>Widerruf und Widerspruch zur Datenverarbeitung</li>
					<li>Einschränkung</li>
				</ul>
				<p class="mt-4">
					Wenn Sie vermuten, dass im Zuge der Verarbeitung Ihrer Daten Verstöße gegen das
					Datenschutzrecht passiert sind, so haben Sie die Möglichkeit sich bei uns (<a
						href="mailto:kontakt@somes.at"
						class="text-primary-600 underline decoration-primary-300 underline-offset-2 hover:text-primary-500"
						>kontakt@somes.at</a
					>) oder der Datenschutzbehörde zu beschweren.
				</p>
			</section>

			<!-- Contact Box -->
			<section
				class="rounded-xl border border-primary-200 bg-primary-100/50 p-6 dark:border-primary-800/50 dark:bg-primary-900/30"
			>
				<h2 class="mb-4 text-lg font-bold text-primary-900 dark:text-primary-100">
					Sie erreichen uns unter folgenden Kontaktdaten:
				</h2>

				<div class="grid gap-4 lg:grid-cols-[2fr_1fr_1fr]">
					<div>
						<span class="block text-xs font-bold tracking-wider text-primary-500 uppercase"
							>Webseitenbetreiber</span
						>
						<span class="font-medium">somes - Verein für Demokratie und politische Transparenz</span
						>
					</div>
					<div>
						<span class="block text-xs font-bold tracking-wider text-primary-500 uppercase"
							>Email</span
						>
						<a
							href="mailto:kontakt@somes.at"
							class="font-medium transition-colors hover:text-primary-600">kontakt@somes.at</a
						>
					</div>
					<div>
						<span class="block text-xs font-bold tracking-wider text-primary-500 uppercase"
							>Telefon</span
						>
						<a
							href="tel:+4367764049982"
							class="font-medium transition-colors hover:text-primary-600">+43 677 64049982</a
						>
					</div>
				</div>
			</section>

			<!-- Footer Credits -->
			<div
				class="mt-8 border-t border-surface-200 pt-6 text-xs text-surface-500 dark:border-surface-700 dark:text-surface-300"
			>
				<span>Rechtstext von Quelle: </span>
				<a
					href="https://rechtstexte-generator.at/dsgvo-datenschutz-generator"
					target="_blank"
					rel="noopener noreferrer"
					class="underline hover:text-primary-600">Datenschutz Generator</a
				>
				in Kooperation mit
				<b
					><a
						href="https://rechtsanwaltwien.com/baurecht"
						target="_blank"
						rel="noopener noreferrer"
						class="underline hover:text-primary-600">Anwalt Baurecht</a
					></b
				>
			</div>
		</div>
	</div>
</Container>
