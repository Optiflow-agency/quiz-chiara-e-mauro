import type { FeedbackCatalogue } from '$lib/feedback/types';

/**
 * The post-event feedback questionnaire (Italian). Anonymous: no name, email or account.
 * Bump `version` on any change to the questions, so stored responses can be told apart.
 */
export const feedback: FeedbackCatalogue = {
	version: '1.0.0',
	event: 'h-farm-2026-11-21',
	sections: [
		{ id: 'section-event', before: 'd1', title: 'L’evento' },
		{ id: 'section-after', before: 'd5', title: 'Dopo l’evento' },
		{ id: 'section-next', before: 'd13', title: 'E adesso?', accent: 'adesso?' },
		{ id: 'section-last', before: 'd16', title: 'Due ultime cose', accent: 'cose' }
	],
	questions: [
		{
			id: 'd1',
			code: 'D1',
			type: 'scale',
			label: 'Da 1 a 5, quanto ti è piaciuto l’evento nel complesso?',
			min: 1,
			max: 5,
			minLabel: 'Per niente',
			maxLabel: 'Moltissimo'
		},
		{
			id: 'd2',
			code: 'D2',
			type: 'grid',
			label: 'Quanto ti sono stati utili questi momenti?',
			note: 'Un voto per ogni momento, da 1 (per niente) a 5 (moltissimo).',
			min: 1,
			max: 5,
			minLabel: 'Per niente',
			maxLabel: 'Moltissimo',
			skip: { value: 'nr', label: 'Non ricordo' },
			rows: [
				{ id: 'apertura', label: 'L’apertura «Che nave hai?», con i dati sulla sala' },
				{
					id: 'chiara_soldi',
					label:
						'Chiara: la gestione dei soldi ogni mese (piramide, conti, routine dello stipendio)'
				},
				{ id: 'mauro_mercati', label: 'Mauro: il momento economico e i mercati' },
				{ id: 'mauro_pensione', label: 'Mauro: investimenti e pensione' },
				{ id: 'mauro_successione', label: 'Mauro: successione ed eredità' },
				{ id: 'domande', label: 'Le domande del pubblico' }
			]
		},
		{
			id: 'd3',
			code: 'D3',
			type: 'text',
			label: 'Qual è la cosa più utile che ti sei portato/a a casa?',
			maxLength: 1000
		},
		{
			id: 'd4',
			code: 'D4',
			type: 'single',
			label: 'Il livello dei contenuti per te era:',
			options: [
				{ value: 'troppo_semplice', label: 'Troppo semplice, sapevo già quasi tutto' },
				{ value: 'giusto', label: 'Giusto' },
				{ value: 'tecnico_a_tratti', label: 'Troppo tecnico in alcuni momenti' },
				{ value: 'tecnico', label: 'Troppo tecnico in generale' }
			]
		},
		{
			id: 'd5',
			code: 'D5',
			type: 'single',
			label: 'Dall’evento a oggi, hai già messo in pratica qualcosa?',
			options: [
				{
					value: 'si',
					label:
						'Sì (per esempio ho diviso i conti, impostato il bonifico automatico, fatto il budget)'
				},
				{ value: 'non_ancora', label: 'Non ancora, ma ho in mente di farlo' },
				{ value: 'no', label: 'No' }
			]
		},
		{
			id: 'd5_1',
			code: 'D5.1',
			type: 'text',
			label: 'Cosa hai fatto?',
			maxLength: 500,
			show: { q: 'd5', in: ['si'] }
		},
		{
			id: 'd6',
			code: 'D6',
			type: 'grid',
			label: 'Come valuti questi aspetti?',
			note: 'Un voto per ogni aspetto, da 1 (pessimo) a 5 (ottimo).',
			min: 1,
			max: 5,
			minLabel: 'Pessimo',
			maxLabel: 'Ottimo',
			rows: [
				{ id: 'accoglienza', label: 'Accoglienza e check-in' },
				{ id: 'location', label: 'La location' },
				{ id: 'ritmo', label: 'Durata e ritmo del pomeriggio' },
				{ id: 'audio_slide', label: 'Audio e leggibilità delle slide' },
				{ id: 'aperitivo', label: 'L’aperitivo' }
			]
		},
		{
			id: 'd7',
			code: 'D7',
			type: 'scale',
			label:
				'Nei giorni prima ti abbiamo mandato guide e messaggi nella community WhatsApp. Quanto ti sono stati utili?',
			min: 1,
			max: 5,
			minLabel: 'Per niente',
			maxLabel: 'Moltissimo',
			skip: { value: 'non_letti', label: 'Non li ho letti' }
		},
		{
			id: 'd8',
			code: 'D8',
			type: 'single',
			label: 'Hai ricevuto la tua mappa patrimoniale?',
			options: [
				{ value: 'si', label: 'Sì' },
				{ value: 'no_non_compilato', label: 'No, non avevo compilato il questionario' },
				{ value: 'no_compilato', label: 'No, anche se avevo compilato il questionario' }
			]
		},
		{
			id: 'd8_msg',
			code: 'D8 · messaggio',
			type: 'message',
			label: 'Scrivici e te la mandiamo.',
			// PLACEHOLDER: the contact for a missing map is to be confirmed by Mauro and Chiara.
			note: 'Ci dispiace che non ti sia arrivata. Scrivici dalla pagina contatti e te la mandiamo.',
			link: { label: 'Vai alla pagina contatti', href: 'https://mauroschileo.it/contatti/' },
			show: { q: 'd8', in: ['no_compilato'] }
		},
		{
			id: 'd9',
			code: 'D9',
			type: 'scale',
			label: 'Quanto ti è stata utile?',
			min: 1,
			max: 5,
			minLabel: 'Per niente',
			maxLabel: 'Moltissimo',
			show: { q: 'd8', in: ['si'] }
		},
		{
			id: 'd9_1',
			code: 'D9.1',
			type: 'text',
			label: 'Cosa avresti voluto trovarci in più?',
			note: 'Facoltativa.',
			maxLength: 1000,
			show: { q: 'd8', in: ['si'] }
		},
		{
			id: 'd10',
			code: 'D10',
			type: 'single',
			label:
				'A fine evento si poteva richiedere una chiamata conoscitiva con una persona del nostro team. Tu cosa hai fatto?',
			options: [
				{ value: 'richiesta', label: 'L’ho richiesta' },
				{ value: 'non_riuscito', label: 'Volevo richiederla, ma non ci sono riuscito/a' },
				{ value: 'scelto_no', label: 'Ho scelto di non richiederla' },
				{ value: 'non_sapevo', label: 'Non sapevo che si potesse fare' }
			]
		},
		{
			id: 'd10_1',
			code: 'D10.1',
			type: 'single',
			label: 'Cosa è andato storto?',
			options: [
				{ value: 'coda', label: 'C’era troppa coda al desk' },
				{ value: 'qr', label: 'Il QR non funzionava' },
				{ value: 'non_capito', label: 'Non ho capito come fare' },
				{ value: 'andato_via', label: 'Sono dovuto/a andare via prima' },
				{ value: 'altro', label: 'Altro', other: true }
			],
			show: { q: 'd10', in: ['non_riuscito'] }
		},
		{
			id: 'd11',
			code: 'D11',
			type: 'single',
			label: 'Ti abbiamo già ricontattato/a?',
			options: [
				{ value: 'chiamata_fatta', label: 'Sì, e abbiamo fatto la chiamata' },
				{ value: 'non_fissata', label: 'Sì, ma non abbiamo ancora fissato' },
				{ value: 'non_ancora', label: 'Non ancora' }
			],
			show: { q: 'd10', in: ['richiesta'] }
		},
		{
			id: 'd11_1',
			code: 'D11.1',
			type: 'scale',
			label: 'Com’è andata la chiamata?',
			min: 1,
			max: 5,
			minLabel: 'Male',
			maxLabel: 'Benissimo',
			show: { q: 'd11', in: ['chiamata_fatta'] }
		},
		{
			id: 'd11_2',
			code: 'D11.1 · commento',
			type: 'text',
			label: 'Vuoi aggiungere qualcosa sulla chiamata?',
			note: 'Facoltativa.',
			maxLength: 1000,
			show: { q: 'd11', in: ['chiamata_fatta'] }
		},
		{
			id: 'd12',
			code: 'D12',
			type: 'single',
			label: 'Qual è il motivo principale per cui hai scelto di non richiederla?',
			options: [
				{ value: 'ha_consulente', label: 'Ho già un consulente e mi trovo bene' },
				{
					value: 'da_solo',
					label: 'Prima voglio mettere ordine da solo/a con quello che ho imparato'
				},
				{
					value: 'troppo_piccola',
					label: 'La mia situazione mi sembrava troppo piccola per una consulenza'
				},
				{ value: 'vendita', label: 'Temevo che mi venisse proposto qualcosa da comprare' },
				{ value: 'fiducia', label: 'Non mi fidavo ancora abbastanza' },
				{ value: 'momento', label: 'Non era il momento giusto' },
				{ value: 'altro', label: 'Altro', other: true }
			],
			show: { q: 'd10', in: ['scelto_no'] }
		},
		{
			id: 'd12_1',
			code: 'D12.1',
			type: 'text',
			label: 'Cosa ti ha fatto venire quel dubbio?',
			note: 'Una frase sul palco, un’esperienza passata con banche o consulenti: qualsiasi cosa ci aiuta.',
			maxLength: 1000,
			show: { q: 'd12', in: ['vendita', 'fiducia'] }
		},
		{
			id: 'd12_2',
			code: 'D12.2',
			type: 'multi',
			label: 'Cosa ti sarebbe servito invece?',
			note: 'Puoi scegliere più risposte.',
			options: [
				{ value: 'percorso', label: 'Un percorso per gestire meglio stipendio e risparmi' },
				{
					value: 'evento_pratico',
					label: 'Un evento più pratico, con contenuti gratuiti, dirette e guide'
				},
				{ value: 'altro', label: 'Altro', other: true }
			],
			show: { q: 'd12', in: ['troppo_piccola', 'da_solo'] }
		},
		{
			id: 'd12_3',
			code: 'D12.3',
			type: 'single',
			label: 'Dopo l’evento ti sono venute domande da fare al tuo consulente?',
			options: [
				{ value: 'si_fatte', label: 'Sì, e gliele ho già fatte' },
				{ value: 'si_non_fatte', label: 'Sì, ma non gliele ho ancora fatte' },
				{ value: 'no', label: 'No' }
			],
			show: { q: 'd12', in: ['ha_consulente'] }
		},
		{
			id: 'd13',
			code: 'D13',
			type: 'multi',
			label: 'Su cosa vorresti imparare di più, oggi?',
			maxChoices: 2,
			options: [
				{ value: 'stipendio', label: 'Gestire stipendio, spese e risparmio ogni mese' },
				{ value: 'coppia', label: 'Organizzare i soldi di coppia o di famiglia' },
				{ value: 'investire', label: 'Iniziare a investire' },
				{ value: 'pensione', label: 'Pensione e fondo pensione' },
				{ value: 'successione', label: 'Successione e passaggio generazionale' },
				{
					value: 'rapporto',
					label: 'Il rapporto con i soldi: abitudini, ansia, acquisti d’impulso'
				},
				{ value: 'altro', label: 'Altro', other: true }
			]
		},
		{
			id: 'd14',
			code: 'D14',
			type: 'single',
			label: 'Parteciperesti a un altro evento come questo?',
			options: [
				{ value: 'sicuramente', label: 'Sì, sicuramente' },
				{ value: 'probabilmente', label: 'Probabilmente sì' },
				{ value: 'dipende', label: 'Dipende da dove e quando' },
				{ value: 'no', label: 'No' }
			]
		},
		{
			id: 'd15',
			code: 'D15',
			type: 'scale',
			label: 'Da 0 a 10, quanto consiglieresti un evento come questo a un amico o a un familiare?',
			min: 0,
			max: 10,
			minLabel: 'Per niente',
			maxLabel: 'Sicuramente'
		},
		{
			id: 'd16',
			code: 'D16',
			type: 'multi',
			label: 'Come ci hai conosciuti?',
			note: 'Puoi scegliere più risposte.',
			options: [
				{ value: 'social_chiara', label: 'I profili social di Chiara' },
				{ value: 'social_mauro', label: 'I profili social di Mauro' },
				{ value: 'pubblicita', label: 'Una pubblicità' },
				{ value: 'passaparola', label: 'Me ne ha parlato qualcuno' },
				{ value: 'altro', label: 'Altro', other: true }
			]
		},
		{
			id: 'd17',
			code: 'D17',
			type: 'single',
			label: 'Con chi sei venuto/a?',
			options: [
				{ value: 'solo', label: 'Da solo/a' },
				{ value: 'partner', label: 'Con il partner' },
				{ value: 'famiglia', label: 'Con genitori o figli' },
				{ value: 'amici', label: 'Con amici o colleghi' }
			]
		}
	]
};

