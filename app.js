const $ = (selector) => document.querySelector(selector);
const SUPPORTED_LANGUAGES = ['de', 'en'];
const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isAndroid = /android/i.test(navigator.userAgent);
const isStandalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const LocalSpeechRecognition = window.SpeechRecognition;
const AudioContextClass = window.AudioContext || window.webkitAudioContext;
const supportsParakeetTranscription = Boolean(AudioContextClass && typeof WebAssembly !== 'undefined');
const supportsWebSpeechTranscription = Boolean(
  LocalSpeechRecognition
  && typeof LocalSpeechRecognition.available === 'function'
  && typeof LocalSpeechRecognition.install === 'function'
  && 'processLocally' in LocalSpeechRecognition.prototype
  && AudioContextClass
);
const TRANSFORMERS_MODULE_URL = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2';
const TRANSFORMERS_FALLBACK_MODULE_URL = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.2.0';
const TRANSFORMERS_FALLBACK_STORAGE_KEY = 'fckvoicemsg.transformersCompatibilityVersion';
const WHISPER_CACHE_KEY = 'fckvoicemsg-whisper-cache-v2';
const PARAKEET_MODULE_URL = 'https://cdn.jsdelivr.net/npm/parakeet.js@1.4.4/+esm';
const WIT_CHUNK_SECONDS = 270;
const WIT_SPLIT_SEARCH_SECONDS = 20;
const WIT_SAMPLE_RATE = 16000;
const MAX_AUDIO_BYTES = 25 * 1024 * 1024;
const MAX_VIDEO_BYTES = 250 * 1024 * 1024;
const AUDIO_FILE_PATTERN = /\.(opus|ogg|oga|m4a|mp3|wav)$/i;
const VIDEO_FILE_PATTERN = /\.(mp4|m4v|mov|webm|3gp)$/i;
const WHISPER_MODES = Object.freeze({
  'whisper-small': {
    model: 'onnx-community/whisper-small', labelKey: 'whisperSmallMode', estimatedBytes: 559 * 1024 * 1024,
    revision: '36050c46d777d46dc4b5f43f6d90574fc38f8732',
    dtype: { encoder_model: 'fp32', decoder_model_merged: 'q4' }
  },
  'whisper-medium': {
    model: 'onnx-community/whisper-medium-ONNX', labelKey: 'whisperMediumMode', estimatedBytes: 680000000,
    revision: 'd3978248a6b5de6df7ec29ddfbde3993845fa806',
    dtype: { encoder_model: 'q4', decoder_model_merged: 'q4' }
  },
  'whisper-large': {
    model: 'onnx-community/whisper-large-v3-turbo', labelKey: 'whisperLargeMode', estimatedBytes: 760000000,
    revision: '360ebcde2559d60bb474678be3c1de9ef347d01a',
    dtype: { encoder_model: 'q4', decoder_model_merged: 'q4' }
  }
});
const PARAKEET_MODE = 'parakeet-ultra';
const PARAKEET_CONFIG = Object.freeze({
  model: 'Masterx/parakeet-tdt-0.6b-ultra-onnx',
  revision: '99b09f030a5a6efeaa13cf2cf54592100ce2c3f1',
  labelKey: 'parakeetUltraMode',
  estimatedBytes: 671 * 1024 * 1024
});
const MODE_ORDER = ['external', ...Object.keys(WHISPER_MODES), PARAKEET_MODE, 'webspeech'];
const MODE_STORAGE_KEY = 'fckvoicemsg.transcriptionMode';
const PRIVACY_STORAGE_KEY = 'fckvoicemsg.privacyAcceptance';
const PRIVACY_VERSION = '2.0';
const PROVIDER_CONSENT_VERSION = '1.0';
const PROVIDER_CONSENT_KEYS = Object.freeze({
  wit: 'fckvoicemsg.consent.wit',
  google: 'fckvoicemsg.consent.google'
});
let transformersModulePromise;
let transformersModuleUrl = initialTransformersModuleUrl();
let whisperPipelinePromise;
let whisperPipelineModel = '';
let whisperDownloadState = { model: '', files: new Map(), displayedPercent: 0 };
let parakeetModulePromise;
let parakeetModelPromise;
let parakeetDownloadState = { model: '', files: new Map(), displayedPercent: 0 };

const translations = {
  en: {
    pageTitle: 'FckVoiceMsg — Voice messages and videos, readable', metaDescription: 'Turn WhatsApp voice messages and videos into readable text.',
    brandHome: 'FckVoiceMsg home', languageLabel: 'Language', languageAria: 'Transcription and interface language', eyebrow: 'No more pressing play',
    heroTitle: 'Voice messages,', heroEmphasis: 'made readable.', heroCopy: 'Share a WhatsApp voice note or video. FckVoiceMsg turns its speech into readable text.',
    workspaceAria: 'Transcription workspace', dropTitle: 'Drop a voice message or video here', dropHint: 'or tap to choose audio or video from your device', audioFile: 'Audio file', videoFile: 'Video file',
    remove: 'Remove', transcribe: 'Transcribe message', chooseFile: 'Choose a voice message to begin', transcriptLabel: 'Transcript', readyToRead: 'Ready to read',
    copy: 'Copy', share: 'Share', summarizeAria: 'Summarize transcript as TL;DR', builtForPhone: 'Built for your phone', threeTaps: 'Three taps from voice to text.', install: 'Install',
    installStep: 'Add FckVoiceMsg to your home screen so it behaves like an app.', shareStep: 'On Android, share a WhatsApp voice message or video directly to FckVoiceMsg.',
    read: 'Read', readStep: 'Copy, share, or quietly read the transcript in seconds.', installApp: 'Install the app', installTitle: 'Keep FckVoiceMsg one tap away.',
    installDescription: 'Install it for the fastest route from WhatsApp to a transcript.', installVoiceInk: 'Install FckVoiceMsg', iosGuideButton: 'iPhone setup & Shortcut guide',
    footerPrivacy: 'Your media is only processed for transcription and is not stored by FckVoiceMsg.', closeGuide: 'Close guide', iphoneSetup: 'iPhone setup',
    iphoneTitle: 'Make it feel at home on iOS.', iosStep1Title: 'Install FckVoiceMsg', iosStep1Text: 'Open this page in Safari, tap Share, then choose Add to Home Screen.',
    iosStep2Title: 'Save the voice message', iosStep2Text: 'In WhatsApp, share the voice message and choose Save to Files.', iosStep3Title: 'Open and choose',
    iosStep3Text: 'Launch FckVoiceMsg and tap the upload area. Your recently saved audio is easy to select.', shortcutTitle: 'Optional Shortcuts recipe',
    shortcutText: 'Create a Shortcut named “Send to FckVoiceMsg” that receives Media from the Share Sheet, uses Save File, then Open URLs with this page’s address. iOS still requires you to choose the saved file in FckVoiceMsg.',
    iosLimitation: 'Safari currently cannot register an installed PWA as a file share target. Fully automatic handoff requires a native share extension or an upload backend.',
    ready: 'Ready to transcribe', loadingConfig: 'Preparing transcription…', unsupportedFile: 'Please choose a supported audio or video file', audioTooLarge: 'This audio file is larger than 25 MB', videoTooLarge: 'This video is larger than 250 MB',
    whatsappFile: 'WhatsApp voice message', configMissing: 'Transcription is currently unavailable', configUnavailable: 'Transcription is currently unavailable',
    sending: 'Transcribing audio…', extractingVideoAudio: 'Extracting the audio track locally…', videoAudioExtractionFailed: 'The browser could not read this video’s audio track', noSpeech: 'No speech was recognized in this recording', complete: 'Transcription complete', completeWithDuration: 'Transcription complete in {duration}', failed: 'Transcription failed',
    browserBlocked: 'The transcription service could not be reached. Check your connection and try again.', sharedNotFound: 'Shared media was not found', sharedReceived: 'Media received from WhatsApp',
    copied: 'Transcript copied', shareTitle: 'Voice message transcript', installed: 'Installed', installedToast: 'FckVoiceMsg installed', installedInfoSummary: 'Installation & usage guide', browserInstall: 'Use your browser menu and choose “Install app”',
    iosInstalledTitle: 'FckVoiceMsg is on your Home Screen.', iosAddTitle: 'Add FckVoiceMsg to your Home Screen.', iosInstallDescription: 'Install from Safari, then use Files or the optional Shortcut recipe for WhatsApp audio.',
    iosShowSteps: 'Show iPhone install steps', offlineFailed: 'Offline support could not start', updateInstalling: 'A new version is being installed…', witReturned: 'The transcription service returned status {status}'
  },
  de: {
    pageTitle: 'FckVoiceMsg — Sprachnachrichten und Videos lesbar gemacht', metaDescription: 'WhatsApp-Sprachnachrichten und Videos in lesbaren Text umwandeln.',
    brandHome: 'FckVoiceMsg Startseite', languageLabel: 'Sprache', languageAria: 'Sprache für Transkription und Benutzeroberfläche', eyebrow: 'Nie wieder alles abspielen',
    heroTitle: 'Sprachnachrichten,', heroEmphasis: 'lesbar gemacht.', heroCopy: 'Teile eine WhatsApp-Sprachnachricht oder ein Video. FckVoiceMsg wandelt die Sprache darin in lesbaren Text um.',
    workspaceAria: 'Bereich für die Transkription', dropTitle: 'Sprachnachricht oder Video hier ablegen', dropHint: 'oder tippen, um Audio oder Video auszuwählen', audioFile: 'Audiodatei', videoFile: 'Videodatei',
    remove: 'Entfernen', transcribe: 'Nachricht transkribieren', chooseFile: 'Wähle zuerst eine Sprachnachricht aus', transcriptLabel: 'Transkript', readyToRead: 'Bereit zum Lesen',
    copy: 'Kopieren', share: 'Teilen', summarizeAria: 'Transkript als TL;DR zusammenfassen', builtForPhone: 'Für dein Smartphone gemacht', threeTaps: 'Mit drei Schritten von Sprache zu Text.', install: 'Installieren',
    installStep: 'Füge FckVoiceMsg zum Home-Bildschirm hinzu, damit es sich wie eine App verhält.', shareStep: 'Unter Android kannst du eine WhatsApp-Sprachnachricht oder ein Video direkt mit FckVoiceMsg teilen.',
    read: 'Lesen', readStep: 'Lies, kopiere oder teile das Transkript in wenigen Sekunden.', installApp: 'App installieren', installTitle: 'FckVoiceMsg immer nur einen Tipp entfernt.',
    installDescription: 'Installiere die App für den schnellsten Weg von WhatsApp zum Transkript.', installVoiceInk: 'FckVoiceMsg installieren', iosGuideButton: 'iPhone-Einrichtung & Kurzbefehle',
    footerPrivacy: 'Deine Mediendatei wird nur zur Transkription verarbeitet und nicht von FckVoiceMsg gespeichert.', closeGuide: 'Anleitung schließen', iphoneSetup: 'iPhone-Einrichtung',
    iphoneTitle: 'FckVoiceMsg auf iOS wie eine App nutzen.', iosStep1Title: 'FckVoiceMsg installieren', iosStep1Text: 'Öffne diese Seite in Safari, tippe auf Teilen und dann auf Zum Home-Bildschirm.',
    iosStep2Title: 'Sprachnachricht speichern', iosStep2Text: 'Teile die Sprachnachricht in WhatsApp und wähle In Dateien sichern.', iosStep3Title: 'Öffnen und auswählen',
    iosStep3Text: 'Öffne FckVoiceMsg und tippe auf den Upload-Bereich. Die zuletzt gespeicherte Audiodatei lässt sich dort auswählen.', shortcutTitle: 'Optionaler Kurzbefehl',
    shortcutText: 'Erstelle einen Kurzbefehl namens „An FckVoiceMsg senden“, der Medien aus dem Teilen-Menü annimmt, Datei sichern verwendet und anschließend mit URLs öffnen diese Seite öffnet. Die gespeicherte Datei muss in FckVoiceMsg weiterhin ausgewählt werden.',
    iosLimitation: 'Safari kann eine installierte PWA derzeit nicht als Ziel für Dateien im Teilen-Menü registrieren. Eine vollautomatische Übergabe benötigt eine native Share-Erweiterung oder ein Upload-Backend.',
    ready: 'Bereit zum Transkribieren', loadingConfig: 'Transkription wird vorbereitet…', unsupportedFile: 'Bitte wähle eine unterstützte Audio- oder Videodatei aus', audioTooLarge: 'Die Audiodatei ist größer als 25 MB', videoTooLarge: 'Das Video ist größer als 250 MB',
    whatsappFile: 'WhatsApp-Sprachnachricht', configMissing: 'Die Transkription ist derzeit nicht verfügbar', configUnavailable: 'Die Transkription ist derzeit nicht verfügbar',
    sending: 'Audio wird transkribiert…', extractingVideoAudio: 'Audiospur wird lokal aus dem Video extrahiert…', videoAudioExtractionFailed: 'Der Browser konnte die Audiospur dieses Videos nicht lesen', noSpeech: 'In dieser Aufnahme wurde keine Sprache erkannt', complete: 'Transkription abgeschlossen', completeWithDuration: 'Transkription in {duration} abgeschlossen', failed: 'Transkription fehlgeschlagen',
    browserBlocked: 'Der Transkriptionsdienst ist nicht erreichbar. Prüfe deine Verbindung und versuche es erneut.', sharedNotFound: 'Die geteilte Mediendatei wurde nicht gefunden', sharedReceived: 'Mediendatei von WhatsApp empfangen',
    copied: 'Transkript kopiert', shareTitle: 'Transkript der Sprachnachricht', installed: 'Installiert', installedToast: 'FckVoiceMsg wurde installiert', installedInfoSummary: 'Installation & Anleitung', browserInstall: 'Öffne das Browsermenü und wähle „App installieren“',
    iosInstalledTitle: 'FckVoiceMsg ist auf deinem Home-Bildschirm.', iosAddTitle: 'FckVoiceMsg zum Home-Bildschirm hinzufügen.', iosInstallDescription: 'Installiere FckVoiceMsg über Safari und verwende anschließend Dateien oder den optionalen Kurzbefehl für WhatsApp-Audio.',
    iosShowSteps: 'iPhone-Installationsschritte anzeigen', offlineFailed: 'Offline-Unterstützung konnte nicht gestartet werden', updateInstalling: 'Eine neue Version wird installiert…', witReturned: 'Der Transkriptionsdienst meldet Status {status}'
  }
};

