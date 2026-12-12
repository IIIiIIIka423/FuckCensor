# Ynison integration feasibility (read-only phase)

Status: research only; no account connection is enabled yet.

## Goal

Explore whether FuckCensor can observe the track currently playing in the official Yandex Music app, match it against the FuckCensor catalogue, and show whether an uncensored counterpart exists.

## What the research confirms

- Ynison is a WebSocket protocol used by Yandex Music clients for cross-device playback synchronisation.
- Community-maintained implementations can receive playback state and device information.
- Ynison is not a public, stable Yandex developer API. Implementations are reverse-engineered and may stop working when the service changes.
- A Ynison client authenticates as an account client/device. It does not become an audio filter inside the official iOS app.

## Safe implementation boundary

The first prototype must be read-only:
1. Authenticate through a proper supported authorization flow, if one is available for this application.
2. Keep any access token on a trusted local/server component; never put it in GitHub Pages JavaScript, the repository, URLs, logs, or chat.
3. Connect to Ynison and read the current track/device state only.
4. Match the track ID or metadata against `catalog.json`.
5. Display a match result in FuckCensor. Do not send playback commands and do not alter audio.

## iPhone/PWA constraints

GitHub Pages is static hosting. It cannot safely hold account secrets or run a persistent WebSocket backend. A browser-only implementation would expose credentials and may also run into browser WebSocket/authentication constraints. A separate trusted backend or a local companion service would be needed for a real account connection.

Even if read-only observation works, it does not prove that the official iOS app can be made to play a different audio version. Ynison synchronises playback state and remote controls; it does not provide an API for replacing the audio stream inside another app.

## Current decision

Do not add a fake “Connect” button or ask the user to paste a Yandex token. Before implementation, establish a safe authorization method and a trusted runtime for the observer. Until then, the existing PWA remains a catalogue/search tool and its embedded player remains separate from the official Yandex Music app.

## Research references

- https://ym.marshal.dev/yandex_music.ynison/
- https://github.com/MarshalX/yandex-music-api
- https://github.com/trudenboy/ma-provider-yandex-ynison


## OAuth and account connection review (2026-12)

The current research does not justify adding a token-entry screen or using a third-party application's embedded OAuth client ID.

- Yandex's official OAuth documentation says an application must be registered in Yandex OAuth before requesting access to user data. The app type and requested permissions matter.
- Community Yandex Music clients document a device-code flow, but this is not evidence that an independent FuckCensor client has been approved or that Ynison access is a supported public integration.
- The documented community implementation may rely on a built-in client ID from an existing Yandex Music app. FuckCensor must not impersonate another app or collect credentials/tokens in chat or in a public static site.
- GitHub Pages still cannot host a private token store or a persistent Ynison WebSocket service.

Next safe milestone: obtain a legitimate app registration/authorization route and deploy a trusted backend before attempting read-only account observation. Until then, the app supports user-provided track titles, artists, and Yandex track URLs/IDs; it does not monitor playback automatically.
