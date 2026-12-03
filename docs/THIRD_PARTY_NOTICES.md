# Third-party notices

## whisper.cpp — bundled Android speech-recognition model

SoRa's Android APK bundles the `ggml-base-q8_0.bin` speech-recognition model from the [ggerganov/whisper.cpp project](https://github.com/ggerganov/whisper.cpp), pinned to upstream commit `0b364b566045a405be7225ee1e415a073e04da77`.

- Asset path inside the APK: `assets/asr/base/ggml-base-q8_0.bin`
- Android app asset path: `android/app/src/main/assets/asr/base/ggml-base-q8_0.bin`
- Model size: 81,768,585 bytes
- SHA-256: `c577b9a86e7e048a0b7eada054f4dd79a56bbfa911fbdacf900ac5b567cbb7d9`
- Upstream license: MIT — see the upstream repository's `LICENSE` file.

The model is copied from APK assets into private application storage on Android's first launch. Speech transcription runs on-device. The resulting text is sent as part of the user's normal chat request; the raw microphone recording is not sent to SoRa's cloud chat endpoint by this transcription path.

The APK build workflow verifies the downloaded asset's SHA-256 and exact byte size before packaging, then verifies the copy inside the generated APK.
