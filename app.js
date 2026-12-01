const $ = (selector) => document.querySelector(selector);
const SUPPORTED_LANGUAGES = ['de', 'en'];
const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
const isStandalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;

const translations = {
  en: {
    pageTitle: 'VoiceInk — Voice messages, readable', metaDescription: 'Turn WhatsApp voice messages into readable text with Wit.ai.',
    brandHome: 'VoiceInk home', languageLabel: 'Language', languageAria: 'Transcription and interface language', eyebrow: 'No more pressing play',
    heroTitle: 'Voice messages,', heroEmphasis: 'made readable.', heroCopy: 'Share a WhatsApp voice note or choose an audio file. VoiceInk turns it into text while your audio goes directly to Wit.ai.',
    workspaceAria: 'Transcription workspace', dropTitle: 'Drop a voice message here', dropHint: 'or tap to choose audio from your device', audioFile: 'Audio file',
    remove: 'Remove', transcribe: 'Transcribe message', chooseFile: 'Choose a voice message to begin', transcriptLabel: 'Transcript', readyToRead: 'Ready to read',
    copy: 'Copy', share: 'Share', builtForPhone: 'Built for your phone', threeTaps: 'Three taps from voice to text.', install: 'Install',
    installStep: 'Add VoiceInk to your home screen so it behaves like an app.', shareStep: 'On Android, share a WhatsApp voice message directly to VoiceInk.',
    read: 'Read', readStep: 'Copy, share, or quietly read the transcript in seconds.', installApp: 'Install the app', installTitle: 'Keep VoiceInk one tap away.',
    installDescription: 'Install it for the fastest route from WhatsApp to a transcript.', installVoiceInk: 'Install VoiceInk', iosGuideButton: 'iPhone setup & Shortcut guide',
    footerPrefix: 'Your audio is sent directly to', footerSuffix: 'GitHub Pages never receives or stores it.', closeGuide: 'Close guide', iphoneSetup: 'iPhone setup',
    iphoneTitle: 'Make it feel at home on iOS.', iosStep1Title: 'Install VoiceInk', iosStep1Text: 'Open this page in Safari, tap Share, then choose Add to Home Screen.',
    iosStep2Title: 'Save the voice message', iosStep2Text: 'In WhatsApp, share the voice message and choose Save to Files.', iosStep3Title: 'Open and choose',
    iosStep3Text: 'Launch VoiceInk and tap the upload area. Your recently saved audio is easy to select.', shortcutTitle: 'Optional Shortcuts recipe',
    shortcutText: 'Create a Shortcut named “Send to VoiceInk” that receives Media from the Share Sheet, uses Save File, then Open URLs with this page’s address. iOS still requires you to choose the saved file in VoiceInk.',
    iosLimitation: 'Safari currently cannot register an installed PWA as a file share target. Fully automatic handoff requires a native share extension or an upload backend.',
    ready: 'Ready to transcribe', loadingConfig: 'Loading Wit.ai configuration…', unsupportedFile: 'Please choose a supported audio file', tooLarge: 'This file is larger than 25 MB',
    whatsappFile: 'WhatsApp voice message', configMissing: 'Wit.ai configuration is not available', configUnavailable: 'Wit.ai configuration unavailable',
    sending: 'Sending audio directly to Wit.ai…', noSpeech: 'No speech was recognized in this recording', complete: 'Transcription complete', failed: 'Transcription failed',
    browserBlocked: 'Browser access to Wit.ai was blocked; check your connection and configuration.', sharedNotFound: 'Shared audio was not found', sharedReceived: 'Voice message received from WhatsApp',
    copied: 'Transcript copied', shareTitle: 'Voice message transcript', installed: 'Installed', installedToast: 'VoiceInk installed', browserInstall: 'Use your browser menu and choose “Install app”',
    iosInstalledTitle: 'VoiceInk is on your Home Screen.', iosAddTitle: 'Add VoiceInk to your Home Screen.', iosInstallDescription: 'Install from Safari, then use Files or the optional Shortcut recipe for WhatsApp audio.',
    iosShowSteps: 'Show iPhone install steps', offlineFailed: 'Offline support could not start', witReturned: 'Wit.ai returned {status}'
  },
  de: {
    pageTitle: 'VoiceInk — Sprachnachrichten lesbar gemacht', metaDescription: 'WhatsApp-Sprachnachrichten mit Wit.ai in lesbaren Text umwandeln.',
    brandHome: 'VoiceInk Startseite', languageLabel: 'Sprache', languageAria: 'Sprache für Transkription und Benutzeroberfläche', eyebrow: 'Nie wieder alles abspielen',
    heroTitle: 'Sprachnachrichten,', heroEmphasis: 'lesbar gemacht.', heroCopy: 'Teile eine WhatsApp-Sprachnachricht oder wähle eine Audiodatei aus. VoiceInk wandelt sie in Text um und sendet das Audio direkt an Wit.ai.',
    workspaceAria: 'Bereich für die Transkription', dropTitle: 'Sprachnachricht hier ablegen', dropHint: 'oder tippen, um eine Audiodatei auszuwählen', audioFile: 'Audiodatei',
    remove: 'Entfernen', transcribe: 'Nachricht transkribieren', chooseFile: 'Wähle zuerst eine Sprachnachricht aus', transcriptLabel: 'Transkript', readyToRead: 'Bereit zum Lesen',
    copy: 'Kopieren', share: 'Teilen', builtForPhone: 'Für dein Smartphone gemacht', threeTaps: 'Mit drei Schritten von Sprache zu Text.', install: 'Installieren',
    installStep: 'Füge VoiceInk zum Home-Bildschirm hinzu, damit es sich wie eine App verhält.', shareStep: 'Unter Android kannst du eine WhatsApp-Sprachnachricht direkt mit VoiceInk teilen.',
    read: 'Lesen', readStep: 'Lies, kopiere oder teile das Transkript in wenigen Sekunden.', installApp: 'App installieren', installTitle: 'VoiceInk immer nur einen Tipp entfernt.',
    installDescription: 'Installiere die App für den schnellsten Weg von WhatsApp zum Transkript.', installVoiceInk: 'VoiceInk installieren', iosGuideButton: 'iPhone-Einrichtung & Kurzbefehle',
    footerPrefix: 'Dein Audio wird direkt an', footerSuffix: 'GitHub Pages empfängt oder speichert es nicht.', closeGuide: 'Anleitung schließen', iphoneSetup: 'iPhone-Einrichtung',
    iphoneTitle: 'VoiceInk auf iOS wie eine App nutzen.', iosStep1Title: 'VoiceInk installieren', iosStep1Text: 'Öffne diese Seite in Safari, tippe auf Teilen und dann auf Zum Home-Bildschirm.',
    iosStep2Title: 'Sprachnachricht speichern', iosStep2Text: 'Teile die Sprachnachricht in WhatsApp und wähle In Dateien sichern.', iosStep3Title: 'Öffnen und auswählen',
    iosStep3Text: 'Öffne VoiceInk und tippe auf den Upload-Bereich. Die zuletzt gespeicherte Audiodatei lässt sich dort auswählen.', shortcutTitle: 'Optionaler Kurzbefehl',
    shortcutText: 'Erstelle einen Kurzbefehl namens „An VoiceInk senden“, der Medien aus dem Teilen-Menü annimmt, Datei sichern verwendet und anschließend mit URLs öffnen diese Seite öffnet. Die gespeicherte Datei muss in VoiceInk weiterhin ausgewählt werden.',
    iosLimitation: 'Safari kann eine installierte PWA derzeit nicht als Ziel für Dateien im Teilen-Menü registrieren. Eine vollautomatische Übergabe benötigt eine native Share-Erweiterung oder ein Upload-Backend.',
    ready: 'Bereit zum Transkribieren', loadingConfig: 'Wit.ai-Konfiguration wird geladen…', unsupportedFile: 'Bitte wähle eine unterstützte Audiodatei aus', tooLarge: 'Die Datei ist größer als 25 MB',
    whatsappFile: 'WhatsApp-Sprachnachricht', configMissing: 'Die Wit.ai-Konfiguration ist nicht verfügbar', configUnavailable: 'Wit.ai-Konfiguration nicht verfügbar',
    sending: 'Audio wird direkt an Wit.ai gesendet…', noSpeech: 'In dieser Aufnahme wurde keine Sprache erkannt', complete: 'Transkription abgeschlossen', failed: 'Transkription fehlgeschlagen',
    browserBlocked: 'Der Browserzugriff auf Wit.ai wurde blockiert. Prüfe Verbindung und Konfiguration.', sharedNotFound: 'Die geteilte Audiodatei wurde nicht gefunden', sharedReceived: 'Sprachnachricht von WhatsApp empfangen',
    copied: 'Transkript kopiert', shareTitle: 'Transkript der Sprachnachricht', installed: 'Installiert', installedToast: 'VoiceInk wurde installiert', browserInstall: 'Öffne das Browsermenü und wähle „App installieren“',
    iosInstalledTitle: 'VoiceInk ist auf deinem Home-Bildschirm.', iosAddTitle: 'VoiceInk zum Home-Bildschirm hinzufügen.', iosInstallDescription: 'Installiere VoiceInk über Safari und verwende anschließend Dateien oder den optionalen Kurzbefehl für WhatsApp-Audio.',
    iosShowSteps: 'iPhone-Installationsschritte anzeigen', offlineFailed: 'Offline-Unterstützung konnte nicht gestartet werden', witReturned: 'Wit.ai meldet Status {status}'
  }
};

