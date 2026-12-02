# FckVoiceMsg

FckVoiceMsg turns WhatsApp voice messages, videos, and other audio files into readable text. It runs as an installable web app and does not store uploaded media.

Open the app: **[ripper121.github.io/transcriber](https://ripper121.github.io/transcriber/)**

## How to use

1. Open FckVoiceMsg using the link above.
2. Choose **Deutsch** or **English**. FckVoiceMsg initially follows your browser language and remembers your selection.
3. Tap the upload area and choose a WhatsApp voice message, video, or audio file.
4. Choose a transcription mode. **External · Wit.ai** is selected by default.
5. Tap **Transcribe message**. Before the first Wit.ai upload, confirm the separate external-processing consent.
6. Read, copy, or share the transcript.

FckVoiceMsg remembers the selected transcription mode for the next visit.
Locally cached models and installed browser language packs are marked as **installed** in the transcription-mode list.

## Transcription modes

- **External · Wit.ai** remains the default mode, but sends the selected audio only after explicit consent. Consent can be withdrawn in **Privacy settings**.
- Recordings longer than Wit.ai's per-request limit are split locally at quiet points and uploaded sequentially in smaller packages.
- **Local · Whisper Small (559 MB)** offers higher accuracy on devices with enough memory and GPU performance.
- **Local · Whisper Medium (680 MB)** uses Q4 weights for stronger recognition while remaining practical in a browser.
- **Local · Whisper Large v3 Turbo (760 MB)** provides the highest local accuracy with a browser-oriented, Q4-quantized Large model.
- All Whisper models use Transformers.js and WebGPU. The selected model is downloaded on first use, cached by the browser, and reused offline. If the current WebGPU runtime hits its known deferred-dispatch pipeline error, the app retries once with Transformers.js 4.2.0 and remembers that compatibility version.
- **Local · Parakeet Ultra (670 MB)** runs Moondream's multilingual 0.6B model locally through Parakeet.js and WebAssembly. The int8 ONNX model is downloaded on first use and cached in IndexedDB.
- Local model downloads are pinned to specific Hugging Face commit revisions. Updating a revision creates revision-specific cache entries, so every app release uses a reproducible model version and downloads an update only when explicitly selected by the app.
- **Local · Web Speech API** uses the browser's on-device speech recognition and language pack. This experimental option is only enabled when the required browser APIs are available.

For videos, the audio track is extracted locally in the browser as a mono 16 kHz WAV file before transcription. Videos can be up to 250 MB; supported containers depend on the codecs available in the browser. Audio files retain their 25 MB limit.

Local modes never upload the selected media file. Their initial model or language-pack download still requires an internet connection. External mode uploads only the locally extracted audio track, not the video itself.

The optional **TL;DR** action opens Google Search AI Mode with the transcript as a search query only after a separate consent. The full bilingual [Privacy Policy](privacy.html) and [Terms of Use](terms.html) are linked from the app footer.

## Install on Android

Open FckVoiceMsg in Chrome and choose **Install app**. After installation, share a compatible WhatsApp voice message or video directly to FckVoiceMsg from the Android share menu. FckVoiceMsg starts the transcription automatically.

## Install on iPhone

Open FckVoiceMsg in Safari, tap **Share**, and select **Add to Home Screen**. To transcribe a WhatsApp voice message or video, save it to **Files**, open FckVoiceMsg, and choose the saved media file.

## License

Copyright © 2026 ripper121.

This project is licensed under the [Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International License](LICENSE). You may use, share, and adapt it for noncommercial purposes with attribution. Adaptations must be distributed under the same license. Commercial use requires separate written permission.

Third-party components and services remain subject to their respective licenses and terms.

Parakeet Ultra is by [Moondream](https://huggingface.co/moondream/parakeet-ultra), derived from NVIDIA's [Parakeet TDT 0.6B v3](https://huggingface.co/nvidia/parakeet-tdt-0.6b-v3), and licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The app uses a separately published [int8 ONNX conversion](https://huggingface.co/Masterx/parakeet-tdt-0.6b-ultra-onnx).
