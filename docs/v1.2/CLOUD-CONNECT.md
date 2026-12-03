# Connect StudyFlow to your cloud account

Your published portal is **https://studyhub-trvshjoa.manus.space**.

## Allow access

The first publication is **Private**, and the Manus access gate currently blocks standalone desktop API connections as well as other students' browser access. On the publish result card in Manus, select **Change visibility → Public** to enable normal account registration and desktop synchronization. Each student's study data still requires a separate StudyFlow account login. Do not add anonymous bypass routes to make a private portal work.

## On your current laptop

1. Install/open StudyFlow 1.2 and export a JSON backup in Settings before making your first sync choice.
2. Open **Settings → Account & sync**.
3. Paste the service origin exactly: `https://studyhub-trvshjoa.manus.space`. Do not add `/api/cloud` or another path. Save it.
4. Click **Connect**, then open the approval page in your normal browser.
5. Register with your email and a password of at least 12 characters, or sign in. Save your recovery code somewhere safe; emailed password resets are not configured.
6. Check that the device name and code match your own laptop, then approve it. Never approve an unsolicited code.
7. Return to StudyFlow and choose **Upload this laptop** if this laptop holds the study progress you want to keep in the cloud. If the account already has a different cloud copy, review the choice carefully. You can choose **Keep this laptop unsynced** instead.

## On another laptop

Install StudyFlow 1.2, enter the same service origin and connect the **same StudyFlow account**. Approve that laptop in your browser, then choose **Use cloud copy**. A local JSON backup is created before replacement. Stop any active timer before applying a cloud copy. Existing local progress is not merged silently.

## Optional passkeys

In the portal's **Account security** page, choose to add a passkey and follow your browser's device/security-key prompt. Use a normal browser tab on the published domain, not an embedded Preview. Password sign-in remains available. Passkeys registered on a Preview hostname must be enrolled again on this published hostname. Physical biometric/security-key and native-browser compatibility have not been independently tested on your hardware.

## Offline use and protection

The desktop app remains usable without an account or connection. Enabled sync resumes when connectivity returns, checking server revisions. If both copies changed, it stops for an explicit conflict choice. Active timers and imported music files stay local. Keep your own JSON exports, recovery code and music originals; cloud snapshots are not end-to-end encrypted, and an operational backup/PITR service has not been configured.

The portal includes device revocation and passkey management. If Linux's credential store cannot encrypt the desktop token, StudyFlow keeps it in memory only and warns that reconnecting after restart is required. Do not disable this safeguard to persist plaintext credentials.

## Deployment check status

The exact-origin version was successfully published and production logs confirm server startup. Build/typecheck and 13 unit tests passed. Live protocol verification could not proceed because Private gateway protection returned 401 for registration and 403 for health access. The earlier software-passkey and desktop-manager tests passed against the local managed backend; a successful end-to-end test of the published API is not claimed. Change visibility to Public before using desktop sync and completing that final live check.
