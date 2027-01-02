#!/usr/bin/env bash
# The very file that goes to Google Play, on the Android of start.sh. Google never hands out the .aab itself: it
# cuts an app out of it for each phone. This does the same with Google's own tool, so what runs here is what
# someone gets from the store. Signed with a throwaway key, so it never goes over an app from the store.
#
#   bash tools/android/from-store.sh Protecturtle-1.aab out.apks
#   PACKAGE=app.protecturtle APK=out.apks python3 -u tools/android/phone.py install welcome setup back
#
# Needs one earlier build on this machine: the parts of the tool come from Gradle's own store.
set -euo pipefail
A=${TURTLE_ANDROID:-$HOME/.cache/turtle-android}
IN=$1 OUT=$2 LIB=$A/bundletool
JARS="bundletool-1.17.2 guava-32.0.1-jre failureaccess-1.0.1 protobuf-java-3.22.3 protobuf-java-util-3.22.3 aapt2-proto-8.8.2-12006047
  jose4j-0.9.5 dagger-2.28.3 javax.inject-1 auto-value-annotations-1.6.2 slf4j-api-1.7.30 error_prone_annotations-2.18.0 gson-2.10.1"
mkdir -p "$LIB"
for j in $JARS; do
  [ -f "$LIB/$j.jar" ] || cp "$(find "$A/gradle/caches/modules-2" -name "$j.jar" | head -1)" "$LIB/"
done
[ -f "$LIB/throwaway.jks" ] || "$A/jdk/bin/keytool" -genkeypair -keystore "$LIB/throwaway.jks" -storepass throwaway -keypass throwaway \
  -alias throwaway -keyalg RSA -keysize 2048 -validity 3650 -dname "CN=throwaway" 2>/dev/null
echo '{"supportedAbis":["x86_64"],"supportedLocales":["nl-NL","en-US"],"screenDensity":420,"sdkVersion":36}' > "$LIB/phone.json"
"$A/jdk/bin/java" -Xmx1500m -cp "$LIB/*" com.android.tools.build.bundletool.BundleToolMain build-apks --bundle="$IN" --output="$OUT" --overwrite \
  --ks="$LIB/throwaway.jks" --ks-pass=pass:throwaway --ks-key-alias=throwaway --key-pass=pass:throwaway \
  --aapt2="$A/sdk/build-tools/36.0.0/aapt2" --device-spec="$LIB/phone.json" 2>&1 | grep -v "Picked up" || true
ls -la "$OUT"
