#!/usr/bin/env bash
# Manual (no-Gradle) APK pipeline for Fireworks Atelier.
# Usage:
# Copies ../index.html into assets, then builds. Usage: ./build-apk.sh
# Output: ./FireworksAtelier.apk (debug-signed, installable; not a Play Store release build)
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT="$ROOT/project"
TOOLCHAIN="${TOOLCHAIN:-$HOME/workspace/draw-your-weapon-android/toolchain}"
export JAVA_HOME="$TOOLCHAIN/jdk"
export ANDROID_HOME="$TOOLCHAIN/android-sdk"
export ANDROID_SDK_ROOT="$ANDROID_HOME"
export PATH="$JAVA_HOME/bin:$PATH"

BUILD_TOOLS="$ANDROID_HOME/build-tools/34.0.0"
ANDROID_JAR="$ANDROID_HOME/platforms/android-34/android.jar"
BUILD="$PROJECT/build"
KEYSTORE="$PROJECT/debug.keystore"
OUT_APK="$ROOT/FireworksAtelier.apk"

cp "$ROOT/../index.html" "$PROJECT/assets/index.html"

for f in "$JAVA_HOME/bin/java" "$BUILD_TOOLS/aapt2" "$BUILD_TOOLS/d8" \
         "$BUILD_TOOLS/zipalign" "$BUILD_TOOLS/apksigner" "$ANDROID_JAR" \
         "$PROJECT/assets/index.html" "$PROJECT/AndroidManifest.xml"; do
  if [ ! -e "$f" ]; then
    echo "ERROR: missing $f" >&2
    exit 1
  fi
done

# Debug keystore: generated once, reused so updates install over previous builds.
if [ ! -f "$KEYSTORE" ]; then
  echo ">> Generating debug keystore"
  "$JAVA_HOME/bin/keytool" -genkeypair -v \
    -keystore "$KEYSTORE" -alias androiddebugkey \
    -storepass android -keypass android \
    -dname "CN=Android Debug,O=Android,C=US" \
    -keyalg RSA -keysize 2048 -validity 10000
fi

echo ">> Cleaning build dir"
rm -rf "$BUILD"
mkdir -p "$BUILD/classes" "$BUILD/dex" "$BUILD/gen"

echo ">> Compiling resources (aapt2 compile)"
"$BUILD_TOOLS/aapt2" compile --dir "$PROJECT/res" -o "$BUILD/res.zip"

echo ">> Linking resources + assets (aapt2 link)"
"$BUILD_TOOLS/aapt2" link \
  -o "$BUILD/unsigned.apk" \
  -I "$ANDROID_JAR" \
  --manifest "$PROJECT/AndroidManifest.xml" \
  -A "$PROJECT/assets" \
  --min-sdk-version 26 \
  --target-sdk-version 34 \
  --version-code 1 \
  --version-name 1.0 \
  --java "$BUILD/gen" \
  "$BUILD/res.zip"

echo ">> Compiling Java (javac)"
# shellcheck disable=SC2046
"$JAVA_HOME/bin/javac" -encoding UTF-8 -source 8 -target 8 \
  -bootclasspath "$ANDROID_JAR" \
  -classpath "$ANDROID_JAR" \
  -d "$BUILD/classes" \
  $(find "$PROJECT/src" "$BUILD/gen" -name '*.java')

echo ">> Dexing (d8)"
# shellcheck disable=SC2046
"$BUILD_TOOLS/d8" --min-api 26 --lib "$ANDROID_JAR" \
  --output "$BUILD/dex" \
  $(find "$BUILD/classes" -name '*.class')

echo ">> Packaging classes.dex into APK"
(cd "$BUILD/dex" && zip -q "$BUILD/unsigned.apk" classes.dex)

echo ">> Zipaligning"
"$BUILD_TOOLS/zipalign" -f -p 4 "$BUILD/unsigned.apk" "$BUILD/aligned.apk"

echo ">> Signing (debug key)"
"$BUILD_TOOLS/apksigner" sign \
  --ks "$KEYSTORE" --ks-key-alias androiddebugkey \
  --ks-pass pass:android --key-pass pass:android \
  --out "$OUT_APK" "$BUILD/aligned.apk"

echo ">> Verifying signature"
"$BUILD_TOOLS/apksigner" verify --verbose "$OUT_APK"

echo ">> Done: $OUT_APK ($(du -h "$OUT_APK" | cut -f1))"
