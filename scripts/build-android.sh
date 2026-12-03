#!/usr/bin/env sh
# Compile l'app Android signée (APK pour installer directement + AAB pour le Play Store).
# Prérequis : JDK 21, Android SDK (API 37), android/keystore.properties (clé de signature).
# Variables : JAVA_HOME, ANDROID_HOME, ORBITE_APP_URL (défaut https://orbite.arsenic.codes)
set -eu
cd "$(dirname "$0")/.."
export JAVA_HOME="${JAVA_HOME:-$HOME/tools/jdk21}"
export ANDROID_HOME="${ANDROID_HOME:-$HOME/android-sdk}"
[ -f android/keystore.properties ] || { echo "android/keystore.properties manquant (clé de signature)"; exit 1; }
[ -f android/local.properties ] || echo "sdk.dir=$ANDROID_HOME" > android/local.properties

npx cap sync android
VERSION=$(sed -n 's/.*versionName "\(.*\)"/\1/p' android/app/build.gradle)
(cd android && ./gradlew --no-daemon -q assembleRelease bundleRelease)

mkdir -p dist
cp android/app/build/outputs/apk/release/app-release.apk "dist/orbite-$VERSION.apk"
cp android/app/build/outputs/bundle/release/app-release.aab "dist/orbite-$VERSION.aab"
ls -lh dist/orbite-"$VERSION".*
