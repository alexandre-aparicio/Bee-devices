# Bee Devices token-session validation plan

Scope: Android/Capacitor client, secure storage, legacy-session migration and transparent renewal.
Target branch: `feat/connected-device-token-sessions`.

## Client scenarios

| ID | Scenario | Expected result | Coverage/status |
|---|---|---|---|
| APP-01 | First authorization after QR pairing | Exchange legacy pairing credential for access + refresh tokens; app enters Active without another QR scan | Implement/automate |
| APP-02 | Restart app with a valid secure session | Restore session and device profile without login, QR scan or visible interruption | Implement/automate |
| APP-03 | Access token has more than 60 seconds remaining | Reuse current access token; do not refresh early | Implement/automate |
| APP-04 | Access token expires within 60 seconds | Perform one refresh, persist both new tokens, then execute the original request | Implement/automate |
| APP-05 | Several API calls need renewal simultaneously | Share one in-flight refresh; all calls continue with the new access token | Single-flight code exists; automate |
| APP-06 | Legacy session exists only in Capacitor Preferences | Move it to secure storage, remove the Preferences copy, exchange once and restore Active | Implement/automate |
| APP-07 | Secure storage already contains a migrated session | Do not fall back to or recreate a legacy Preferences session | Implement/automate |
| APP-08 | App is offline while access token remains valid | Do not erase credentials; surface/retry the network failure appropriately | Implement/automate |
| APP-09 | App is offline when refresh is required | Preserve refresh token and retry safely when connectivity returns | Client persists stable request ID in secure storage; end-to-end offline test still required |
| APP-10 | Refresh succeeds on server but response is lost | Recover the same token pair using the persisted request ID | Client + server idempotency implemented; automate client recovery test |
| APP-11 | App is terminated after refresh response but before secure persistence | Recover safely; do not strand device or replay a consumed token | Request ID is persisted before request; physical process-kill test remains |
| APP-12 | Refresh token is expired/revoked or server returns terminal 401/404 | Clear local session only for terminal authentication failures; preserve credentials on recoverable 403 (e.g. temporarily unavailable plugin) | Client handling updated; automate error-classification tests |
| APP-13 | Device is revoked by administrator | App detects revocation, clears credentials and returns to the appropriate unpaired/revoked state | Implement/automate |
| APP-14 | Secure storage plugin unavailable or access denied | Fail closed; never silently store refresh token in Preferences/plain storage | Implement/automate |
| APP-15 | Device reboot / Android process recreation | Restore secure session after unlock, without logging out | Implement/automate |
| APP-16 | Upgrade from currently deployed app with existing Preferences session | Migrate without QR re-pairing and without losing device identity/base URL | Implement/automate |

## Device / Android validation

- Test on a physical Android device, not only browser mocks.
- Verify Android Keystore-backed storage configuration and that secrets are absent from Preferences.
- Inspect logs and crash reports: access and refresh token values must never be logged.
- Test app background/resume, process kill, reboot, airplane mode, Wi-Fi loss and reconnection.
- Verify the existing QR pairing, pending approval, Horizon/Compact templates and Time Tracking permissions are unchanged.

## Release gate

Do not merge while APP-09, APP-10 or APP-11 can strand a legitimate device. Record Android OS/device, app version, tested commit SHA and CI result. A successful APK build alone does not validate secure-storage behavior or migration on a physical device.