/** Interface copy of the feedback questionnaire and its admin page. */
export const feedbackMessages = {
	pageTitle: 'Com’è andata? · Guadagnare non basta+',
	description: 'Cinque minuti per dirci com’è andato l’evento all’H-Farm.',
	nav: {
		counter: (n: number, total: number) => `Domanda ${n} di ${total}`
	},
	welcome: {
		eyebrow: 'Guadagnare non basta+ · 21 novembre, H-Farm',
		title: 'Ciao, siamo Chiara e Mauro.',
		body: [
			'Il 21 novembre eri all’H-Farm per Guadagnare non basta+, e prima di tutto ti diciamo grazie: eravate tantissimi, ed è stato bellissimo vedervi lì.',
			'Adesso ci aiuti a capire com’è andata? Cosa ti è servito, cosa avresti cambiato, cosa ti è mancato.',
			'Ci vogliono 5 minuti, e quello che ci scrivi ci serve per migliorare tutto quello che faremo dopo.'
		],
		privacy:
			'È anonimo: non ti chiediamo nome, email o telefono. Nei campi di testo non scrivere dati personali tuoi o di altri.',
		privacyLink: 'Informativa privacy',
		duration: 'Circa 5 minuti',
		cta: 'Iniziamo'
	},
	field: {
		otherLabel: 'Specifica',
		otherPlaceholder: 'Scrivi qui',
		textHint: 'Facoltativa. Non scrivere nomi, numeri di telefono o altri dati personali.',
		maxChoices: (n: number) => `Massimo ${n} scelte.`,
		gridStep: (n: number, total: number) => `${n} di ${total}`,
		gridChange: 'Cambia',
		gridDone: (done: number, total: number) =>
			done === total ? 'Fatto: puoi andare avanti.' : `${done} di ${total} completati`
	},
	end: {
		title: 'Ci siamo quasi.',
		body: 'Invia le risposte per farcele arrivare. Una volta inviate non si possono più modificare.',
		submit: 'Invia le risposte',
		submitting: 'Invio in corso…',
		failed: 'Non siamo riusciti a inviare le risposte. Controlla la connessione e riprova.'
	},
	thanks: {
		title: 'Grazie davvero.',
		body: 'Leggeremo le tue risposte una per una, e tante delle cose che cambieremo arriveranno proprio da qui.',
		again: 'Hai già inviato le tue risposte da questo dispositivo.',
		sign: 'Chiara e Mauro'
	},
	admin: {
		cardTitle: 'Feedback sull’evento',
		cardDetail: 'La dashboard del questionario dopo l’evento: numeri, risposte una per una, CSV.',
		open: 'Apri',
		pageTitle: 'Feedback sull’evento · Guadagnare non basta+',
		title: 'Il ',
		accent: 'feedback',
		intro: 'Risposte anonime al questionario dopo l’evento. Nessun dato personale viene raccolto.',
		back: 'Torna all’area riservata',
		total: (n: number) => (n === 1 ? '1 risposta' : `${n} risposte`),
		answered: (n: number) => (n === 1 ? '1 ha risposto' : `${n} hanno risposto`),
		average: 'Media',
		nps: 'NPS',
		npsDetail: 'Promotori (9-10) meno detrattori (0-6), in percentuale.',
		texts: 'Risposte aperte',
		others: 'Testi «Altro»',
		none: 'Ancora nessuna risposta.',
		csv: 'Scarica tutte le risposte (CSV)',
		failed: 'Non è stato possibile caricare le risposte.',
		staffNote:
			'Le risposte inviate da un account dello staff non vengono salvate. Per provare il questionario usa una finestra anonima.',
		kpi: {
			total: 'Risposte',
			liked: 'Voto all’evento',
			likedOf: '/ 5',
			nps: 'NPS',
			npsHint: 'da −100 a +100',
			wouldReturn: 'Tornerebbero',
			requestedCall: 'Hanno chiesto la chiamata'
		},
		tabs: { list: 'Risposte', summary: 'Riepilogo per domanda' },
		searchLabel: 'Cerca nelle risposte aperte',
		search: 'Cerca',
		clear: 'Azzera',
		found: (n: number, all: number) => {
			const word = (k: number) => (k === 1 ? 'risposta' : 'risposte');
			return n === all ? `${all} ${word(all)}` : `${n} di ${all} ${word(all)}`;
		},
		ref: (ref: string) => `Risposta #${ref}`,
		likedChip: (v: string) => `Evento ${v}/5`,
		npsChip: (v: string) => `Consiglia ${v}/10`,
		pageOf: (page: number, pages: number) => `Pagina ${page} di ${pages}`,
		previous: 'Precedenti',
		next: 'Successive',
		detail: {
			pageTitle: (ref: string) => `Risposta #${ref} · Guadagnare non basta+`,
			back: 'Torna alle risposte',
			received: (day: string) => `Arrivata il ${day}`,
			other: 'Altro:',
			newer: 'Più recente',
			older: 'Meno recente',
			notFound: 'Questa risposta non esiste o è stata cancellata.'
		}
	}
};