const state = {
  file: null, objectUrl: null, installPrompt: null, installed: false, busy: false,
  clientToken: '', witApps: null, language: 'en', status: { key: 'chooseFile', params: {}, type: '' }
};

const elements = {
  fileInput: $('#fileInput'), dropZone: $('#dropZone'), audioCard: $('#audioCard'), audioPlayer: $('#audioPlayer'),
  fileName: $('#fileName'), fileDetails: $('#fileDetails'), transcribe: $('#transcribeButton'), statusRow: $('#statusRow'),
  statusText: $('#statusText'), resultPanel: $('#resultPanel'), transcript: $('#transcript'), installButton: $('#installButton'),
  languageSelect: $('#languageSelect'), witAppBadge: $('#witAppBadge'), witAppFooter: $('#witAppFooter'), toast: $('#toast')
};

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

function setStatus(key, type = '', params = {}) {
  state.status = { key, params, type };
  elements.statusText.textContent = t(key, params);
  elements.statusRow.className = `status-row ${type}`.trim();
}

function setRawStatus(message, type = 'error') {
  state.status = { raw: message, type };
  elements.statusText.textContent = message;
  elements.statusRow.className = `status-row ${type}`.trim();
}

function formatBytes(bytes) {
  if (!Number.isFinite(bytes)) return t('audioFile');
  const units = ['B', 'KB', 'MB', 'GB'];
  const index = Math.min(Math.floor(Math.log(Math.max(bytes, 1)) / Math.log(1024)), units.length - 1);
  return `${(bytes / (1024 ** index)).toFixed(index ? 1 : 0)} ${units[index]}`;
}

