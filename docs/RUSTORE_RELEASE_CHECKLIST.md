# SoRa — RuStore release checklist

This document separates verified repository state from items that require the owner or the RuStore Console. A green debug APK workflow is not a store release.

## Verified repository state

- Android application ID: `ai.localmind.app`.
- Android namespace: `com.pocketpal` (internal namespace; do not rename without a complete migration).
- App display name: `SoRa`.
- Source Gradle version at the time of this audit: `versionCode 194`, `versionName 1.24.8`.
- Native ABI filter: `arm64-v8a`. The shipped binary targets 64-bit ARM devices; do not re-enable another ABI until every required native library is present and validated for it.
- The standard GitHub APK workflow currently builds `assembleProdDebug` and verifies that test APK. It does not by itself prove a RuStore-ready release signature.
- Store metadata was updated under `fastlane/metadata/android/en-US` and added under `fastlane/metadata/android/ru-RU`. The RuStore Console listing must still be reviewed and completed separately.

## Release signing — blocking requirement

1. Create a permanent release keystore owned by the publisher. Keep at least two secure backups outside the repository and outside public cloud storage.
2. Never use `android/app/debug.keystore` for a store release. Never commit a release keystore, passwords, private keys, provider API keys, or signing exports.
3. Configure the GitHub Actions secrets used by `.github/workflows/rustore-release.yml`:
   - `APP_RELEASE_KEYSTORE_BASE64` — Base64-encoded permanent release keystore.
   - `APP_RELEASE_STORE_PASSWORD`
   - `APP_RELEASE_KEY_ALIAS`
   - `APP_RELEASE_KEY_PASSWORD`
   The workflow decodes the keystore into the ephemeral runner temp directory, builds `assembleProdRelease`, checks that the APK certificate fingerprint matches the supplied keystore, and uploads a review artifact. It does not publish to RuStore automatically.
4. Start **SoRa RuStore release APK** manually from the GitHub Actions tab on `main`. Review the uploaded artifact and all release reports before uploading it in RuStore Console.
5. Never paste signing secrets into chat, commit them to the repository, print them in logs, or upload the keystore as a workflow artifact.
   - `APP_RELEASE_STORE_FILE`
   - `APP_RELEASE_STORE_PASSWORD`
   - `APP_RELEASE_KEY_ALIAS`
   - `APP_RELEASE_KEY_PASSWORD`
4. Add a dedicated release workflow that builds the actual production release variant, signs it with that keystore, verifies the certificate fingerprint, and uploads only the signed release artifact.
5. Keep the same package ID and signing certificate for all APK updates. Increase `versionCode` for every published update. Confirm the current values against the RuStore Console before the first upload.
6. If publishing an AAB, follow RuStore's separate upload-key and app-signature registration flow; do not assume the APK signing configuration is sufficient.

## Pre-publication engineering checks

- Confirm the current Android target SDK and all manifest permissions against RuStore's current requirements.
- Review every runtime permission and remove permissions that are not required by an active feature.
- Verify clean install, upgrade install over the last public build, app launch, chat streaming, reasoning toggle/effort cycle, attachments, speech input, memory, theme, language, history export/delete, and process-death recovery.
- Test on at least one lower-memory Android phone and one current Android version. Include a non-GMS/Huawei test only if Huawei support is claimed.
- Verify that the SoRa API remains reachable from the supported regions and mobile networks. Test VPN and no-VPN paths where relevant.
- Verify the production endpoint's rate limits, concurrency limits, payload limits, timeouts, streaming cancellation, abuse monitoring, alerting, backups, and rollback plan.
- Do not claim offline AI: the current SoRa response path uses the hosted SoRa API and requires internet access.
- Complete a privacy policy that accurately discloses prompt and attachment transmission to the SoRa service, local chat-history storage, on-device saved memory, logging/retention, processors, deletion requests, and contact details. Publish it at a stable HTTPS URL and enter that URL in the store console.
- Review open-source notices and preserve required upstream copyright/license notices. Do not remove inherited license text merely to rename the product.
- Review the Russian and English store descriptions, screenshots, support contact, age rating, category, content declaration, and data-safety answers for consistency with the shipped build.

## Release gate

Do not mark SoRa ready for RuStore until all of these are true:

- A release-signed APK or AAB has been built from the reviewed commit.
- Its package ID, version code, certificate fingerprint, ABI payload, and install/upgrade behavior have been verified.
- Automated source checks and focused functional tests pass on that exact commit.
- The production server and privacy disclosures have been reviewed.
- The RuStore Console accepts the artifact and required app-card fields.

## Useful official RuStore guidance

- App publication and APK/AAB upload requirements: https://www.rustore.ru/help/developers/publishing-and-verifying-apps/app-publication
- AAB signing and upload flow: https://www.rustore.ru/help/developers/publishing-and-verifying-apps/app-publication/upload-aab
- APK/AAB signature guidance: https://www.rustore.ru/help/developers/publishing-and-verifying-apps/app-publication/apk-signature