Object.assign(translations.en, {
  iosBuiltForPhone: 'Built for your iPhone',
  iosThreeTaps: 'Three steps from WhatsApp to text.',
  iosInstallStep: 'In Safari, add FckVoiceMsg to your Home Screen.',
  iosShareTitle: 'Save',
  iosShareStep: 'In WhatsApp, share the voice message and save it to Files.',
  iosReadStep: 'Open FckVoiceMsg, choose the saved audio, and read the transcript.',
  androidBuiltForPhone: 'Built for Android',
  androidInstallStep: 'Install FckVoiceMsg from Chrome so it behaves like an app.',
  androidShareStep: 'Share a WhatsApp voice message or video directly to FckVoiceMsg.',
  androidReadStep: 'Transcribe, copy, or share the text in seconds.'
});

Object.assign(translations.de, {
  iosBuiltForPhone: 'F\u00fcr dein iPhone gemacht',
  iosThreeTaps: 'In drei Schritten von WhatsApp zum Text.',
  iosInstallStep: 'F\u00fcge FckVoiceMsg in Safari zum Home-Bildschirm hinzu.',
  iosShareTitle: 'Sichern',
  iosShareStep: 'Teile die Sprachnachricht in WhatsApp und sichere sie in Dateien.',
  iosReadStep: '\u00d6ffne FckVoiceMsg, w\u00e4hle das gespeicherte Audio und lies das Transkript.',
  androidBuiltForPhone: 'F\u00fcr Android gemacht',
  androidInstallStep: 'Installiere FckVoiceMsg \u00fcber Chrome, damit es sich wie eine App verh\u00e4lt.',
  androidShareStep: 'Teile eine WhatsApp-Sprachnachricht oder ein Video direkt mit FckVoiceMsg.',
  androidReadStep: 'Transkribiere, kopiere oder teile den Text in wenigen Sekunden.'
});

Object.assign(translations.en, {
  modeLabel: 'Transcription mode', externalMode: 'External · Wit.ai', whisperSmallMode: 'Local · Whisper Small (559 MB)', whisperMediumMode: 'Local · Whisper Medium (680 MB)', whisperLargeMode: 'Local · Whisper Large v3 Turbo (760 MB)', parakeetUltraMode: 'Local · Parakeet Ultra (670 MB)', webSpeechMode: 'Local · Web Speech API',
  externalModeHint: 'Audio is sent to the transcription service.', transformersModeHint: 'Whisper runs on this device. The model is downloaded once and cached offline.', parakeetModeHint: 'Parakeet Ultra runs on this device. The model is downloaded once and cached offline.', webSpeechModeHint: 'The browser recognizes the audio locally with its installed language pack.',
  localPreparing: 'Checking local speech recognition…', localDownloading: 'Downloading the browser language pack once…',
  localReady: 'Local transcription is ready', localUnsupported: 'Local transcription is not supported by this browser',
  localFailed: 'Local transcription failed', localDecodeFailed: 'This audio format cannot be decoded locally by the browser',
  whisperLoading: 'Downloading or loading Whisper model…', whisperTranscribing: 'Whisper is transcribing locally…', whisperCompatibilityRetry: 'Retrying Whisper with the compatibility runtime…',
  parakeetLoading: 'Downloading or loading Parakeet Ultra…', parakeetTranscribing: 'Parakeet Ultra is transcribing locally…',
  webSpeechTranscribing: 'The Web Speech API is transcribing locally…', webGpuUnavailable: 'WebGPU is not supported by this browser',
  unavailableSuffix: 'not available', checkingSuffix: 'checking…', installedSuffix: 'installed', noModeAvailable: 'No transcription mode is available in this browser',
  languagePackChecking: '{language} language pack ({code}): checking…', languagePackAvailable: '{language} language pack ({code}): installed',
  languagePackDownloadable: '{language} language pack ({code}): available to download', languagePackDownloading: '{language} language pack ({code}): downloading…',
  languagePackUnavailable: '{language} language pack ({code}): not offered by this browser', languagePackApiUnavailable: 'Installable Web Speech language packs are not supported by this browser',
  installLanguagePack: 'Install {language} language pack', languagePackInstallFailed: 'Language pack installation failed', languagePackInstallFirst: 'Install the {language} language pack first',
  german: 'German', english: 'English'
});

Object.assign(translations.de, {
  modeLabel: 'Transkriptionsmodus', externalMode: 'Extern · Wit.ai', whisperSmallMode: 'Lokal · Whisper Small (559 MB)', whisperMediumMode: 'Lokal · Whisper Medium (680 MB)', whisperLargeMode: 'Lokal · Whisper Large v3 Turbo (760 MB)', parakeetUltraMode: 'Lokal · Parakeet Ultra (670 MB)', webSpeechMode: 'Lokal · Web Speech API',
  externalModeHint: 'Audio wird an den Transkriptionsdienst gesendet.', transformersModeHint: 'Whisper läuft auf diesem Gerät. Das Modell wird einmalig geladen und offline gespeichert.', parakeetModeHint: 'Parakeet Ultra läuft auf diesem Gerät. Das Modell wird einmalig geladen und offline gespeichert.', webSpeechModeHint: 'Der Browser erkennt das Audio lokal mit seinem installierten Sprachpaket.',
  localPreparing: 'Lokale Spracherkennung wird geprüft…', localDownloading: 'Browser-Sprachpaket wird einmalig geladen…',
  localReady: 'Lokale Transkription ist bereit', localUnsupported: 'Lokale Transkription wird von diesem Browser nicht unterstützt',
  localFailed: 'Lokale Transkription fehlgeschlagen', localDecodeFailed: 'Dieses Audioformat kann der Browser lokal nicht dekodieren',
  whisperLoading: 'Whisper-Modell wird geladen oder heruntergeladen…', whisperTranscribing: 'Whisper transkribiert lokal…', whisperCompatibilityRetry: 'Whisper wird mit der Kompatibilitätsversion erneut versucht…',
  parakeetLoading: 'Parakeet Ultra wird geladen oder heruntergeladen…', parakeetTranscribing: 'Parakeet Ultra transkribiert lokal…',
  webSpeechTranscribing: 'Die Web Speech API transkribiert lokal…', webGpuUnavailable: 'WebGPU wird von diesem Browser nicht unterstützt',
  unavailableSuffix: 'nicht verfügbar', checkingSuffix: 'wird geprüft…', installedSuffix: 'installiert', noModeAvailable: 'In diesem Browser ist kein Transkriptionsmodus verfügbar',
  languagePackChecking: '{language}-Sprachpaket ({code}): wird geprüft…', languagePackAvailable: '{language}-Sprachpaket ({code}): installiert',
  languagePackDownloadable: '{language}-Sprachpaket ({code}): kann heruntergeladen werden', languagePackDownloading: '{language}-Sprachpaket ({code}): wird heruntergeladen…',
  languagePackUnavailable: '{language}-Sprachpaket ({code}): wird von diesem Browser nicht angeboten', languagePackApiUnavailable: 'Installierbare Web-Speech-Sprachpakete werden von diesem Browser nicht unterstützt',
  installLanguagePack: '{language}-Sprachpaket installieren', languagePackInstallFailed: 'Installation des Sprachpakets fehlgeschlagen', languagePackInstallFirst: 'Installiere zuerst das {language}-Sprachpaket',
  german: 'Deutsch', english: 'Englisch'
});

Object.assign(translations.en, {
  preparingModel: 'Preparing the local model…', modelDownloadProgress: 'Downloading the local model…',
  audioUploadProgress: 'Uploading audio…', awaitingTranscription: 'Waiting for the transcription service…',
  localTranscriptionProgress: 'Transcribing audio locally…', languagePackProgress: 'Installing the browser language pack…',
  preparingAudioChunks: 'Preparing long audio in smaller packages…', audioChunkUploadProgress: 'Uploading package {current} of {total}…',
  processingAudioChunk: 'Transcribing package {current} of {total}…', longAudioDecodeFailed: 'This long audio file cannot be split by the browser',
  audioChunkFailed: 'Package {current} of {total} failed'
});

Object.assign(translations.de, {
  preparingModel: 'Lokales Modell wird vorbereitet…', modelDownloadProgress: 'Lokales Modell wird heruntergeladen…',
  audioUploadProgress: 'Audio wird hochgeladen…', awaitingTranscription: 'Warten auf den Transkriptionsdienst…',
  localTranscriptionProgress: 'Audio wird lokal transkribiert…', languagePackProgress: 'Browser-Sprachpaket wird installiert…',
  preparingAudioChunks: 'Langes Audio wird in kleinere Pakete aufgeteilt…', audioChunkUploadProgress: 'Paket {current} von {total} wird hochgeladen…',
  processingAudioChunk: 'Paket {current} von {total} wird transkribiert…', longAudioDecodeFailed: 'Diese lange Audiodatei kann vom Browser nicht aufgeteilt werden',
  audioChunkFailed: 'Paket {current} von {total} ist fehlgeschlagen'
});

