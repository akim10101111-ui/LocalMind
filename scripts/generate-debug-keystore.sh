#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
KEYSTORE="$ROOT_DIR/android/app/debug.keystore"

if [[ -s "$KEYSTORE" ]]; then
  echo "Android debug keystore already exists: $KEYSTORE"
  exit 0
fi

if ! command -v keytool >/dev/null 2>&1; then
  echo "keytool was not found. Install JDK 17 or newer and retry." >&2
  exit 1
fi

mkdir -p "$(dirname "$KEYSTORE")"
keytool -genkeypair -noprompt -v \
  -keystore "$KEYSTORE" \
  -storepass android \
  -alias androiddebugkey \
  -keypass android \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000 \
  -dname "CN=Android Debug,O=Android,C=US"

test -s "$KEYSTORE"
echo "Created a local debug-only keystore. Never reuse it for a store release."
