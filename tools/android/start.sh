#!/usr/bin/env bash
# A real Android 14 or 16 on this machine, without a phone and without hardware virtualization: slow (six to sixteen minutes to start), but real.
#   scripts/build-local.sh --setup          first, once: the Android tools
#   bash tools/android/start.sh             in the background; "ready" when it can be used, and it keeps running
#   ANDROID=16 bash tools/android/start.sh  the same with Android 16, without Google's own apps (so without Chrome)
#   python3 tools/android/phone.py …        then this
#   $ADB -s emulator-5580 emu kill          to switch it off
# Everything it makes goes to $TURTLE_ANDROID/phone.
set -euo pipefail
A=${TURTLE_ANDROID:-$HOME/.cache/turtle-android}; W=$A/phone
case ${ANDROID:-14} in
  14) LEVEL=34 AVD=turtle IMAGE="system-images;android-34;google_apis;x86_64" ;;
  16) LEVEL=36 AVD=turtle16 IMAGE="system-images;android-36;default;x86_64" ;;
  *) echo "ANDROID is 14 or 16" >&2; exit 1 ;;
esac
export JAVA_HOME=$A/jdk ANDROID_HOME=$A/sdk ANDROID_SDK_ROOT=$A/sdk ANDROID_AVD_HOME=$W/avd ANDROID_I_WANT_MY_TCG=yes
export PATH=$A/jdk/bin:$A/sdk/platform-tools:$A/sdk/emulator:$A/sdk/cmdline-tools/latest/bin:$PATH
mkdir -p "$W/avd" "$W/apps"
[ -d "$A/sdk/system-images/android-$LEVEL" ] || { { yes 2>/dev/null || true; } | sdkmanager --sdk_root="$A/sdk" "emulator" "$IMAGE" >/dev/null; }
if [ ! -d "$W/avd/$AVD.avd" ]; then
  echo no | avdmanager create avd -n "$AVD" -k "$IMAGE" -d pixel_5 >/dev/null
  # Small, so drawing it in software keeps up.
  sed -i '/^hw.lcd\.\(width\|height\|density\)\|^hw.ramSize/d' "$W/avd/$AVD.avd/config.ini"
  printf 'hw.lcd.width=720\nhw.lcd.height=1480\nhw.lcd.density=300\nhw.ramSize=3072\n' >> "$W/avd/$AVD.avd/config.ini"
fi

# Stand-ins for the apps people scroll in: the right package name and one line of text, nothing else.
B=$A/sdk/build-tools/36.0.0; J=$A/sdk/platforms/android-36/android.jar
[ -f "$W/key.jks" ] || keytool -genkeypair -keystore "$W/key.jks" -storepass android -keypass android -alias a -keyalg RSA -validity 9999 -dname CN=test 2>/dev/null
for app in com.instagram.android:Instagram com.zhiliaoapp.musically:TikTok com.google.android.youtube:YouTube; do
  p=${app%%:*}; n=${app##*:}; d=$W/apps/$p; [ -f "$d.apk" ] && continue; mkdir -p "$d/src" "$d/cls" "$d/dex"
  cat > "$d/AndroidManifest.xml" <<XML
<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="$p" android:versionCode="1" android:versionName="1"><uses-sdk android:minSdkVersion="28" android:targetSdkVersion="34"/>
<application android:label="$n" android:theme="@android:style/Theme.Material.Light.NoActionBar"><activity android:name="standin.Main" android:exported="true"><intent-filter><action android:name="android.intent.action.MAIN"/><category android:name="android.intent.category.LAUNCHER"/></intent-filter></activity></application></manifest>
XML
  cat > "$d/src/Main.java" <<JAVA
package standin; import android.app.*; import android.os.*; import android.widget.*; import android.view.*;
public class Main extends Activity { protected void onCreate(Bundle b) { super.onCreate(b); TextView t = new TextView(this); t.setText("Stand-in: $n"); t.setTextSize(30); t.setGravity(Gravity.CENTER); setContentView(t); } }
JAVA
  javac -nowarn -source 8 -target 8 -classpath "$J" -d "$d/cls" "$d/src/Main.java" 2>/dev/null
  "$B/d8" --lib "$J" --output "$d/dex" "$d"/cls/standin/*.class 2>/dev/null
  "$B/aapt2" link -I "$J" --manifest "$d/AndroidManifest.xml" -o "$d/u.apk"; (cd "$d/dex" && zip -qj ../u.apk classes.dex)
  "$B/zipalign" -f 4 "$d/u.apk" "$d/a.apk"; "$B/apksigner" sign --ks "$W/key.jks" --ks-pass pass:android --out "$d.apk" "$d/a.apk"
done

nice -n 5 emulator -avd "$AVD" -no-window -no-audio -no-boot-anim -gpu swiftshader_indirect -accel off -no-snapshot -wipe-data -no-metrics -memory 3072 -cores 3 -port 5580 > "$W/emulator.log" 2>&1 &
PHONE=$!; trap 'kill $PHONE 2>/dev/null || true' EXIT
ADB="adb -s emulator-5580"
# Android gives its own services too little time for a machine this slow, and then starts over for ever. As soon as it answers it gets
# thirty times more patience, and its services start once more.
for _ in $(seq 1 400); do
  timeout 15 $ADB root >/dev/null 2>&1 || true; sleep 2
  [ "$(timeout 15 $ADB shell 'id -u; ls -d /apex/com.android.mediaprovider/javalib 2>/dev/null | wc -l; pidof zygote64 | wc -w' 2>/dev/null | tr -d '\r\n ')" = 011 ] || continue
  timeout 20 $ADB shell "setprop ro.hw_timeout_multiplier 30; setprop pm.dexopt.install skip; setprop ctl.stop zygote; sleep 3; setprop ctl.start zygote" || true
  [ "$(timeout 15 $ADB shell getprop ro.hw_timeout_multiplier 2>/dev/null | tr -d '\r\n ')" = 30 ] && break
done
until [ "$(timeout 15 $ADB shell getprop sys.boot_completed 2>/dev/null | tr -d '\r\n ')" = 1 ]; do sleep 4; done
echo ready
wait $PHONE