Object.assign(translations.en, {
  privacyPolicyLink: 'Privacy Policy', termsLink: 'Terms of Use', privacySettingsLink: 'Privacy settings',
  privacyEyebrow: 'Before you start', privacyTitle: 'Privacy at a glance', privacyLanguageAria: 'Privacy banner language',
  privacyIntro: 'Local transcription stays on your device. External services are used only after a separate consent.',
  privacyLocalTitle: 'Local transcription', privacyLocalText: 'Whisper, Parakeet Ultra, and the on-device Web Speech API process media locally. Required model and software downloads contact their providers.',
  privacyWitTitle: 'Wit.ai (Meta)', privacyWitText: 'Wit.ai remains the default mode, but no audio is uploaded until you have explicitly consented. You can withdraw that consent in the privacy settings.',
  privacyGoogleTitle: 'TL;DR \u2013 Google Search AI Mode', privacyGoogleText: 'The TL;DR button transfers the complete transcript to Google Search only after separate consent. The query may be stored in your browser and Google account.',
  privacyNotice: 'Only process content that you are legally authorized to process and share. Obtain necessary permissions. Do not send sensitive, confidential or unlawfully recorded content to external services. Automatically generated results may contain errors.',
  privacyLegalNotice: 'Legal notice', privacyAcknowledge: 'Understood', privacyStored: 'Only your acknowledgement of this notice is stored locally. This is not consent to an external transfer.',
  consentEyebrow: 'External processing', consentDataLabel: 'Data', consentPurposeLabel: 'Purpose', consentTransferLabel: 'Recipients & transfer', consentStorageLabel: 'Storage',
  consentWithdrawal: 'This consent applies until you withdraw it in Privacy settings. Withdrawal does not undo processing that has already occurred.', providerPolicy: 'Provider privacy policy', consentDecline: 'Decline',
  witConsentTitle: 'Consent to Wit.ai transcription', witConsentIntro: 'Wit.ai is the selected default mode. Audio is sent only after this explicit consent.',
  witConsentData: 'The selected audio or the locally extracted audio track, language and technical connection data.', witConsentPurpose: 'Speech-to-text transcription requested by you.',
  witConsentTransfer: 'Wit.ai / Meta. Processing may take place outside the EEA under the safeguards described by Meta.', witConsentStorage: 'Meta determines provider-side retention under its policies. FckVoiceMsg does not retain the uploaded audio on its own server.',
  witConsentAuthority: 'I explicitly consent to the transfer and confirm that I am legally authorized to process and transmit this recording and any third-party data it contains.', witConsentAccept: 'Consent & send audio',
  googleConsentTitle: 'Consent to Google Search AI Mode', googleConsentIntro: 'The TL;DR action opens Google Search AI Mode with your complete transcript as the search query.',
  googleConsentData: 'The complete transcript, the summarization instruction and technical connection data.', googleConsentPurpose: 'AI-assisted summarization through Google Search AI Mode.',
  googleConsentTransfer: 'Google. Processing may take place outside the EEA under the safeguards described by Google.', googleConsentStorage: 'The query may appear in browser history and, depending on your settings, in Google account activity.',
  googleConsentAuthority: 'I explicitly consent to the transfer and confirm that I am legally authorized to transmit this transcript and any third-party data it contains.', googleConsentAccept: 'Consent & open Google',
  closePrivacySettings: 'Close privacy settings', privacySettingsEyebrow: 'Your choices', privacySettingsTitle: 'Privacy settings', privacySettingsIntro: 'Review or withdraw consent for external services. Local transcription remains available without these consents.',
  googleServiceName: 'Google Search AI Mode', revokeConsent: 'Withdraw consent', consentGranted: 'Consent granted', consentNotGranted: 'No consent', consentRevoked: 'Consent withdrawn', showPrivacyOverview: 'Show first-use privacy overview again'
});

Object.assign(translations.de, {
  privacyPolicyLink: 'Datenschutzerkl\u00e4rung', termsLink: 'Nutzungsbedingungen', privacySettingsLink: 'Datenschutzeinstellungen',
  privacyEyebrow: 'Bevor es losgeht', privacyTitle: 'Datenschutz auf einen Blick', privacyLanguageAria: 'Sprache des Datenschutzbanners',
  privacyIntro: 'Lokale Transkription bleibt auf deinem Ger\u00e4t. Externe Dienste werden erst nach einer gesonderten Einwilligung verwendet.',
  privacyLocalTitle: 'Lokale Transkription', privacyLocalText: 'Whisper, Parakeet Ultra und die ger\u00e4teinterne Web Speech API verarbeiten Medien lokal. Erforderliche Modell- und Software-Downloads kontaktieren deren Anbieter.',
  privacyWitTitle: 'Wit.ai (Meta)', privacyWitText: 'Wit.ai bleibt der Standardmodus. Audio wird aber erst hochgeladen, nachdem du ausdr\u00fccklich eingewilligt hast. Die Einwilligung kannst du in den Datenschutzeinstellungen widerrufen.',
  privacyGoogleTitle: 'TL;DR \u2013 Google Search AI-Modus', privacyGoogleText: 'Die TL;DR-Schaltfl\u00e4che \u00fcbertr\u00e4gt das vollst\u00e4ndige Transkript erst nach gesonderter Einwilligung an Google Search. Die Suchanfrage kann im Browser und Google-Konto gespeichert werden.',
  privacyNotice: 'Verarbeite und teile nur Inhalte, zu deren Verarbeitung du rechtlich befugt bist. Hole erforderliche Einwilligungen ein. Sende keine sensiblen, vertraulichen oder rechtswidrig aufgenommenen Inhalte an externe Dienste. Automatisch erzeugte Ergebnisse k\u00f6nnen Fehler enthalten.',
  privacyLegalNotice: 'Impressum', privacyAcknowledge: 'Verstanden', privacyStored: 'Gespeichert wird nur, dass du diesen Hinweis gesehen hast. Dies ist keine Einwilligung in eine externe \u00dcbertragung.',
  consentEyebrow: 'Externe Verarbeitung', consentDataLabel: 'Daten', consentPurposeLabel: 'Zweck', consentTransferLabel: 'Empf\u00e4nger & Transfer', consentStorageLabel: 'Speicherung',
  consentWithdrawal: 'Diese Einwilligung gilt bis zum Widerruf in den Datenschutzeinstellungen. Der Widerruf macht bereits erfolgte Verarbeitungen nicht r\u00fcckg\u00e4ngig.', providerPolicy: 'Datenschutz des Anbieters', consentDecline: 'Ablehnen',
  witConsentTitle: 'Einwilligung zur Wit.ai-Transkription', witConsentIntro: 'Wit.ai ist als Standardmodus ausgew\u00e4hlt. Audio wird erst nach dieser ausdr\u00fccklichen Einwilligung gesendet.',
  witConsentData: 'Das ausgew\u00e4hlte Audio oder die lokal extrahierte Audiospur, Sprache und technische Verbindungsdaten.', witConsentPurpose: 'Von dir angeforderte Umwandlung von Sprache in Text.',
  witConsentTransfer: 'Wit.ai / Meta. Eine Verarbeitung au\u00dferhalb des EWR kann unter den von Meta beschriebenen Garantien stattfinden.', witConsentStorage: 'Meta bestimmt die anbieterseitige Speicherdauer nach seinen Richtlinien. FckVoiceMsg speichert das hochgeladene Audio nicht auf einem eigenen Server.',
  witConsentAuthority: 'Ich willige ausdr\u00fccklich in die \u00dcbertragung ein und best\u00e4tige, dass ich diese Aufnahme und darin enthaltene Daten Dritter rechtm\u00e4\u00dfig verarbeiten und \u00fcbermitteln darf.', witConsentAccept: 'Einwilligen & Audio senden',
  googleConsentTitle: 'Einwilligung in Google Search AI-Modus', googleConsentIntro: 'Die TL;DR-Funktion \u00f6ffnet Google Search AI-Modus mit dem vollst\u00e4ndigen Transkript als Suchanfrage.',
  googleConsentData: 'Das vollst\u00e4ndige Transkript, die Anweisung zur Zusammenfassung und technische Verbindungsdaten.', googleConsentPurpose: 'KI-gest\u00fctzte Zusammenfassung durch Google Search AI-Modus.',
  googleConsentTransfer: 'Google. Eine Verarbeitung au\u00dferhalb des EWR kann unter den von Google beschriebenen Garantien stattfinden.', googleConsentStorage: 'Die Suchanfrage kann im Browserverlauf und abh\u00e4ngig von deinen Einstellungen in der Google-Kontoaktivit\u00e4t erscheinen.',
  googleConsentAuthority: 'Ich willige ausdr\u00fccklich in die \u00dcbertragung ein und best\u00e4tige, dass ich dieses Transkript und darin enthaltene Daten Dritter rechtm\u00e4\u00dfig \u00fcbermitteln darf.', googleConsentAccept: 'Einwilligen & Google \u00f6ffnen',
  closePrivacySettings: 'Datenschutzeinstellungen schlie\u00dfen', privacySettingsEyebrow: 'Deine Entscheidungen', privacySettingsTitle: 'Datenschutzeinstellungen', privacySettingsIntro: 'Pr\u00fcfe oder widerrufe Einwilligungen f\u00fcr externe Dienste. Lokale Transkription bleibt ohne diese Einwilligungen verf\u00fcgbar.',
  googleServiceName: 'Google Search AI-Modus', revokeConsent: 'Einwilligung widerrufen', consentGranted: 'Einwilligung erteilt', consentNotGranted: 'Keine Einwilligung', consentRevoked: 'Einwilligung widerrufen', showPrivacyOverview: 'Datenschutz-Kurzhinweis erneut anzeigen'
});

const state = {
  file: null, objectUrl: null, isVideo: false, installPrompt: null, installed: false, busy: false,
  clientToken: '', witApps: null, language: 'en', mode: initialTranscriptionMode(), webGpuReady: false, localReadyLanguages: new Set(),
  webSpeechAvailability: 'checking', webSpeechError: '', webSpeechInstalling: false,
  modeAvailability: { external: null, 'whisper-small': null, 'whisper-medium': null, 'whisper-large': null, [PARAKEET_MODE]: null, webspeech: null },
  modeInstalled: { 'whisper-small': false, 'whisper-medium': false, 'whisper-large': false, [PARAKEET_MODE]: false, webspeech: false },
  status: { key: 'chooseFile', params: {}, type: '' }, progress: { active: false, key: '', params: {}, value: null }
};

const elements = {
  fileInput: $('#fileInput'), dropZone: $('#dropZone'), audioCard: $('#audioCard'), audioPlayer: $('#audioPlayer'), videoPlayer: $('#videoPlayer'),
  fileName: $('#fileName'), fileDetails: $('#fileDetails'), transcribe: $('#transcribeButton'), statusRow: $('#statusRow'),
  statusText: $('#statusText'), resultPanel: $('#resultPanel'), transcript: $('#transcript'), installButton: $('#installButton'),
  languageSelect: $('#languageSelect'), transcriptionMode: $('#transcriptionMode'), modeHint: $('#modeHint'),
  languagePackStatus: $('#languagePackStatus'), languagePackStatusText: $('#languagePackStatusText'), installLanguagePack: $('#installLanguagePackButton'),
  operationProgress: $('#operationProgress'), progressLabel: $('#progressLabel'), progressValue: $('#progressValue'),
  progressTrack: $('#progressTrack'), progressBar: $('#progressBar'),
  modeOptions: {
    external: $('#externalModeOption'),
    'whisper-small': $('#whisperSmallModeOption'),
    'whisper-medium': $('#whisperMediumModeOption'),
    'whisper-large': $('#whisperLargeModeOption'),
    [PARAKEET_MODE]: $('#parakeetUltraModeOption'),
    webspeech: $('#webSpeechModeOption')
  },
  toast: $('#toast'), privacyBanner: $('#privacyBanner'), acceptPrivacy: $('#acceptPrivacy'), privacyLanguageSelect: $('#privacyLanguageSelect'),
  providerConsentDialog: $('#providerConsentDialog'), providerAuthority: $('#providerAuthority'), grantProviderConsent: $('#grantProviderConsent'),
  privacySettingsDialog: $('#privacySettingsDialog'), witConsentStatus: $('#witConsentStatus'), googleConsentStatus: $('#googleConsentStatus'),
  revokeWitConsent: $('#revokeWitConsent'), revokeGoogleConsent: $('#revokeGoogleConsent')
};

