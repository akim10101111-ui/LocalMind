# Sora for Android

Sora is a separate Android app in this repository. It is intentionally isolated in `sora-android/`; the existing React Native application, server code, workflows, credentials and project files are not replaced or removed.

## Included in this first build

- Mobile chat screen with a separate conversation history drawer.
- New chat, search through local history, and delete individual conversations.
- Deep thinking toggle using the API's thinking parameter.
- Web search and URL reading tools.
- File attachment flow for supported images and documents.
- Voice dictation through Android speech recognition.
- Read answers aloud with Android TextToSpeech.
- Copy answer, light/dark theme, model selection, history export and clear-history controls.
- API key encryption using Android Keystore.

## Connect the model

1. Install Sora.
2. Open **Settings** and paste a DeepSeek API key.
3. Save the key and start a chat.

The default model is `deepseek-flash`. The app also exposes `deepseek-v4-pro` when the account has access to it.

**Important:** this is an independent Sora client, not the official DeepSeek app. It requires the user's own DeepSeek API key. API usage is billed separately by the provider; the app does not include free hosted inference or a shared API key.

Attachments are uploaded to the provider's Files API so the model can read them. Do not attach confidential files unless you are comfortable sending them to that provider. The first mobile build caps an individual attachment at 30 MiB to avoid excessive memory use on phones.

## Build locally

Requires JDK 17, Android SDK 35, and Gradle 8.9:

```bash
gradle -p sora-android :app:assembleDebug
```

APK output:

```
sora-android/app/build/outputs/apk/debug/app-debug.apk
```

## GitHub Actions

The workflow `.github/workflows/sora-android-apk.yml` builds an installable debug APK when files in this app or its workflow change. Download it from the workflow run's **Artifacts** section.

Debug builds are for testing. A stable release signature should be configured with a private keystore stored in GitHub Actions Secrets before publishing updates to users.
