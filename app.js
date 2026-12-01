const $ = (selector) => document.querySelector(selector);
const state = { file: null, objectUrl: null, installPrompt: null, busy: false, clientToken: '', witApp: null };

const elements = {
  fileInput: $('#fileInput'), dropZone: $('#dropZone'), audioCard: $('#audioCard'),
  audioPlayer: $('#audioPlayer'), fileName: $('#fileName'), fileDetails: $('#fileDetails'),
  transcribe: $('#transcribeButton'), statusRow: $('#statusRow'), statusText: $('#statusText'),
  resultPanel: $('#resultPanel'), transcript: $('#transcript'), installButton: $('#installButton'),
  witAppBadge: $('#witAppBadge'), witAppFooter: $('#witAppFooter'), toast: $('#toast')
};

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add('show');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => elements.toast.classList.remove('show'), 2400);
}

function setStatus(message, type = '') {
  elements.statusText.textContent = message;
  elements.statusRow.className = `status-row ${type}`.trim();
}

function formatBytes(bytes) {
  if (!Number.isFinite(bytes)) return 'Audio file';
  const units = ['B', 'KB', 'MB', 'GB'];
  const index = Math.min(Math.floor(Math.log(Math.max(bytes, 1)) / Math.log(1024)), units.length - 1);
  return `${(bytes / (1024 ** index)).toFixed(index ? 1 : 0)} ${units[index]}`;
}

function selectFile(file) {
  if (!file || (!file.type.startsWith('audio/') && !/\.(opus|ogg|oga|m4a|mp3|wav)$/i.test(file.name))) {
    setStatus('Please choose a supported audio file', 'error');
    return;
  }
  if (file.size > 25 * 1024 * 1024) {
    setStatus('This file is larger than 25 MB', 'error');
    return;
  }
  if (state.objectUrl) URL.revokeObjectURL(state.objectUrl);
  state.file = file;
  state.objectUrl = URL.createObjectURL(file);
  elements.audioPlayer.src = state.objectUrl;
  elements.fileName.textContent = file.name || 'WhatsApp voice message';
  elements.fileDetails.textContent = `${formatBytes(file.size)} · ${file.type || 'audio'}`;
  elements.dropZone.classList.add('hidden');
  elements.audioCard.classList.remove('hidden');
  elements.transcribe.disabled = !state.clientToken;
  setStatus(state.clientToken ? 'Ready to transcribe' : 'Loading Wit.ai configuration…', 'active');
}

function clearFile() {
  if (state.objectUrl) URL.revokeObjectURL(state.objectUrl);
  state.file = null; state.objectUrl = null;
  elements.audioPlayer.removeAttribute('src');
  elements.fileInput.value = '';
  elements.dropZone.classList.remove('hidden');
  elements.audioCard.classList.add('hidden');
  elements.transcribe.disabled = true;
  setStatus('Choose a voice message to begin');
}