let resolvePrivacyNotice;
let privacyNoticeReady = Promise.resolve(true);
let pendingProviderConsent = null;

function t(key, params = {}) {
  const template = translations[state.language]?.[key] || translations.en[key] || key;
  return template.replace(/\{(\w+)\}/g, (_, name) => params[name] ?? `{${name}}`);
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add('show');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => elements.toast.classList.remove('show'), 2400);
}

function privacyWasAccepted() {
  try {
    const saved = JSON.parse(localStorage.getItem(PRIVACY_STORAGE_KEY) || 'null');
    return saved?.accepted === true && saved.version === PRIVACY_VERSION;
  } catch {
    return false;
  }
}

function showPrivacyBanner() {
  for (const element of [document.querySelector('header'), document.querySelector('main'), document.querySelector('footer')]) element.inert = true;
  elements.privacyBanner.classList.remove('hidden');
  requestAnimationFrame(() => elements.acceptPrivacy.focus());
}

function acceptPrivacy() {
  try {
    localStorage.setItem(PRIVACY_STORAGE_KEY, JSON.stringify({ accepted: true, version: PRIVACY_VERSION, timestamp: new Date().toISOString() }));
  } catch { /* The banner is still dismissed when storage is unavailable. */ }
  elements.privacyBanner.classList.add('hidden');
  for (const element of [document.querySelector('header'), document.querySelector('main'), document.querySelector('footer')]) element.inert = false;
  resolvePrivacyNotice?.(true);
  resolvePrivacyNotice = null;
}

function initializePrivacyBanner() {
  if (privacyWasAccepted()) return;
  privacyNoticeReady = new Promise((resolve) => { resolvePrivacyNotice = resolve; });
  showPrivacyBanner();
}

function providerConsentGranted(provider) {
  const key = PROVIDER_CONSENT_KEYS[provider];
  if (!key) return false;
  try {
    const saved = JSON.parse(localStorage.getItem(key) || 'null');
    return saved?.granted === true && saved.version === PROVIDER_CONSENT_VERSION;
  } catch {
    return false;
  }
}

function storeProviderConsent(provider) {
  const key = PROVIDER_CONSENT_KEYS[provider];
  if (!key) return;
  try {
    localStorage.setItem(key, JSON.stringify({ granted: true, version: PROVIDER_CONSENT_VERSION, timestamp: new Date().toISOString() }));
  } catch { /* Consent remains valid for the current action only when storage is unavailable. */ }
}

function providerConsentContent(provider) {
  const prefix = provider === 'wit' ? 'wit' : 'google';
  return {
    title: t(`${prefix}ConsentTitle`), intro: t(`${prefix}ConsentIntro`), data: t(`${prefix}ConsentData`),
    purpose: t(`${prefix}ConsentPurpose`), transfer: t(`${prefix}ConsentTransfer`), storage: t(`${prefix}ConsentStorage`),
    authority: t(`${prefix}ConsentAuthority`), accept: t(`${prefix}ConsentAccept`),
    policy: provider === 'wit' ? 'https://www.facebook.com/privacy/policy/' : 'https://policies.google.com/privacy'
  };
}

function renderPendingProviderConsent() {
  if (!pendingProviderConsent) return;
  const content = providerConsentContent(pendingProviderConsent.provider);
  $('#providerConsentTitle').textContent = content.title;
  $('#providerConsentIntro').textContent = content.intro;
  $('#providerConsentData').textContent = content.data;
  $('#providerConsentPurpose').textContent = content.purpose;
  $('#providerConsentTransfer').textContent = content.transfer;
  $('#providerConsentStorage').textContent = content.storage;
  $('#providerAuthorityText').textContent = content.authority;
  $('#providerPolicyLink').href = content.policy;
  elements.grantProviderConsent.textContent = content.accept;
}

function finishProviderConsent(granted) {
  const pending = pendingProviderConsent;
  if (!pending) return;
  if (granted) storeProviderConsent(pending.provider);
  pendingProviderConsent = null;
  if (elements.providerConsentDialog.open) elements.providerConsentDialog.close();
  pending.resolve(granted);
  updatePrivacySettings();
}

async function requestProviderConsent(provider) {
  await privacyNoticeReady;
  if (providerConsentGranted(provider)) return true;
  if (pendingProviderConsent || !PROVIDER_CONSENT_KEYS[provider]) return false;
  elements.providerAuthority.checked = false;
  elements.grantProviderConsent.disabled = true;
  return new Promise((resolve) => {
    pendingProviderConsent = { provider, resolve };
    renderPendingProviderConsent();
    elements.providerConsentDialog.showModal();
  });
}

function revokeProviderConsent(provider) {
  const key = PROVIDER_CONSENT_KEYS[provider];
  if (!key) return;
  try { localStorage.removeItem(key); } catch { /* storage may be disabled */ }
  updatePrivacySettings();
  showToast(t('consentRevoked'));
}

function updatePrivacySettings() {
  const witGranted = providerConsentGranted('wit');
  const googleGranted = providerConsentGranted('google');
  elements.witConsentStatus.textContent = t(witGranted ? 'consentGranted' : 'consentNotGranted');
  elements.googleConsentStatus.textContent = t(googleGranted ? 'consentGranted' : 'consentNotGranted');
  elements.revokeWitConsent.disabled = !witGranted;
  elements.revokeGoogleConsent.disabled = !googleGranted;
}

function showProgress(key, value = null, params = {}) {
  const numericValue = Number(value);
  const determinate = value !== null && value !== undefined && Number.isFinite(numericValue);
  const percent = determinate ? Math.max(0, Math.min(100, Math.round(numericValue))) : null;
  state.progress = { active: true, key, params, value: percent };
  elements.progressLabel.textContent = t(key, params);
  elements.progressValue.textContent = determinate ? `${percent}%` : '';
  elements.progressBar.style.width = determinate ? `${percent}%` : '';
  elements.operationProgress.classList.remove('hidden');
  elements.operationProgress.classList.toggle('indeterminate', !determinate);
  if (determinate) elements.progressTrack.setAttribute('aria-valuenow', String(percent));
  else elements.progressTrack.removeAttribute('aria-valuenow');
  elements.progressTrack.setAttribute('aria-label', elements.progressLabel.textContent);
}

function hideProgress() {
  state.progress = { active: false, key: '', params: {}, value: null };
  elements.operationProgress.classList.add('hidden');
  elements.operationProgress.classList.remove('indeterminate');
  elements.progressTrack.removeAttribute('aria-valuenow');
  elements.progressBar.style.width = '0%';
}

function whisperDownloadProgress(event) {
  if (!state.busy || !WHISPER_MODES[state.mode]) return;
  if (event?.status === 'ready') {
    whisperDownloadState.displayedPercent = 100;
    showProgress('modelDownloadProgress', 100);
    return;
  }
  if (event?.status === 'initiate' || event?.status === 'download') {
    if (whisperDownloadState.displayedPercent > 0) showProgress('modelDownloadProgress', whisperDownloadState.displayedPercent);
    else showProgress('modelDownloadProgress');
    return;
  }
  if (event?.status !== 'progress' && event?.status !== 'done') return;

  const file = event.file || event.name || event.url || 'model';
  const previous = whisperDownloadState.files.get(file) || { loaded: 0, total: 0 };
  const total = Number(event.total);
  const loaded = Number(event.loaded);
  const fileProgress = {
    total: Number.isFinite(total) && total > 0 ? total : previous.total,
    loaded: Number.isFinite(loaded) && loaded >= 0 ? loaded : previous.loaded
  };
  if (event.status === 'done' && fileProgress.total > 0) fileProgress.loaded = fileProgress.total;
  whisperDownloadState.files.set(file, fileProgress);

  let loadedBytes = 0;
  let reportedBytes = 0;
  for (const progress of whisperDownloadState.files.values()) {
    loadedBytes += progress.loaded;
    reportedBytes += progress.total;
  }
  const estimatedBytes = WHISPER_MODES[state.mode].estimatedBytes;
  const denominator = Math.max(estimatedBytes, reportedBytes);
  const aggregate = denominator > 0 ? loadedBytes / denominator * 100 : 0;
  whisperDownloadState.displayedPercent = Math.min(99, Math.max(whisperDownloadState.displayedPercent, aggregate));
  showProgress('modelDownloadProgress', whisperDownloadState.displayedPercent);
}

function parakeetDownloadProgress(event) {
  if (!state.busy || state.mode !== PARAKEET_MODE) return;
  const file = event?.file || 'model';
  const previous = parakeetDownloadState.files.get(file) || { loaded: 0, total: 0 };
  const total = Number(event?.total);
  const loaded = Number(event?.loaded);
  parakeetDownloadState.files.set(file, {
    total: Number.isFinite(total) && total > 0 ? total : previous.total,
    loaded: Number.isFinite(loaded) && loaded >= 0 ? loaded : previous.loaded
  });

  let loadedBytes = 0;
  let reportedBytes = 0;
  for (const progress of parakeetDownloadState.files.values()) {
    loadedBytes += progress.loaded;
    reportedBytes += progress.total;
  }
  const denominator = Math.max(PARAKEET_CONFIG.estimatedBytes, reportedBytes);
  const aggregate = denominator > 0 ? loadedBytes / denominator * 100 : 0;
  parakeetDownloadState.displayedPercent = Math.min(99, Math.max(parakeetDownloadState.displayedPercent, aggregate));
  showProgress('modelDownloadProgress', parakeetDownloadState.displayedPercent);
}

function setStatus(key, type = '', params = {}) {
  state.status = { key, params, type };
  elements.statusText.textContent = t(key, params);
  elements.statusRow.className = `status-row ${type}`.trim();
  updateStatusRowVisibility();
}

function setRawStatus(message, type = 'error') {
  state.status = { raw: message, type };
  elements.statusText.textContent = message;
  elements.statusRow.className = `status-row ${type}`.trim();
  updateStatusRowVisibility();
}

function updateStatusRowVisibility() {
  const languagePackExplainsStatus = state.mode === 'webspeech'
    && state.webSpeechAvailability !== 'available';
  elements.statusRow.classList.toggle('hidden', languagePackExplainsStatus);
}

function formatBytes(bytes) {
  if (!Number.isFinite(bytes)) return t('audioFile');
  const units = ['B', 'KB', 'MB', 'GB'];
  const index = Math.min(Math.floor(Math.log(Math.max(bytes, 1)) / Math.log(1024)), units.length - 1);
  return `${(bytes / (1024 ** index)).toFixed(index ? 1 : 0)} ${units[index]}`;
}

function formatTranscriptionDuration(milliseconds) {
  const seconds = Math.max(0, milliseconds / 1000);
  if (seconds < 60) {
    return `${new Intl.NumberFormat(state.language, { maximumFractionDigits: 1 }).format(seconds)} s`;
  }
  const roundedSeconds = Math.round(seconds);
  const minutes = Math.floor(roundedSeconds / 60);
  const remainingSeconds = roundedSeconds % 60;
  return `${minutes} min ${String(remainingSeconds).padStart(2, '0')} s`;
}

function updateFileDetails() {
  if (!state.file) return;
  elements.fileDetails.textContent = `${formatBytes(state.file.size)} · ${state.file.type || t(state.isVideo ? 'videoFile' : 'audioFile')}`;
}

function modeIsReady() {
  if (state.mode === 'external') return Boolean(state.clientToken);
  if (WHISPER_MODES[state.mode]) return state.webGpuReady;
  if (state.mode === PARAKEET_MODE) return supportsParakeetTranscription;
  return supportsWebSpeechTranscription && state.localReadyLanguages.has(state.language);
}

function updateTranscribeAvailability() {
  elements.transcribe.disabled = !state.file || state.busy || !modeIsReady();
}

