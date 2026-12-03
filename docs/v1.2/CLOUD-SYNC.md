# StudyFlow cloud sync

StudyFlow cloud sync is optional. The desktop app continues to work offline and keeps the existing `studyflow-data` local store. Sync is enabled only after an explicit account-link decision; it never silently uploads the current laptop when a different account is selected.

## Setup

1. Use a stable published portal URL. In **Settings → Account & sync**, enter the portal **origin only**, `https://studyhub-trvshjoa.manus.space`, and save it. Do not paste `/api/cloud`, a path, credentials, a query string, or a fragment. The app starts with a blank origin and does not hardcode an ephemeral development URL.
2. Select **Connect**. StudyFlow starts the desktop authorization flow and shows a one-time user code. Open the approval page in the system browser, sign in with the portal's password or passkey flow, and enter the code. Passwords and passkeys are never handled by the Electron renderer.
3. After approval, make an explicit first-link choice:
   - **Upload this laptop** sends the local snapshot. If the cloud account is empty, this is the normal starting choice. If the cloud account already has progress, the choice remains explicit and uses revision compare-and-swap.
   - **Use cloud copy** downloads the existing cloud snapshot only after confirmation. A durable JSON backup is written first.
   - **Keep this laptop unsynced** leaves the account linked but disables automatic syncing. Use **Review sync choice** later to decide again.

A connected account can be manually synced from the same section. Automatic sync is debounced after local edits, retries on reconnect, and checks approximately every 30 seconds while enabled.

## What syncs

The cloud snapshot includes settings, projects, tasks, sessions, flashcards, mistakes, exams, habits, garden state, XP, review count, rest days, and seen badges. Active countdown/stopwatch state, audio playback, imported MP3/audio blobs, and import metadata remain local to each device.

The payload uses a deterministic fingerprint of those fields, excluding export timestamps. This prevents a backup/export timestamp from looking like a progress edit.

## Conflicts

Sync uses a server revision and compare-and-swap writes. If this laptop changed while the cloud revision also changed, StudyFlow stops and shows **Conflict needs a choice**. It does not merge arrays heuristically and does not overwrite either copy automatically.

- **Keep this laptop** fetches the latest cloud revision and attempts a CAS write using that exact revision. If another writer wins first, the conflict remains for another explicit decision.
- **Use cloud copy** fetches the latest cloud snapshot, validates its shape and compatibility defaults, writes a JSON backup under the app's `userData/backups` directory with restrictive file permissions, and then applies the copy.

Cloud replacement is disabled while a focus timer is active. Local edits made while a cloud read or backup is in flight are detected by a fresh fingerprint check; the older captured snapshot is not applied or uploaded over them.

## Offline and reconnect behavior

Local edits always continue when offline. If the service is unreachable, the app keeps local data and displays an offline/error state. The online event and periodic reconnect check resume sync only if the account had already been explicitly enabled. A revoked or expired bearer credential pauses sync without deleting local progress; reconnect through the device flow to resume.

Disconnect revokes the device over the network when possible, removes the local credential either way, and clears that account's sync enablement. Local study data is never deleted. Reconnecting the account requires a new initial choice.

## Security and limitations

The renderer has no token access. Tokens are held and sent only by the Electron main process over fixed IPC methods, never through a generic renderer HTTP request. The main process uses HTTPS origins, a 15-second request timeout, and validates IPC callers as the packaged `dist/index.html` frame or the configured development URL. The portal's `/security` page opens in the system browser.

Device credentials are encrypted with Electron `safeStorage`. On Linux when Electron reports the insecure `basic_text` backend, the app refuses to persist a plaintext fallback: the credential remains in memory for the current session and the UI warns that a restart requires reconnecting. The service-origin config and sync metadata are stored in the per-user cloud config JSON; no existing app/localStorage key is deleted or renamed.

The browser preview deliberately explains that the desktop app is required for account sync. It does not attempt to call the cloud API directly and remains local-only.

## Desktop API contract

The configured origin is combined with `/api/cloud` by the Electron main process. `POST /devices/start` accepts `{ name, platform }` without a desktop bearer and returns `{ deviceCode, pollSecret, userCode, verificationUri: "/connect?code=CODE", expiresAt, interval: 5 }`. The `pollSecret` stays in main-process memory and is sent only to `POST /devices/poll`; it is never returned to the renderer. An approved poll returns `{ status: "approved", token, user: { id, email, name }, deviceId }` and the credential is valid for the service's 90-day/revocable device policy.

The desktop sends `Authorization: Bearer ...` to `GET /progress` and `PUT /progress` (`{ baseRevision, payload }`), expects `{ revision, payload, updatedAt }`, and treats HTTP 409 as a stale-revision conflict. Explicit disconnect attempts `DELETE /devices/:id` with that same desktop bearer when network access exists, then removes local credentials regardless of network result. Browser-only device listing and portal password/passkey routes are not called by the desktop.

## Reconnect and snapshot safety

After you have enabled sync, an ordinary application restart or network reconnection reuses the saved account-specific revision baseline and checks both copies before transferring changes. A new device authorization or account switch clears that consent and requires the upload/download choice again. Incomplete cloud snapshots are rejected before import rather than filling missing collections with empty arrays. Local progress is not cleared on sign-out or failed sync.

The portal's initial publication is Private. Use **Change visibility → Public** on the publish result card for other students to register. The backend still requires application authentication for private account data.

**Access requirement:** Private publication currently blocks standalone desktop API requests at the Manus gateway. Select **Change visibility → Public** on the publish card before normal desktop sync or student registration. Live published account/passkey checks remain pending that user-controlled change; local protocol tests passed.