function updateFileDetails() {
  if (!state.file) return;
  elements.fileDetails.textContent = `${formatBytes(state.file.size)} · ${state.file.type || 'audio'}`;
}

function updateInstallUi() {
  if (!isIos) return;
  const installed = isStandalone || state.installed;
  $('#installTitle').textContent = t(installed ? 'iosInstalledTitle' : 'iosAddTitle');
  $('#installDescription').textContent = t('iosInstallDescription');
  elements.installButton.textContent = t(installed ? 'installed' : 'iosShowSteps');
  elements.installButton.disabled = installed;
  $('#iosHelpButton').classList.remove('hidden');
}

function applyTranslations() {
  document.documentElement.lang = state.language;
  document.title = t('pageTitle');
  $('#metaDescription').content = t('metaDescription');
  document.querySelectorAll('[data-i18n]').forEach((element) => { element.textContent = t(element.dataset.i18n); });
  document.querySelectorAll('[data-i18n-aria-label]').forEach((element) => { element.setAttribute('aria-label', t(element.dataset.i18nAriaLabel)); });
  elements.languageSelect.value = state.language;
  if (state.status.raw) elements.statusText.textContent = state.status.raw;
  else elements.statusText.textContent = t(state.status.key, state.status.params);
  updateFileDetails();
  updateInstallUi();
}

