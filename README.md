# VoiceInk PWA

Static, installable WhatsApp voice-message transcriber for GitHub Pages. Audio is sent directly from the browser to the configured Wit.ai app; GitHub Pages does not receive it.

## Deploy to GitHub Pages

1. Create an empty GitHub repository.
2. Push this directory to its default branch.
3. In **Settings → Pages**, choose **GitHub Actions** as the source.
4. The included workflow deploys the site. Open the generated `https://<user>.github.io/<repository>/` URL.

For Android sharing, install the PWA from Chrome first. It will then appear as **VoiceInk** in compatible system share sheets. On iOS, use Safari's **Add to Home Screen** and the in-app Files/Shortcuts guide; Safari does not currently implement PWA share targets.

## Wit.ai

The app loads the Wit.ai app name, language, and **Client Access Token** from `app.json`. It sends the client token only as an authorization header to `api.wit.ai`.

Because GitHub Pages is public static hosting, the client token in `app.json` is publicly inspectable. Never put a Wit.ai **Server Access Token** in this repository or deployment. Rotate the server token in Wit.ai if it was ever committed or published.

## Local test

Serve this directory over `localhost`; opening files directly will not register a service worker.