function updateModeAvailabilityUi() {
  const labelKeys = {
    external: 'externalMode',
    ...Object.fromEntries(Object.entries(WHISPER_MODES).map(([mode, config]) => [mode, config.labelKey])),
    [PARAKEET_MODE]: PARAKEET_CONFIG.labelKey,
    webspeech: 'webSpeechMode'
  };
  for (const [mode, option] of Object.entries(elements.modeOptions)) {
    const availability = state.modeAvailability[mode];
    option.disabled = mode === 'webspeech' ? false : availability !== true;
    const statuses = [];
    if (state.modeInstalled[mode]) statuses.push(t('installedSuffix'));
    if (availability === false) statuses.push(t('unavailableSuffix'));
    else if (availability === null) statuses.push(t('checkingSuffix'));
    const suffix = statuses.length ? ` — ${statuses.join(' · ')}` : '';
    option.textContent = `${t(labelKeys[mode])}${suffix}`;
  }
}

function webSpeechLanguage() {
  return state.language === 'de'
    ? { code: 'de-DE', name: t('german') }
    : { code: 'en-US', name: t('english') };
}

function updateLanguagePackUi() {
  const { code, name: language } = webSpeechLanguage();
  const status = supportsWebSpeechTranscription ? state.webSpeechAvailability : 'unsupported';
  const keyByStatus = {
    checking: 'languagePackChecking',
    available: 'languagePackAvailable',
    downloadable: 'languagePackDownloadable',
    downloading: 'languagePackDownloading',
    unavailable: 'languagePackUnavailable',
    unsupported: 'languagePackApiUnavailable'
  };
  const hidden = state.mode === 'webspeech' ? '' : ' hidden';
  elements.languagePackStatus.className = `language-pack-status ${state.webSpeechError ? 'error' : status}${hidden}`;
  elements.languagePackStatusText.textContent = state.webSpeechError || t(keyByStatus[status] || 'languagePackUnavailable', { language, code });
  const canInstall = status === 'downloadable';
  elements.installLanguagePack.classList.toggle('hidden', !canInstall && !state.webSpeechInstalling);
  elements.installLanguagePack.disabled = state.webSpeechInstalling;
  elements.installLanguagePack.textContent = state.webSpeechInstalling
    ? t('languagePackDownloading', { language, code })
    : t('installLanguagePack', { language });
}

function updateModeUi() {
  updateModeAvailabilityUi();
  elements.transcriptionMode.value = state.mode;
  const hintKey = WHISPER_MODES[state.mode]
    ? 'transformersModeHint'
    : state.mode === PARAKEET_MODE
      ? 'parakeetModeHint'
      : state.mode === 'webspeech' ? 'webSpeechModeHint' : 'externalModeHint';
  elements.modeHint.textContent = t(hintKey);
  updateLanguagePackUi();
  updateStatusRowVisibility();
  updateTranscribeAvailability();
}

function whisperModelFilenames(config) {
  const suffix = (dtype) => dtype === 'fp32' ? '' : `_${dtype}`;
  return [
    `onnx/encoder_model${suffix(config.dtype.encoder_model)}.onnx`,
    `onnx/decoder_model_merged${suffix(config.dtype.decoder_model_merged)}.onnx`
  ];
}

async function checkInstalledWhisperModes() {
  const installed = Object.fromEntries(Object.keys(WHISPER_MODES).map((mode) => [mode, false]));
  if (!('caches' in window)) return installed;
  try {
    const cache = await caches.open(WHISPER_CACHE_KEY);
    const urls = (await cache.keys()).map((request) => decodeURI(request.url));
    for (const [mode, config] of Object.entries(WHISPER_MODES)) {
      const modelRoot = `/${config.model}/resolve/${config.revision}/`;
      installed[mode] = whisperModelFilenames(config).every((filename) => urls.some((url) => url.includes(`${modelRoot}${filename}`)));
    }
  } catch { /* cache access may be disabled */ }
  return installed;
}

async function checkInstalledParakeetMode() {
  if (!('indexedDB' in window) || typeof indexedDB.databases !== 'function') return false;
  try {
    const databases = await indexedDB.databases();
    if (!databases.some((database) => database.name === 'parakeet-cache-db')) return false;
    const db = await new Promise((resolve, reject) => {
      const request = indexedDB.open('parakeet-cache-db');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      if (!db.objectStoreNames.contains('file-store')) return false;
      const keys = await new Promise((resolve, reject) => {
        const request = db.transaction('file-store', 'readonly').objectStore('file-store').getAllKeys();
        request.onsuccess = () => resolve(request.result.map(String));
        request.onerror = () => reject(request.error);
      });
      const revisionKey = `hf-${PARAKEET_CONFIG.model}-${PARAKEET_CONFIG.revision}-`;
      return ['encoder-model.int8.onnx', 'decoder_joint-model.int8.onnx', 'vocab.txt']
        .every((filename) => keys.some((key) => key.includes(revisionKey) && key.endsWith(filename)));
    } finally {
      db.close();
    }
  } catch { return false; }
}

async function checkInstalledLocalModes() {
  const [whisperModes, parakeetInstalled] = await Promise.all([
    checkInstalledWhisperModes(),
    checkInstalledParakeetMode()
  ]);
  return { ...whisperModes, [PARAKEET_MODE]: parakeetInstalled };
}

async function checkModeAvailability() {
  const language = state.language;
  state.webSpeechAvailability = supportsWebSpeechTranscription ? 'checking' : 'unsupported';
  state.webSpeechError = '';
  state.modeAvailability = { external: Boolean(state.clientToken), 'whisper-small': null, 'whisper-medium': null, 'whisper-large': null, [PARAKEET_MODE]: supportsParakeetTranscription, webspeech: null };
  updateModeAvailabilityUi();

  const webGpuCheck = navigator.gpu
    ? navigator.gpu.requestAdapter().then(Boolean).catch(() => false)
    : Promise.resolve(false);
  const webSpeechCheck = supportsWebSpeechTranscription
    ? LocalSpeechRecognition.available({ langs: [language === 'de' ? 'de-DE' : 'en-US'], processLocally: true })
      .catch((error) => ({ error }))
    : Promise.resolve('unsupported');
  const installationCheck = checkInstalledLocalModes();
  const [webGpuAvailable, webSpeechResult, installedModes] = await Promise.all([webGpuCheck, webSpeechCheck, installationCheck]);
  if (state.language !== language) return checkModeAvailability();

  const webSpeechAvailable = typeof webSpeechResult === 'string' && webSpeechResult !== 'unavailable' && webSpeechResult !== 'unsupported';
  state.webSpeechAvailability = typeof webSpeechResult === 'string' ? webSpeechResult : 'unavailable';
  state.webSpeechError = webSpeechResult?.error ? `${webSpeechResult.error.name || t('languagePackInstallFailed')}: ${webSpeechResult.error.message || t('localUnsupported')}` : '';
  if (state.webSpeechAvailability === 'available') state.localReadyLanguages.add(language);
  else state.localReadyLanguages.delete(language);

  state.webGpuReady = webGpuAvailable;
  state.modeInstalled = { ...state.modeInstalled, ...installedModes, webspeech: state.webSpeechAvailability === 'available' };
  for (const mode of Object.keys(WHISPER_MODES)) state.modeAvailability[mode] = webGpuAvailable;
  state.modeAvailability[PARAKEET_MODE] = supportsParakeetTranscription;
  state.modeAvailability.webspeech = webSpeechAvailable;
  const availableModes = MODE_ORDER.filter((mode) => state.modeAvailability[mode]);
  const previousMode = state.mode;
  if (!state.modeAvailability[state.mode] && availableModes.length) state.mode = availableModes[0];
  updateModeUi();
  if (!availableModes.length) setStatus('noModeAvailable', 'error');
  else if (state.mode !== previousMode) setStatus(state.file ? 'ready' : 'chooseFile', state.file ? 'active' : '');
}

function updateInstallUi() {
  const installed = isStandalone || state.installed;
  const details = $('#installDetails');
  const wasInstalled = details.classList.contains('installed');
  details.classList.toggle('installed', installed);
  if (installed && !wasInstalled) details.open = false;
  if (!installed) details.open = true;

  if (installed) {
    elements.installButton.textContent = t('installed');
    elements.installButton.disabled = true;
    if (isIos) $('#iosHelpButton').classList.remove('hidden');
    return;
  }
  if (!isIos) return;
  $('#installTitle').textContent = t(installed ? 'iosInstalledTitle' : 'iosAddTitle');
  $('#installDescription').textContent = t('iosInstallDescription');
  elements.installButton.textContent = t(installed ? 'installed' : 'iosShowSteps');
  elements.installButton.disabled = installed;
  $('#iosHelpButton').classList.remove('hidden');
}

function updatePlatformGuide() {
  if (isIos) {
    $('[data-i18n="builtForPhone"]').textContent = t('iosBuiltForPhone');
    $('[data-i18n="threeTaps"]').textContent = t('iosThreeTaps');
    $('#stepOneText').textContent = t('iosInstallStep');
    $('#stepTwoTitle').textContent = t('iosShareTitle');
    $('#stepTwoText').textContent = t('iosShareStep');
    $('#stepThreeText').textContent = t('iosReadStep');
    return;
  }
  if (isAndroid) {
    $('[data-i18n="builtForPhone"]').textContent = t('androidBuiltForPhone');
    $('#stepOneText').textContent = t('androidInstallStep');
    $('#stepTwoText').textContent = t('androidShareStep');
    $('#stepThreeText').textContent = t('androidReadStep');
  }
}

function applyTranslations() {
  document.documentElement.lang = state.language;
  document.title = t('pageTitle');
  $('#metaDescription').content = t('metaDescription');
  document.querySelectorAll('[data-i18n]').forEach((element) => { element.textContent = t(element.dataset.i18n); });
  document.querySelectorAll('[data-i18n-aria-label]').forEach((element) => { element.setAttribute('aria-label', t(element.dataset.i18nAriaLabel)); });
  elements.languageSelect.value = state.language;
  elements.privacyLanguageSelect.value = state.language;
  renderPendingProviderConsent();
  updatePrivacySettings();
  if (state.status.raw) elements.statusText.textContent = state.status.raw;
  else elements.statusText.textContent = t(state.status.key, state.status.params);
  if (state.progress.active) showProgress(state.progress.key, state.progress.value, state.progress.params);
  updateFileDetails();
  updateModeUi();
  updateInstallUi();
  updatePlatformGuide();
}

function selectWitApp() {
  const config = state.witApps?.[state.language];
  if (!config || typeof config.ClientAccessToken !== 'string' || !config.ClientAccessToken.trim()) {
    state.clientToken = '';
    updateTranscribeAvailability();
    if (state.mode === 'external') setStatus('configMissing', 'error');
    return;
  }
  state.clientToken = config.ClientAccessToken.trim();
  updateTranscribeAvailability();
  if (state.mode === 'external') setStatus(state.file ? 'ready' : 'chooseFile', state.file ? 'active' : '');
}

function setLanguage(language, persist = true) {
  state.language = SUPPORTED_LANGUAGES.includes(language) ? language : 'en';
  if (persist) {
    try { localStorage.setItem('voiceink.language', state.language); } catch { /* storage may be disabled */ }
  }
  applyTranslations();
  if (state.witApps) selectWitApp();
}

function initialLanguage() {
  try {
    const saved = localStorage.getItem('voiceink.language');
    if (SUPPORTED_LANGUAGES.includes(saved)) return saved;
  } catch { /* storage may be disabled */ }
  const browserLanguage = (navigator.languages?.[0] || navigator.language || 'en').toLowerCase();
  return browserLanguage.startsWith('de') ? 'de' : 'en';
}

function initialTranscriptionMode() {
  try {
    const saved = localStorage.getItem(MODE_STORAGE_KEY);
    if (MODE_ORDER.includes(saved)) return saved;
  } catch { /* storage may be disabled */ }
  return 'external';
}

function fileIsVideo(file) {
  return Boolean(file && (file.type.startsWith('video/') || VIDEO_FILE_PATTERN.test(file.name)));
}

function fileIsSupported(file) {
  return Boolean(file && (
    file.type.startsWith('audio/')
    || file.type.startsWith('video/')
    || AUDIO_FILE_PATTERN.test(file.name)
    || VIDEO_FILE_PATTERN.test(file.name)
  ));
}

function selectFile(file) {
  if (!fileIsSupported(file)) {
    setStatus('unsupportedFile', 'error');
    return false;
  }
  const isVideo = fileIsVideo(file);
  if (file.size > (isVideo ? MAX_VIDEO_BYTES : MAX_AUDIO_BYTES)) {
    setStatus(isVideo ? 'videoTooLarge' : 'audioTooLarge', 'error');
    return false;
  }
  if (state.objectUrl) URL.revokeObjectURL(state.objectUrl);
  state.file = file;
  state.isVideo = isVideo;
  state.objectUrl = URL.createObjectURL(file);
  const activePlayer = isVideo ? elements.videoPlayer : elements.audioPlayer;
  const inactivePlayer = isVideo ? elements.audioPlayer : elements.videoPlayer;
  inactivePlayer.pause();
  inactivePlayer.removeAttribute('src');
  inactivePlayer.classList.add('hidden');
  activePlayer.src = state.objectUrl;
  activePlayer.classList.remove('hidden');
  elements.fileName.textContent = file.name || (isVideo ? 'whatsapp-video.mp4' : t('whatsappFile'));
  updateFileDetails();
  elements.dropZone.classList.add('hidden');
  elements.audioCard.classList.remove('hidden');
  updateTranscribeAvailability();
  setStatus(modeIsReady() ? 'ready' : state.mode === 'external' ? 'loadingConfig' : 'localPreparing', 'active');
  return true;
}

function clearFile() {
  if (state.objectUrl) URL.revokeObjectURL(state.objectUrl);
  state.file = null;
  state.objectUrl = null;
  state.isVideo = false;
  elements.audioPlayer.pause();
  elements.videoPlayer.pause();
  elements.audioPlayer.removeAttribute('src');
  elements.videoPlayer.removeAttribute('src');
  elements.audioPlayer.classList.remove('hidden');
  elements.videoPlayer.classList.add('hidden');
  elements.fileInput.value = '';
  elements.dropZone.classList.remove('hidden');
  elements.audioCard.classList.add('hidden');
  updateTranscribeAvailability();
  setStatus('chooseFile');
}

async function loadWitApps() {
  try {
    const response = await fetch('app.json', { cache: 'no-store' });
    if (!response.ok) throw new Error(`app.json: ${response.status}`);
    const config = await response.json();
    if (!config || typeof config !== 'object') throw new Error('app.json');
    state.witApps = config;
    selectWitApp();
  } catch (error) {
    state.clientToken = '';
    updateTranscribeAvailability();
    if (state.mode === 'external') setRawStatus(`${t('configUnavailable')}: ${error.message}`);
  }
}

function parseWitPayloads(raw) {
  const payloads = [];
  let start = -1;
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let index = 0; index < raw.length; index += 1) {
    const character = raw[index];
    if (start === -1) {
      if (character === '{') { start = index; depth = 1; }
      continue;
    }
    if (inString) {
      if (escaped) escaped = false;
      else if (character === '\\') escaped = true;
      else if (character === '"') inString = false;
      continue;
    }
    if (character === '"') inString = true;
    else if (character === '{') depth += 1;
    else if (character === '}') {
      depth -= 1;
      if (depth === 0) {
        try { payloads.push(JSON.parse(raw.slice(start, index + 1))); } catch { /* ignore incomplete payload */ }
        start = -1;
      }
    }
  }
  return payloads;
}

