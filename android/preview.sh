#!/usr/bin/env bash
# Run from repository root after pnpm build. Use a separate id for a test signature.
set -euo pipefail
: "${TOOLS:?Android build-tools 35 directory}" "${PLATFORM:?Android platform 35 directory}" "${KEYSTORE:?Path to private preview keystore outside checkout}"
dest=${1:-DermaBridge-3D-preview.apk}
jar="$PLATFORM/android.jar"
test -f out/face_landmarker.task
test -f out/index.html
umask 077
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
mkdir "$tmp/classes" "$tmp/dex"
sed -e 's/package="app.dermabridge.mobile"/package="app.dermabridge.mobile.preview"/' \
    -e 's/android:name=".MainActivity"/android:name="app.dermabridge.mobile.MainActivity"/' \
    -e 's/android:label="DermaBridge"/android:label="DermaBridge 3D"/' \
    android/AndroidManifest.xml > "$tmp/AndroidManifest.xml"
java -m jdk.compiler/com.sun.tools.javac.Main -source 8 -target 8 -encoding UTF-8 -classpath "$jar" -d "$tmp/classes" android/MainActivity.java
java -cp "$TOOLS/lib/d8.jar" com.android.tools.r8.D8 --min-api 26 --lib "$jar" --output "$tmp/dex" "$tmp"/classes/app/dermabridge/mobile/*.class
"$TOOLS/aapt" package -f -M "$tmp/AndroidManifest.xml" -S android/res -I "$jar" -F "$tmp/base.apk"
python3 - "$tmp" <<'PY'
from pathlib import Path
from sys import argv
from zipfile import ZipFile, ZIP_DEFLATED
root=Path(argv[1])
with ZipFile(root/'base.apk','a',ZIP_DEFLATED) as z:
    z.write(root/'dex/classes.dex','classes.dex')
    for p in Path('out').rglob('*'):
        if p.is_file():
            z.write(p,'assets/'+str(p.relative_to('out')))
PY
"$TOOLS/zipalign" -f 4 "$tmp/base.apk" "$tmp/aligned.apk"
if [[ ! -e "$KEYSTORE" ]]; then
 keytool -genkeypair -keystore "$KEYSTORE" -storepass android -keypass android -alias androiddebugkey -keyalg RSA -keysize 2048 -validity 3650 -dname "CN=DermaBridge 3D Test"
fi
java -jar "$TOOLS/lib/apksigner.jar" sign --ks "$KEYSTORE" --ks-pass pass:android --out "$dest" "$tmp/aligned.apk"
java -jar "$TOOLS/lib/apksigner.jar" verify --verbose "$dest"
"$TOOLS/aapt" dump badging "$dest" | grep -E '^(package|launchable-activity|targetSdkVersion|sdkVersion):'
