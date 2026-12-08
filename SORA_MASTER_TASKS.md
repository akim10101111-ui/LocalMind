# SoRa master task ledger (carry-forward)

Current working repository: https://github.com/akim10101111-ui/LocalMind
Active branch: refactor/cloud-only-cleanup
Baseline commit inspected: 18880b76fef2dff5cb8c98afd4331bed2f360285
Current published direct APK URL: https://github.com/akim10101111-ui/LocalMind/releases/download/android-apk-latest/app-prod-debug.apk
Latest APK release is ARM64-only, package ai.localmind.app, versionCode 197 / versionName 1.25.1.

## User's durable requirements
- Complete end-to-end project audit: every screen, section, interaction, button, feature, edge case, crash path, accessibility and layout; don't claim exhaustive QA without device evidence.
- Fix install/update rejection. Preserve the stable signing identity across all releases; don't regenerate/change signing key. Never call an APK installable solely because build succeeds.
- Maintain direct browser download through GitHub Releases (direct .apk asset URL), not Actions ZIP, ChatGPT sandbox, or an intermediate page.
- Keep the original SoRa logo exactly as the user specified; unify usage everywhere; remove obsolete logos/branding and old PocketPal/Pal leftovers, URLs/schemes and unused code/dependencies, but preserve database/storage compatibility.
- Fix all visual issues and redesign consistently across app; no unfinished placeholders or inert controls; make touch/press feedback remain until the action/menu actually opens.
- Composer: responsive auto-grow based on actual wrapped/pasted text (not only Enter), bounded viewport height with internal scroll, correct shrink/reset, no stale Android height events, no theme flash; restore/retain intended + menu and polish its placement/animation.
- Messages/assistant answers: correct ellipsis/menu position and alignment (not far from message), usable copy/overflow controls, reply/edit/report actions wired, code syntax highlighting/copy, long-answer layout and animation; avoid pushing controls off-screen on narrow devices.
- Settings: remove genuinely obsolete/duplicative sections and old app residue, keep About/Benchmark placement as previously requested, simplify without removing useful settings.
- Reasoning mode must be functional (not decorative); verify actual provider/backend semantics.
- Reliability: handle offline/reconnect, retry locks, timeouts, errors, prevent stuck send/loading states; robust error protection without swallowing failures.
- Data/update safety: preserve chats/history, settings, downloaded model and model files across updates; do not force repeat downloads; downloads should continue safely after app background/exit where platform permits, report progress and recover/resume.
- Audio/ASR: preserve and validate bundled Whisper payload and relevant user-requested voice functionality; no accidental regressions.
- Cloud/local model architecture: clearly audit what runtime actually uses; do not claim legacy local inference/llama.rn was removed (it remains in inspected baseline). Document provider limitations and avoid pretending another installed app can be invoked as an API if unsupported.
- Full functionality pass: all sections, menus, sheets, gestures, buttons and navigation must be functional, visually consistent and tested; add SoRa-specific improvements only after fixing user-reported issues and remove dead/unused features.
- Build deliverable: verify APK ZIP integrity, SHA-256, ABI, package/version, min SDK, alignment, V1/V2/V3 signature; publish only the final verified APK as direct release asset and keep artifact/source archive secondary.

## Known baseline findings (do not mark complete)
- Build #520 / run 47928994699 succeeds; APK SHA-256 e8a99b403d8cbbbd46f0a09bc028c9e1a47f578941977d1bfafdba6292b91aa6.
- APK signature is cryptographically valid (V2/V3 and zip alignment verified); certificate SHA-256 fingerprint fac61745dc0903786fb9ede62a962b399f7348f0bb6f899b8332667591033b9c.
- Builds #516, #519, #520 inspected: same signer fingerprint, so the signing identity is stable across these recent builds. This does NOT prove it matches the user's previously installed APK. If older installed APK has a different signer, Android blocks in-place update; obtaining that original signing key or preserving data through a safe migration is required.
- APK package ai.localmind.app; versionCode 197; versionName 1.25.1; minSdk 24; ARM64 only.
- Latest source check #456 failed: 25 suites failed / 339 passed, 331 test failures / 6975 passed / 2 skipped; 297 snapshot failures in 17 suites. Do not ignore or blanket-update snapshots without determining whether expected behavior/theme changes or regressions.
- PR #23 describes targeted composer sizing, footer and cross-chat recall; it explicitly does NOT claim a full app redesign or physical Redmi 14C install/UI test.
- Legacy local inference implementation and llama.rn still remain in inspected source.

## Acceptance gate for final APK
1. Root-cause install failure and verify signer against a known-good prior installed/released APK if obtainable; stable signing key and no signature drift.
2. Resolve functional Jest failures and snapshot diffs with deliberate review; typecheck/lint/asset validation pass.
3. Full screen/control audit and regression tests; disclose any device-only tests not possible.
4. Build ARM64 APK; validate package, version, min SDK, ZIP, 16 KB alignment, native payload, signatures and checksum.
5. Publish direct browser download URL and report exact commit, run, checksum, signing fingerprint and known limitations.