function extractText(payloads) {
  const finals = payloads.filter((item) => item.type === 'FINAL_TRANSCRIPTION' && item.text?.trim()).map((item) => item.text.trim());
  if (finals.length) return finals.join(' ').replace(/\s+/g, ' ').trim();
  const latest = [...payloads].reverse().find((item) => item.text?.trim());
  return latest ? latest.text.trim() : '';
}

async function summarize(text) {
  if (!(await requestProviderConsent('google'))) return;
  const prompt = `Fasse folgenden Text kurz auf Deutsch zusammen (TL;DR):\n\n${text}`;
  const url = `https://www.google.com/search?udm=50&q=${encodeURIComponent(prompt)}`;

  window.open(url, '_blank', 'noopener,noreferrer');
}

function getWitContentType(file) {
  const suppliedType = (file.type || '').split(';', 1)[0].trim().toLowerCase();
  const isOpus = /\.(opus|ogg|oga)$/i.test(file.name) || ['audio/opus', 'audio/ogg', 'application/ogg'].includes(suppliedType);
  return isOpus ? 'audio/opus' : (suppliedType || 'audio/ogg');
}

function webSpeechOptions() {
  return { langs: [webSpeechLanguage().code], processLocally: true };
}

async function ensureWebSpeechReady() {
  if (!supportsWebSpeechTranscription) throw new Error(t('localUnsupported'));
  if (state.localReadyLanguages.has(state.language)) return;
  setStatus('localPreparing', 'active');
  const options = webSpeechOptions();
  const availability = await LocalSpeechRecognition.available(options);
  state.webSpeechAvailability = availability;
  updateLanguagePackUi();
  if (availability === 'unavailable') throw new Error(t('languagePackUnavailable', { language: webSpeechLanguage().name, code: webSpeechLanguage().code }));
  if (availability !== 'available') throw new Error(t('languagePackInstallFirst', { language: webSpeechLanguage().name }));
  state.localReadyLanguages.add(state.language);
  state.modeInstalled.webspeech = true;
  updateModeAvailabilityUi();
  setStatus('localReady', 'active');
}

async function installWebSpeechLanguagePack() {
  if (!supportsWebSpeechTranscription || state.webSpeechInstalling) return;
  const language = state.language;
  const { code, name } = webSpeechLanguage();
  state.webSpeechInstalling = true;
  state.webSpeechAvailability = 'downloading';
  state.webSpeechError = '';
  updateLanguagePackUi();
  setStatus('localDownloading', 'active');
  showProgress('languagePackProgress');
  try {
    const installed = await LocalSpeechRecognition.install({ langs: [code], processLocally: true });
    if (!installed) throw new Error(t('languagePackInstallFailed'));
    if (state.language !== language) return;
    const availability = await LocalSpeechRecognition.available({ langs: [code], processLocally: true });
    state.webSpeechAvailability = availability;
    if (availability !== 'available') throw new Error(`${t('languagePackInstallFailed')}: ${availability}`);
    state.localReadyLanguages.add(language);
    state.modeAvailability.webspeech = true;
    state.modeInstalled.webspeech = true;
    setStatus('localReady', 'active');
  } catch (error) {
    if (state.language !== language) return;
    const detail = [error.name !== 'Error' ? error.name : '', error.message].filter(Boolean).join(': ');
    state.webSpeechError = `${t('languagePackInstallFailed')} (${code})${detail ? `: ${detail}` : ''}`;
    state.webSpeechAvailability = 'downloadable';
    setRawStatus(state.webSpeechError);
  } finally {
    state.webSpeechInstalling = false;
    hideProgress();
    if (state.language === language) updateModeUi();
  }
}

async function setTranscriptionMode(mode) {
  const requestedMode = MODE_ORDER.includes(mode) ? mode : 'external';
  if (requestedMode !== 'webspeech' && state.modeAvailability[requestedMode] !== true) {
    setStatus(WHISPER_MODES[requestedMode] ? 'webGpuUnavailable' : requestedMode === 'external' ? 'configMissing' : 'localUnsupported', 'error');
    updateModeUi();
    return;
  }
  state.mode = requestedMode;
  try { localStorage.setItem(MODE_STORAGE_KEY, state.mode); } catch { /* storage may be disabled */ }
  updateModeUi();
  if (state.mode === 'external') {
    setStatus(state.file ? (state.clientToken ? 'ready' : 'configMissing') : 'chooseFile', state.file && state.clientToken ? 'active' : state.file ? 'error' : '');
    return;
  }
  if (WHISPER_MODES[state.mode]) {
    if (!state.webGpuReady) {
      setStatus('webGpuUnavailable', 'error');
      for (const whisperMode of Object.keys(WHISPER_MODES)) state.modeAvailability[whisperMode] = false;
      state.mode = MODE_ORDER.find((candidate) => state.modeAvailability[candidate]) || 'external';
      updateModeUi();
      return;
    }
    setStatus(state.file ? 'ready' : 'chooseFile', state.file ? 'active' : '');
    return;
  }
  if (state.mode === PARAKEET_MODE) {
    setStatus(state.file ? 'ready' : 'chooseFile', state.file ? 'active' : '');
    return;
  }
  elements.transcriptionMode.disabled = true;
  try {
    await ensureWebSpeechReady();
    if (!state.file) setStatus('chooseFile');
  } catch (error) {
    setRawStatus(error.message || t('localUnsupported'));
  } finally {
    elements.transcriptionMode.disabled = false;
    updateModeUi();
  }
}

function initialTransformersModuleUrl() {
  try {
    if (localStorage.getItem(TRANSFORMERS_FALLBACK_STORAGE_KEY) === '4.2.0') return TRANSFORMERS_FALLBACK_MODULE_URL;
  } catch { /* storage may be disabled */ }
  return TRANSFORMERS_MODULE_URL;
}

function isWhisperDeferredDispatchError(error) {
  return String(error?.message || error).includes('No cached or pending pipeline for deferred dispatch');
}

async function enableWhisperCompatibilityFallback() {
  if (transformersModuleUrl === TRANSFORMERS_FALLBACK_MODULE_URL) return;
  const previousPipelinePromise = whisperPipelinePromise;
  whisperPipelinePromise = null;
  whisperPipelineModel = '';
  const previousPipeline = await previousPipelinePromise?.catch(() => null);
  try { await previousPipeline?.dispose?.(); } catch { /* discard the failed WebGPU pipeline */ }
  transformersModulePromise = null;
  transformersModuleUrl = TRANSFORMERS_FALLBACK_MODULE_URL;
  try { localStorage.setItem(TRANSFORMERS_FALLBACK_STORAGE_KEY, '4.2.0'); } catch { /* storage may be disabled */ }
}

async function getWhisperPipeline() {
  if (!navigator.gpu || !state.webGpuReady) throw new Error(t('webGpuUnavailable'));
  const modelConfig = WHISPER_MODES[state.mode];
  if (!modelConfig) throw new Error(t('localUnsupported'));
  const { model } = modelConfig;
  showProgress('preparingModel');
  if (!transformersModulePromise) transformersModulePromise = import(transformersModuleUrl);
  const transformers = await transformersModulePromise;
  transformers.env.useBrowserCache = true;
  transformers.env.cacheKey = WHISPER_CACHE_KEY;
  transformers.env.allowLocalModels = false;
  if (!whisperPipelinePromise || whisperPipelineModel !== model) {
    if (whisperPipelinePromise) {
      const previousPipeline = await whisperPipelinePromise.catch(() => null);
      await previousPipeline?.dispose?.();
    }
    whisperPipelineModel = model;
    whisperDownloadState = { model, files: new Map(), displayedPercent: 0 };
    whisperPipelinePromise = transformers.pipeline('automatic-speech-recognition', model, {
      device: 'webgpu',
      revision: modelConfig.revision,
      dtype: modelConfig.dtype,
      progress_callback: whisperDownloadProgress
    }).catch((error) => {
      whisperPipelinePromise = null;
      whisperPipelineModel = '';
      throw error;
    });
  }
  const pipeline = await whisperPipelinePromise;
  const installedMode = Object.entries(WHISPER_MODES).find(([, config]) => config.model === model)?.[0];
  if (installedMode) {
    state.modeInstalled[installedMode] = true;
    updateModeAvailabilityUi();
  }
  return pipeline;
}