function selectWitApp() {
  const config = state.witApps?.[state.language];
  if (!config || typeof config.ClientAccessToken !== 'string' || !config.ClientAccessToken.trim()) {
    state.clientToken = '';
    elements.transcribe.disabled = true;
    setStatus('configMissing', 'error');
    elements.witAppBadge.textContent = `${state.language.toUpperCase()} · Wit.ai`;
    elements.witAppFooter.textContent = 'Wit.ai';
    return;
  }
  state.clientToken = config.ClientAccessToken.trim();
  elements.witAppBadge.textContent = `${state.language.toUpperCase()} · Wit.ai`;
  elements.witAppFooter.textContent = `${state.language.toUpperCase()} · Wit.ai`;
  elements.transcribe.disabled = !state.file || state.busy;
  setStatus(state.file ? 'ready' : 'chooseFile', state.file ? 'active' : '');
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

function selectFile(file) {
  if (!file || (!file.type.startsWith('audio/') && !/\.(opus|ogg|oga|m4a|mp3|wav)$/i.test(file.name))) {
    setStatus('unsupportedFile', 'error');
    return;
  }
  if (file.size > 25 * 1024 * 1024) {
    setStatus('tooLarge', 'error');
    return;
  }
  if (state.objectUrl) URL.revokeObjectURL(state.objectUrl);
  state.file = file;
  state.objectUrl = URL.createObjectURL(file);
  elements.audioPlayer.src = state.objectUrl;
  elements.fileName.textContent = file.name || t('whatsappFile');
  updateFileDetails();
  elements.dropZone.classList.add('hidden');
  elements.audioCard.classList.remove('hidden');
  elements.transcribe.disabled = !state.clientToken;
  setStatus(state.clientToken ? 'ready' : 'loadingConfig', 'active');
}

function clearFile() {
  if (state.objectUrl) URL.revokeObjectURL(state.objectUrl);
  state.file = null;
  state.objectUrl = null;
  elements.audioPlayer.removeAttribute('src');
  elements.fileInput.value = '';
  elements.dropZone.classList.remove('hidden');
  elements.audioCard.classList.add('hidden');
  elements.transcribe.disabled = true;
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
    elements.transcribe.disabled = true;
    setRawStatus(`${t('configUnavailable')}: ${error.message}`);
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

function getWitContentType(file) {
  const suppliedType = (file.type || '').split(';', 1)[0].trim().toLowerCase();
  const isOpus = /\.(opus|ogg|oga)$/i.test(file.name) || ['audio/opus', 'audio/ogg', 'application/ogg'].includes(suppliedType);
  return isOpus ? 'audio/opus' : (suppliedType || 'audio/ogg');
}

async function transcribe() {
  if (!state.file || state.busy) return;
  const token = state.clientToken;
  if (!token) { setStatus('configMissing', 'error'); return; }
  state.busy = true;
  elements.languageSelect.disabled = true;
  elements.transcribe.classList.add('loading');
  elements.transcribe.disabled = true;
  elements.resultPanel.classList.add('hidden');
  setStatus('sending', 'active');
  try {
    const contentType = getWitContentType(state.file);
    const response = await fetch('https://api.wit.ai/dictation?v=20240304', {
      method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': contentType }, body: state.file
    });
    const raw = await response.text();
    if (!response.ok) {
      let detail = t('witReturned', { status: response.status });
      try { detail = JSON.parse(raw).error || detail; } catch { /* use status */ }
      throw new Error(detail);
    }
    const transcript = extractText(parseWitPayloads(raw));
    if (!transcript) throw new Error(t('noSpeech'));
    elements.transcript.textContent = transcript;
    elements.resultPanel.classList.remove('hidden');
    setStatus('complete', 'active');
    elements.resultPanel.scrollIntoView({ behavior: 'smooth', block: 'center' });
  } catch (error) {
    const message = error.message || t('failed');
    const hint = error instanceof TypeError ? ` ${t('browserBlocked')}` : '';
    setRawStatus(`${message}.${hint}`.replace('..', '.'));
  } finally {
    state.busy = false;
    elements.languageSelect.disabled = false;
    elements.transcribe.classList.remove('loading');
    elements.transcribe.disabled = !state.file || !state.clientToken;
  }
}

async function loadSharedFile() {
  const params = new URLSearchParams(location.search);
  const shareId = params.get('share');
  if (!shareId || !('caches' in window)) return;
  try {
    const cache = await caches.open('voiceink-shares');
    const requestUrl = new URL(`shared-audio/${encodeURIComponent(shareId)}`, location.href).href;
    const response = await cache.match(requestUrl);
    if (!response) throw new Error(t('sharedNotFound'));
    const blob = await response.blob();
    const name = decodeURIComponent(response.headers.get('X-VoiceInk-Name') || 'whatsapp-voice-message.opus');
    selectFile(new File([blob], name, { type: blob.type || 'audio/ogg' }));
    await cache.delete(requestUrl);
    history.replaceState({}, '', location.pathname);
    showToast(t('sharedReceived'));
  } catch (error) { setRawStatus(error.message); }
}

elements.languageSelect.addEventListener('change', () => setLanguage(elements.languageSelect.value));
elements.dropZone.addEventListener('click', () => elements.fileInput.click());
elements.dropZone.addEventListener('keydown', (event) => { if (['Enter', ' '].includes(event.key)) { event.preventDefault(); elements.fileInput.click(); } });
elements.fileInput.addEventListener('change', () => selectFile(elements.fileInput.files[0]));
for (const name of ['dragenter', 'dragover']) elements.dropZone.addEventListener(name, (event) => { event.preventDefault(); elements.dropZone.classList.add('dragging'); });
for (const name of ['dragleave', 'drop']) elements.dropZone.addEventListener(name, (event) => { event.preventDefault(); elements.dropZone.classList.remove('dragging'); });
elements.dropZone.addEventListener('drop', (event) => selectFile(event.dataTransfer.files[0]));
$('#removeFile').addEventListener('click', clearFile);
elements.transcribe.addEventListener('click', transcribe);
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

setLanguage(initialLanguage(), false);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('service-worker.js').catch(() => setStatus('offlineFailed', 'error'));
loadWitApps();
loadSharedFile();