async function loadWitApp() {
  try {
    const response = await fetch('app.json', { cache: 'no-store' });
    if (!response.ok) throw new Error(`app.json returned ${response.status}`);
    const config = await response.json();
    if (!config.ClientAccessToken || typeof config.ClientAccessToken !== 'string') {
      throw new Error('ClientAccessToken is missing from app.json');
    }
    state.witApp = config;
    state.clientToken = config.ClientAccessToken.trim();
    const language = config.lang || 'en';
    document.documentElement.lang = language;
    elements.witAppBadge.textContent = `${language.toUpperCase()} · Wit.ai`;
    elements.witAppFooter.textContent = config.name || 'Wit.ai';
    if (state.file) {
      elements.transcribe.disabled = false;
      setStatus('Ready to transcribe', 'active');
    }
  } catch (error) {
    state.clientToken = '';
    elements.transcribe.disabled = true;
    setStatus(`Wit.ai configuration unavailable: ${error.message}`, 'error');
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
  const finals = payloads
    .filter((item) => item.type === 'FINAL_TRANSCRIPTION' && item.text?.trim())
    .map((item) => item.text.trim());
  if (finals.length) return finals.join(' ').replace(/\s+/g, ' ').trim();
  const latest = [...payloads].reverse().find((item) => item.text?.trim());
  return latest ? latest.text.trim() : '';
}

function getWitContentType(file) {
  const suppliedType = (file.type || '').split(';', 1)[0].trim().toLowerCase();
  const isOpus = /\.(opus|ogg|oga)$/i.test(file.name)
    || ['audio/opus', 'audio/ogg', 'application/ogg'].includes(suppliedType);
  return isOpus ? 'audio/opus' : (suppliedType || 'audio/ogg');
}

async function transcribe() {
  if (!state.file || state.busy) return;
  const token = state.clientToken;
  if (!token) { setStatus('Wit.ai configuration is not available', 'error'); return; }
  state.busy = true;
  elements.transcribe.classList.add('loading');
  elements.transcribe.disabled = true;
  elements.resultPanel.classList.add('hidden');
  setStatus('Sending audio directly to Wit.ai…', 'active');
  try {
    const contentType = getWitContentType(state.file);
    const response = await fetch('https://api.wit.ai/dictation?v=20240304', {
      method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': contentType }, body: state.file
    });
    const raw = await response.text();
    if (!response.ok) {
      let detail = `Wit.ai returned ${response.status}`;
      try { detail = JSON.parse(raw).error || detail; } catch { /* use status */ }
      throw new Error(detail);
    }
    const transcript = extractText(parseWitPayloads(raw));
    if (!transcript) throw new Error('No speech was recognized in this recording');
    elements.transcript.textContent = transcript;
    elements.resultPanel.classList.remove('hidden');
    setStatus('Transcription complete', 'active');
    elements.resultPanel.scrollIntoView({ behavior: 'smooth', block: 'center' });
  } catch (error) {
    const corsHint = error instanceof TypeError ? ' Browser access to Wit.ai was blocked; check your connection and token.' : '';
    setStatus(`${error.message || 'Transcription failed'}.${corsHint}`.replace('..', '.'), 'error');
  } finally {
    state.busy = false;
    elements.transcribe.classList.remove('loading');
    elements.transcribe.disabled = !state.file;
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
    if (!response) throw new Error('Shared audio was not found');
    const blob = await response.blob();
    const name = decodeURIComponent(response.headers.get('X-VoiceInk-Name') || 'whatsapp-voice-message.opus');
    selectFile(new File([blob], name, { type: blob.type || 'audio/ogg' }));
    await cache.delete(requestUrl);
    history.replaceState({}, '', location.pathname);
    showToast('Voice message received from WhatsApp');
  } catch (error) { setStatus(error.message, 'error'); }
}

elements.dropZone.addEventListener('click', () => elements.fileInput.click());
elements.dropZone.addEventListener('keydown', (event) => { if (['Enter', ' '].includes(event.key)) { event.preventDefault(); elements.fileInput.click(); } });
elements.fileInput.addEventListener('change', () => selectFile(elements.fileInput.files[0]));
for (const name of ['dragenter', 'dragover']) elements.dropZone.addEventListener(name, (event) => { event.preventDefault(); elements.dropZone.classList.add('dragging'); });
for (const name of ['dragleave', 'drop']) elements.dropZone.addEventListener(name, (event) => { event.preventDefault(); elements.dropZone.classList.remove('dragging'); });
elements.dropZone.addEventListener('drop', (event) => selectFile(event.dataTransfer.files[0]));
$('#removeFile').addEventListener('click', clearFile);
elements.transcribe.addEventListener('click', transcribe);
$('#copyButton').addEventListener('click', async () => { await navigator.clipboard.writeText(elements.transcript.textContent); showToast('Transcript copied'); });
$('#shareButton').addEventListener('click', async () => { const text = elements.transcript.textContent; if (navigator.share) { try { await navigator.share({ title: 'Voice message transcript', text }); } catch { /* user cancelled */ } } else { await navigator.clipboard.writeText(text); showToast('Transcript copied'); } });

window.addEventListener('beforeinstallprompt', (event) => { event.preventDefault(); state.installPrompt = event; elements.installButton.disabled = false; });
window.addEventListener('appinstalled', () => { state.installPrompt = null; elements.installButton.textContent = 'Installed'; elements.installButton.disabled = true; showToast('VoiceInk installed'); });
elements.installButton.addEventListener('click', async () => {
  if (state.installPrompt) { state.installPrompt.prompt(); await state.installPrompt.userChoice; state.installPrompt = null; return; }
  if (/iphone|ipad|ipod/i.test(navigator.userAgent)) { $('#iosDialog').showModal(); return; }
  showToast('Use your browser menu and choose “Install app”');
});
$('#iosHelpButton').addEventListener('click', () => $('#iosDialog').showModal());
$('#closeIosDialog').addEventListener('click', () => $('#iosDialog').close());

const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
const isStandalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
if (isIos) {
  $('#installTitle').textContent = isStandalone ? 'VoiceInk is on your Home Screen.' : 'Add VoiceInk to your Home Screen.';
  $('#installDescription').textContent = 'Install from Safari, then use Files or the optional Shortcut recipe for WhatsApp audio.';
  elements.installButton.textContent = isStandalone ? 'Installed' : 'Show iPhone install steps';
  elements.installButton.disabled = Boolean(isStandalone);
  $('#iosHelpButton').classList.remove('hidden');
}

if ('serviceWorker' in navigator) navigator.serviceWorker.register('service-worker.js').catch(() => setStatus('Offline support could not start', 'error'));
loadWitApp();
loadSharedFile();