async function getParakeetModel() {
  if (!supportsParakeetTranscription) throw new Error(t('localUnsupported'));
  showProgress('preparingModel');
  if (!parakeetModulePromise) parakeetModulePromise = import(PARAKEET_MODULE_URL);
  const parakeet = await parakeetModulePromise;
  if (!parakeetModelPromise) {
    parakeetDownloadState = { model: PARAKEET_CONFIG.model, files: new Map(), displayedPercent: 0 };
    parakeetModelPromise = parakeet.fromHub(PARAKEET_CONFIG.model, {
      revision: PARAKEET_CONFIG.revision,
      backend: 'wasm',
      encoderQuant: 'int8',
      decoderQuant: 'int8',
      preprocessorBackend: 'js',
      progress: parakeetDownloadProgress
    }).catch((error) => {
      parakeetModelPromise = null;
      throw error;
    });
  }
  const model = await parakeetModelPromise;
  state.modeInstalled[PARAKEET_MODE] = true;
  updateModeAvailabilityUi();
  return model;
}

function selectedAudioDuration() {
  const player = state.isVideo ? elements.videoPlayer : elements.audioPlayer;
  const knownDuration = Number(player.duration);
  if (Number.isFinite(knownDuration) && knownDuration > 0) return Promise.resolve(knownDuration);
  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      player.removeEventListener('loadedmetadata', finish);
      player.removeEventListener('error', finish);
      const duration = Number(player.duration);
      resolve(Number.isFinite(duration) && duration > 0 ? duration : null);
    };
    const timeout = setTimeout(finish, 4000);
    player.addEventListener('loadedmetadata', finish, { once: true });
    player.addEventListener('error', finish, { once: true });
    player.load();
  });
}

function writeWavHeader(view, frameCount, sampleRate) {
  const writeText = (offset, value) => {
    for (let index = 0; index < value.length; index += 1) view.setUint8(offset + index, value.charCodeAt(index));
  };
  writeText(0, 'RIFF');
  view.setUint32(4, 36 + frameCount * 2, true);
  writeText(8, 'WAVE');
  writeText(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeText(36, 'data');
  view.setUint32(40, frameCount * 2, true);
}

function encodeWitWavChunk(audioBuffer, startSeconds, durationSeconds) {
  const sourceRate = audioBuffer.sampleRate;
  const sourceStart = Math.floor(startSeconds * sourceRate);
  const frameCount = Math.ceil(durationSeconds * WIT_SAMPLE_RATE);
  const channels = Array.from({ length: audioBuffer.numberOfChannels }, (_, index) => audioBuffer.getChannelData(index));
  const output = new ArrayBuffer(44 + frameCount * 2);
  const view = new DataView(output);
  writeWavHeader(view, frameCount, WIT_SAMPLE_RATE);

  for (let frame = 0; frame < frameCount; frame += 1) {
    const sourcePosition = sourceStart + frame * sourceRate / WIT_SAMPLE_RATE;
    const left = Math.min(Math.floor(sourcePosition), audioBuffer.length - 1);
    const right = Math.min(left + 1, audioBuffer.length - 1);
    const fraction = sourcePosition - left;
    let sample = 0;
    for (const channel of channels) sample += channel[left] + (channel[right] - channel[left]) * fraction;
    sample = Math.max(-1, Math.min(1, sample / channels.length));
    view.setInt16(44 + frame * 2, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
  }
  return new Blob([output], { type: 'audio/wav' });
}

async function prepareMediaForTranscription(file) {
  if (!fileIsVideo(file)) return { file, duration: null };
  if (!AudioContextClass) throw new Error(t('videoAudioExtractionFailed'));
  showProgress('extractingVideoAudio');
  const context = new AudioContextClass();
  try {
    const audioBuffer = await context.decodeAudioData(await file.arrayBuffer());
    if (!audioBuffer.duration || !audioBuffer.numberOfChannels) throw new Error(t('videoAudioExtractionFailed'));
    await new Promise((resolve) => requestAnimationFrame(resolve));
    const wav = encodeWitWavChunk(audioBuffer, 0, audioBuffer.duration);
    const baseName = (file.name || 'whatsapp-video').replace(/\.[^.]+$/, '');
    return {
      file: new File([wav], `${baseName}.wav`, { type: 'audio/wav', lastModified: file.lastModified || Date.now() }),
      duration: audioBuffer.duration
    };
  } catch (error) {
    const detail = error?.message && error.message !== t('videoAudioExtractionFailed') ? `: ${error.message}` : '';
    throw new Error(`${t('videoAudioExtractionFailed')}${detail}`);
  } finally {
    await context.close().catch(() => {});
  }
}

function quietWitSplit(audioBuffer, startSeconds, maximumEndSeconds) {
  const channel = audioBuffer.getChannelData(0);
  const sampleRate = audioBuffer.sampleRate;
  const searchStart = Math.max(startSeconds, maximumEndSeconds - WIT_SPLIT_SEARCH_SECONDS);
  const windowFrames = Math.max(1, Math.floor(sampleRate * 0.04));
  const stepFrames = Math.max(1, Math.floor(sampleRate * 0.02));
  let quietestFrame = Math.floor(maximumEndSeconds * sampleRate);
  let quietestLevel = Infinity;
  for (let frame = Math.floor(searchStart * sampleRate); frame + windowFrames < audioBuffer.length && frame / sampleRate < maximumEndSeconds; frame += stepFrames) {
    let level = 0;
    for (let offset = 0; offset < windowFrames; offset += 8) level += Math.abs(channel[frame + offset]);
    if (level < quietestLevel) {
      quietestLevel = level;
      quietestFrame = frame + Math.floor(windowFrames / 2);
    }
  }
  return Math.max(startSeconds + 1, Math.min(maximumEndSeconds, quietestFrame / sampleRate));
}

async function createWitAudioChunks(file) {
  if (!AudioContextClass) throw new Error(t('longAudioDecodeFailed'));
  showProgress('preparingAudioChunks');
  const context = new AudioContextClass();
  try {
    const audioBuffer = await context.decodeAudioData(await file.arrayBuffer());
    const segments = [];
    let start = 0;
    while (start < audioBuffer.duration) {
      const maximumEnd = Math.min(start + WIT_CHUNK_SECONDS, audioBuffer.duration);
      const end = maximumEnd < audioBuffer.duration ? quietWitSplit(audioBuffer, start, maximumEnd) : maximumEnd;
      segments.push({ start, duration: end - start });
      start = end;
    }
    const chunks = [];
    for (const segment of segments) {
      await new Promise((resolve) => requestAnimationFrame(resolve));
      chunks.push(encodeWitWavChunk(audioBuffer, segment.start, segment.duration));
      showProgress('preparingAudioChunks', chunks.length / segments.length * 100);
    }
    return chunks;
  } catch (error) {
    throw new Error(`${t('longAudioDecodeFailed')}: ${error.message}`);
  } finally {
    await context.close().catch(() => {});
  }
}

function uploadWitAudio(body, contentType, index, total) {
  const token = state.clientToken;
  const chunked = total > 1;
  const params = { current: index + 1, total };
  const uploadKey = chunked ? 'audioChunkUploadProgress' : 'audioUploadProgress';
  const processingKey = chunked ? 'processingAudioChunk' : 'awaitingTranscription';
  showProgress(uploadKey, index / total * 100, params);
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open('POST', 'https://api.wit.ai/dictation?v=20240304');
    request.setRequestHeader('Authorization', `Bearer ${token}`);
    request.setRequestHeader('Content-Type', contentType);
    request.upload.addEventListener('progress', (event) => {
      const chunkProgress = event.lengthComputable ? event.loaded / event.total : 0;
      showProgress(uploadKey, (index + chunkProgress) / total * 100, params);
    });
    request.upload.addEventListener('load', () => showProgress(processingKey, (index + 1) / total * 100, params));
    request.addEventListener('load', () => {
      const raw = request.responseText || '';
      if (request.status < 200 || request.status >= 300) {
        let detail = t('witReturned', { status: request.status });
        try { detail = JSON.parse(raw).error || detail; } catch { /* use status */ }
        reject(new Error(detail));
        return;
      }
      resolve(extractText(parseWitPayloads(raw)));
    });
    request.addEventListener('error', () => reject(new TypeError(t('failed'))));
    request.addEventListener('abort', () => reject(new Error(t('failed'))));
    request.send(body);
  });
}

async function transcribeExternally(file, knownDuration = null) {
  if (!state.clientToken) throw new Error(t('configMissing'));
  const duration = knownDuration ?? await selectedAudioDuration();
  const requiresChunkPreparation = duration === null || duration > WIT_CHUNK_SECONDS;
  const bodies = requiresChunkPreparation ? await createWitAudioChunks(file) : [file];
  const contentType = requiresChunkPreparation ? 'audio/wav' : getWitContentType(file);
  const transcripts = [];
  let durationMs = 0;
  for (let index = 0; index < bodies.length; index += 1) {
    try {
      const startedAt = performance.now();
      const transcript = await uploadWitAudio(bodies[index], contentType, index, bodies.length);
      durationMs += performance.now() - startedAt;
      transcripts.push(transcript);
    } catch (error) {
      if (bodies.length === 1) throw error;
      throw new Error(`${t('audioChunkFailed', { current: index + 1, total: bodies.length })}: ${error.message}`);
    }
  }
  return {
    text: transcripts.filter(Boolean).join(' ').replace(/\s+/g, ' ').trim(),
    durationMs
  };
}

async function transcribeWithWhisper(file) {
  setStatus('whisperLoading', 'active');
  let whisper = await getWhisperPipeline();
  setStatus('whisperTranscribing', 'active');
  showProgress('localTranscriptionProgress');
  const url = file === state.file ? state.objectUrl : URL.createObjectURL(file);
  const run = (pipeline) => pipeline(url, {
    language: state.language === 'de' ? 'german' : 'english',
    task: 'transcribe', chunk_length_s: 30, stride_length_s: 5
  });
  let durationMs = 0;
  const runMeasured = async (pipeline) => {
    const startedAt = performance.now();
    try {
      return await run(pipeline);
    } finally {
      durationMs += performance.now() - startedAt;
    }
  };
  try {
    let result;
    try {
      result = await runMeasured(whisper);
    } catch (error) {
      if (!isWhisperDeferredDispatchError(error) || transformersModuleUrl === TRANSFORMERS_FALLBACK_MODULE_URL) throw error;
      setStatus('whisperCompatibilityRetry', 'active');
      showProgress('preparingModel');
      await enableWhisperCompatibilityFallback();
      whisper = await getWhisperPipeline();
      setStatus('whisperTranscribing', 'active');
      showProgress('localTranscriptionProgress');
      result = await runMeasured(whisper);
    }
    return { text: result?.text?.trim() || '', durationMs };
  } finally {
    if (file !== state.file) URL.revokeObjectURL(url);
  }
}

async function decodeToMonoPcm(file, sampleRate = 16000) {
  if (!AudioContextClass) throw new Error(t('localUnsupported'));
  const context = new AudioContextClass();
  try {
    const audioBuffer = await context.decodeAudioData(await file.arrayBuffer());
    if (!audioBuffer.length || !audioBuffer.numberOfChannels) throw new Error(t('localDecodeFailed'));
    const channels = Array.from({ length: audioBuffer.numberOfChannels }, (_, index) => audioBuffer.getChannelData(index));
    const frameCount = Math.ceil(audioBuffer.duration * sampleRate);
    const output = new Float32Array(frameCount);
    for (let frame = 0; frame < frameCount; frame += 1) {
      const sourcePosition = frame * audioBuffer.sampleRate / sampleRate;
      const left = Math.min(Math.floor(sourcePosition), audioBuffer.length - 1);
      const right = Math.min(left + 1, audioBuffer.length - 1);
      const fraction = sourcePosition - left;
      let sample = 0;
      for (const channel of channels) sample += channel[left] + (channel[right] - channel[left]) * fraction;
      output[frame] = Math.max(-1, Math.min(1, sample / channels.length));
    }
    return output;
  } catch (error) {
    if (error?.message === t('localDecodeFailed')) throw error;
    throw new Error(`${t('localDecodeFailed')}: ${error.message}`);
  } finally {
    await context.close().catch(() => {});
  }
}

