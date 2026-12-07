#!/bin/bash
# Builds apk/ZenithChronicles.apk without Gradle or the full Android SDK, using Ubuntu's packaged tools:
#   sudo apt-get install aapt apksigner zipalign dalvik-exchange android-sdk-platform-23 openjdk-17-jdk
# The game files (index.html, css, js, assets) are bundled into the APK; the app shows them in a fullscreen WebView.
# Signing: android/zenith.keystore (created on first build). Keep it: Android only installs updates signed with the same key.
set -euo pipefail
export JAVA_TOOL_OPTIONS= _JAVA_OPTIONS= 2>/dev/null || true
cd "$(dirname "$0")/.."
SDK_JAR=${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}
OUT=build/apk; rm -rf "$OUT"; mkdir -p "$OUT"/gen "$OUT"/classes "$OUT"/assets/www apk

# 1. game files -> assets/www (only what the game needs; not the phone pad, the source art or tools)
cp index.html "$OUT"/assets/www/
cp -r css js "$OUT"/assets/www/
mkdir -p "$OUT"/assets/www/assets && cp -r assets/bg assets/sprites assets/ui assets/music "$OUT"/assets/www/assets/

# 2. resources + manifest -> R.java and a resource-only APK
aapt package -f -m -J "$OUT"/gen -M android/AndroidManifest.xml -S android/res -I "$SDK_JAR" \
  -A "$OUT"/assets -F "$OUT"/unsigned.apk -0 jpg -0 png -0 mp3

# 3. Java -> classes.dex
javac -nowarn --release 8 -encoding UTF-8 -classpath "$SDK_JAR" -d "$OUT"/classes \
  android/src/com/zenith/chronicles/*.java "$OUT"/gen/com/zenith/chronicles/R.java
dalvik-exchange --dex --min-sdk-version=21 --output="$OUT"/classes.dex "$OUT"/classes
(cd "$OUT" && aapt add -f unsigned.apk classes.dex >/dev/null)

# 4. align + sign
zipalign -f -p 4 "$OUT"/unsigned.apk "$OUT"/aligned.apk
KS=android/zenith.keystore
if [ ! -f "$KS" ]; then
  keytool -genkeypair -keystore "$KS" -storepass zenith123 -keypass zenith123 -alias zenith -keyalg RSA -keysize 2048 \
    -validity 10000 -dname "CN=Zenith Chronicles, O=Prototype" >/dev/null 2>&1
fi
apksigner sign --ks "$KS" --ks-pass pass:zenith123 --key-pass pass:zenith123 --ks-key-alias zenith \
  --min-sdk-version 21 --out apk/ZenithChronicles.apk "$OUT"/aligned.apk
apksigner verify --min-sdk-version 21 apk/ZenithChronicles.apk && ls -l apk/ZenithChronicles.apk
