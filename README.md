# FckVoiceMsg

FckVoiceMsg turns WhatsApp voice messages and other audio files into readable text. It runs as an installable web app and does not store uploaded audio.

Open the app: **[ripper121.github.io/transcriber](https://ripper121.github.io/transcriber/)**

## How to use

1. Open FckVoiceMsg using the link above.
2. Choose **Deutsch** or **English**. FckVoiceMsg initially follows your browser language and remembers your selection.
3. Tap the upload area and choose a WhatsApp voice message or audio file.
4. Choose a transcription mode. **External AI** is selected by default.
5. Tap **Transcribe message**.
6. Read, copy, or share the transcript.

## Transcription modes

- **External AI** sends the selected audio to the configured transcription service.
- **Local · Whisper (WebGPU)** uses Transformers.js with the multilingual Whisper Tiny model. The library and model are downloaded on first use, cached by the browser, and subsequent transcription runs locally. WebGPU support is required.
- **Local · Web Speech API** uses the browser's on-device speech recognition and language pack. This experimental option is only enabled when the required browser APIs are available.

Local modes never upload the selected audio file. Their initial model or language-pack download still requires an internet connection.

## Install on Android

Open FckVoiceMsg in Chrome and choose **Install app**. After installation, share a compatible WhatsApp voice message directly to FckVoiceMsg from the Android share menu. FckVoiceMsg starts the transcription automatically.

## Install on iPhone

Open FckVoiceMsg in Safari, tap **Share**, and select **Add to Home Screen**. To transcribe a WhatsApp voice message, save it to **Files**, open FckVoiceMsg, and choose the saved audio file.