async function transcribeWithParakeet(file) {
  setStatus('parakeetLoading', 'active');
  const [parakeet, pcm] = await Promise.all([
    getParakeetModel(),
    decodeToMonoPcm(file)
  ]);
  setStatus('parakeetTranscribing', 'active');
  showProgress('localTranscriptionProgress');
  const startedAt = performance.now();
  const result = await parakeet.transcribeLongAudio(pcm, 16000);
  return {
    text: result?.text?.trim() || '',
    durationMs: performance.now() - startedAt
  };
}

async function transcribeWithWebSpeech(file) {
  await ensureWebSpeechReady();
  showProgress('localTranscriptionProgress');
  if (!AudioContextClass) throw new Error(t('localUnsupported'));
  const context = new AudioContextClass();
  let source;
  let recognition;
  let track;
  let timeout;
  try {
    await context.resume();
    let audioBuffer;
    try { audioBuffer = await context.decodeAudioData(await file.arrayBuffer()); }
    catch { throw new Error(t('localDecodeFailed')); }
    const destination = context.createMediaStreamDestination();
    source = context.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(destination);
    [track] = destination.stream.getAudioTracks();
    if (!track) throw new Error(t('localUnsupported'));
    if ('contentHint' in track) track.contentHint = 'speech-recognition';
    recognition = new LocalSpeechRecognition();
    recognition.lang = webSpeechOptions().langs[0];
    recognition.processLocally = true;
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    const startedAt = performance.now();
    const text = await new Promise((resolve, reject) => {
      const results = new Map();
      let settled = false;
      const finish = (callback, value) => {
        if (settled) return;
        settled = true;
        clearTimeout(timeout);
        callback(value);
      };
      recognition.addEventListener('result', (event) => {
        for (let index = event.resultIndex; index < event.results.length; index += 1) {
          const text = event.results[index][0]?.transcript?.trim();
          if (text) results.set(index, text);
        }
      });
      recognition.addEventListener('error', (event) => finish(reject, new Error(event.error === 'no-speech' ? t('noSpeech') : `${t('localFailed')}: ${event.error}`)));
      recognition.addEventListener('end', () => finish(resolve, [...results.values()].join(' ').replace(/\s+/g, ' ').trim()));
      source.addEventListener('ended', () => setTimeout(() => { if (!settled) recognition.stop(); }, 600), { once: true });
      timeout = setTimeout(() => { recognition.abort(); finish(reject, new Error(t('localFailed'))); }, Math.max(15000, audioBuffer.duration * 1000 + 15000));
      try {
        recognition.start(track);
        source.start(context.currentTime + 0.1);
      } catch (error) {
        finish(reject, new Error(`${t('localUnsupported')}: ${error.message}`));
      }
    });
    return { text, durationMs: performance.now() - startedAt };
  } finally {
    try { source?.stop(); } catch { /* source already ended */ }
    track?.stop();
    clearTimeout(timeout);
    await context.close().catch(() => {});
  }
}

async function transcribe() {
  if (!state.file || state.busy) return;
  if (!modeIsReady()) { setStatus(state.mode === 'external' ? 'configMissing' : 'localUnsupported', 'error'); return; }
  if (state.mode === 'external' && !(await requestProviderConsent('wit'))) {
    setStatus('ready', 'active');
    return;
  }
  state.busy = true;
  elements.languageSelect.disabled = true;
  elements.transcriptionMode.disabled = true;
  elements.transcribe.classList.add('loading');
  elements.transcribe.disabled = true;
  elements.resultPanel.classList.add('hidden');
  setStatus(state.mode === 'external' ? 'sending' : WHISPER_MODES[state.mode] ? 'whisperLoading' : state.mode === PARAKEET_MODE ? 'parakeetLoading' : 'webSpeechTranscribing', 'active');
  try {
    const prepared = await prepareMediaForTranscription(state.file);
    const transcription = WHISPER_MODES[state.mode]
      ? await transcribeWithWhisper(prepared.file)
      : state.mode === PARAKEET_MODE
        ? await transcribeWithParakeet(prepared.file)
        : state.mode === 'webspeech'
          ? await transcribeWithWebSpeech(prepared.file)
          : await transcribeExternally(prepared.file, prepared.duration);
    const { text: transcript, durationMs } = transcription;
    if (!transcript) throw new Error(t('noSpeech'));
    elements.transcript.textContent = transcript;
    elements.resultPanel.classList.remove('hidden');
    setStatus('completeWithDuration', 'active', { duration: formatTranscriptionDuration(durationMs) });
    elements.resultPanel.scrollIntoView({ behavior: 'smooth', block: 'center' });
  } catch (error) {
    const message = error.message || t('failed');
    const hint = state.mode === 'external' && error instanceof TypeError ? ` ${t('browserBlocked')}` : '';
    setRawStatus(`${message}.${hint}`.replace('..', '.'));
  } finally {
    state.busy = false;
    elements.languageSelect.disabled = false;
    elements.transcriptionMode.disabled = false;
    elements.transcribe.classList.remove('loading');
    hideProgress();
    updateTranscribeAvailability();
  }
}

async function loadSharedFile() {
  const params = new URLSearchParams(location.search);
  const shareId = params.get('share');
  if (!shareId || !('caches' in window)) return false;
  try {
    const cache = await caches.open('voiceink-shares');
    const requestUrl = new URL(`shared-audio/${encodeURIComponent(shareId)}`, location.href).href;
    const response = await cache.match(requestUrl);
    if (!response) throw new Error(t('sharedNotFound'));
    const blob = await response.blob();
    const video = blob.type.startsWith('video/');
    const name = decodeURIComponent(response.headers.get('X-VoiceInk-Name') || (video ? 'whatsapp-video.mp4' : 'whatsapp-voice-message.opus'));
    const selected = selectFile(new File([blob], name, { type: blob.type || (video ? 'video/mp4' : 'audio/ogg') }));
    await cache.delete(requestUrl);
    history.replaceState({}, '', location.pathname);
    if (!selected) return false;
    showToast(t('sharedReceived'));
    return true;
  } catch (error) {
    setRawStatus(error.message);
    return false;
  }
}

async function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  const hadController = Boolean(navigator.serviceWorker.controller);
  let reloading = false;

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloading) return;
    reloading = true;
    location.reload();
  });

  try {
    const registration = await navigator.serviceWorker.register('service-worker.js');
    const checkForUpdate = () => registration.update().catch(() => {});

    registration.addEventListener('updatefound', () => {
      const worker = registration.installing;
      if (!worker || !navigator.serviceWorker.controller) return;
      worker.addEventListener('statechange', () => {
        if (worker.state === 'installed') showToast(t('updateInstalling'));
      });
    });

    await checkForUpdate();
    setInterval(checkForUpdate, 60 * 60 * 1000);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') checkForUpdate();
    });
  } catch {
    setStatus('offlineFailed', 'error');
  }
}

elements.languageSelect.addEventListener('change', async () => {
  setLanguage(elements.languageSelect.value);
  await checkModeAvailability();
  if (state.mode === 'webspeech') await setTranscriptionMode('webspeech');
});
elements.privacyLanguageSelect.addEventListener('change', async () => {
  setLanguage(elements.privacyLanguageSelect.value);
  await checkModeAvailability();
  if (state.mode === 'webspeech') await setTranscriptionMode('webspeech');
});
elements.transcriptionMode.addEventListener('change', () => setTranscriptionMode(elements.transcriptionMode.value));
elements.installLanguagePack.addEventListener('click', installWebSpeechLanguagePack);
const brandHome = $('#brandHome');
const touchBrand = matchMedia('(hover: none), (pointer: coarse)');
brandHome.addEventListener('click', (event) => {
  if (!touchBrand.matches) return;
  event.preventDefault();
  const isOpen = brandHome.classList.toggle('show-meme');
  brandHome.setAttribute('aria-expanded', String(isOpen));
});
document.addEventListener('click', (event) => {
  if (!brandHome.classList.contains('show-meme') || brandHome.contains(event.target)) return;
  brandHome.classList.remove('show-meme');
  brandHome.setAttribute('aria-expanded', 'false');
});
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  brandHome.classList.remove('show-meme');
  brandHome.setAttribute('aria-expanded', 'false');
});
elements.dropZone.addEventListener('click', () => elements.fileInput.click());
elements.dropZone.addEventListener('keydown', (event) => { if (['Enter', ' '].includes(event.key)) { event.preventDefault(); elements.fileInput.click(); } });
elements.fileInput.addEventListener('change', () => selectFile(elements.fileInput.files[0]));
for (const name of ['dragenter', 'dragover']) elements.dropZone.addEventListener(name, (event) => { event.preventDefault(); elements.dropZone.classList.add('dragging'); });
for (const name of ['dragleave', 'drop']) elements.dropZone.addEventListener(name, (event) => { event.preventDefault(); elements.dropZone.classList.remove('dragging'); });
elements.dropZone.addEventListener('drop', (event) => selectFile(event.dataTransfer.files[0]));
$('#removeFile').addEventListener('click', clearFile);
elements.transcribe.addEventListener('click', transcribe);
$('#summarizeButton').addEventListener('click', () => summarize(elements.transcript.textContent));
$('#copyButton').addEventListener('click', async () => { await navigator.clipboard.writeText(elements.transcript.textContent); showToast(t('copied')); });
$('#shareButton').addEventListener('click', async () => {
  const text = elements.transcript.textContent;
  if (navigator.share) { try { await navigator.share({ title: t('shareTitle'), text }); } catch { /* user cancelled */ } }
  else { await navigator.clipboard.writeText(text); showToast(t('copied')); }
});

window.addEventListener('beforeinstallprompt', (event) => { event.preventDefault(); state.installPrompt = event; elements.installButton.disabled = false; });
window.addEventListener('appinstalled', () => {
  state.installPrompt = null;
  state.installed = true;
  elements.installButton.textContent = t('installed');
  elements.installButton.disabled = true;
  showToast(t('installedToast'));
  updateInstallUi();
});
elements.installButton.addEventListener('click', async () => {
  if (state.installPrompt) { state.installPrompt.prompt(); await state.installPrompt.userChoice; state.installPrompt = null; return; }
  if (isIos) { $('#iosDialog').showModal(); return; }
  showToast(t('browserInstall'));
});
$('#iosHelpButton').addEventListener('click', () => $('#iosDialog').showModal());
$('#closeIosDialog').addEventListener('click', () => $('#iosDialog').close());
$('#acceptPrivacy').addEventListener('click', acceptPrivacy);
elements.providerAuthority.addEventListener('change', () => { elements.grantProviderConsent.disabled = !elements.providerAuthority.checked; });
elements.grantProviderConsent.addEventListener('click', () => finishProviderConsent(true));
$('#declineProviderConsent').addEventListener('click', () => finishProviderConsent(false));
$('#closeProviderConsent').addEventListener('click', () => finishProviderConsent(false));
elements.providerConsentDialog.addEventListener('cancel', (event) => { event.preventDefault(); finishProviderConsent(false); });
$('#openPrivacySettings').addEventListener('click', () => { updatePrivacySettings(); elements.privacySettingsDialog.showModal(); });
$('#closePrivacySettings').addEventListener('click', () => elements.privacySettingsDialog.close());
elements.privacySettingsDialog.addEventListener('cancel', (event) => { event.preventDefault(); elements.privacySettingsDialog.close(); });
elements.revokeWitConsent.addEventListener('click', () => revokeProviderConsent('wit'));
elements.revokeGoogleConsent.addEventListener('click', () => revokeProviderConsent('google'));
$('#showPrivacyOverview').addEventListener('click', () => { elements.privacySettingsDialog.close(); showPrivacyBanner(); });

async function initialize() {
  setLanguage(initialLanguage(), false);
  initializePrivacyBanner();
  registerServiceWorker();

  await loadWitApps();
  await checkModeAvailability();
  const sharedFileReceived = await loadSharedFile();
  if (!sharedFileReceived) return;
  if (!modeIsReady()) {
    setStatus(state.mode === 'external' ? 'configMissing' : 'localUnsupported', 'error');
    return;
  }
  await transcribe();
}

initialize();
