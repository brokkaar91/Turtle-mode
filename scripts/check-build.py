#!/usr/bin/env python3
"""
The last look at a finished app file, before anyone uploads or installs it.

    python3 scripts/check-build.py app.aab store    the file for Google Play
    python3 scripts/check-build.py app.aab first    the first one there, without prices
    python3 scripts/check-build.py app.apk test     a file to try on a phone

Everything is read from the file itself, not from the settings it should have been built with:

  Paying       (src/config/billing.ts) real in a store file, with a key for the payment service; off in the first one;
               pretended in a test file. These switches are baked in while building. A leftover from an earlier build
               once left one off in a test build; the other way around would give every customer Premium for free.
  Name         the store file is the real app, for the Android version Google asks for, and not a debug file.
  Back button  it reaches the app on Android 16 too. If not, one swipe back pushes the shield away.
  Permissions  nothing but ALLOWED. Packages bring their own along, and Google shows the whole list in the store.
  Code         made smaller by R8. From 2027-02-15 Google wants at least 25% of it shrunk, renamed and optimized:
               https://support.google.com/googleplay/android-developer/answer/18852573
               And with our own rules (modules/turtle-native/android/proguard-rules.pro): without them the app does not start.
  Memory       every native library fits memory pages of 16 KB. From 2027-02-01 Google refuses the others:
               https://developer.android.com/guide/practices/page-sizes

scripts/build-local.sh runs this after every build.
"""
import json
import os
import re
import struct
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
HERMESC = REPO / 'node_modules/react-native/sdks/hermesc/linux64-bin/hermesc'
SDK = Path(os.environ.get('ANDROID_HOME') or Path(os.environ.get('TURTLE_ANDROID', Path.home() / '.cache/turtle-android')) / 'sdk')

# What the app may ask for, and why. Anything else is a package that brought its own: block it in app.config.ts.
ALLOWED = {
    'android.permission.PACKAGE_USAGE_STATS',  # how long an app was open
    'android.permission.SYSTEM_ALERT_WINDOW',  # the turtle in front of an app
    'android.permission.POST_NOTIFICATIONS',
    'android.permission.POST_PROMOTED_NOTIFICATIONS',  # the time left, in the status bar (Android 16)
    'android.permission.FOREGROUND_SERVICE',
    'android.permission.FOREGROUND_SERVICE_SPECIAL_USE',
    'android.permission.RECEIVE_BOOT_COMPLETED',  # the turtle is back after a restart
    'android.permission.VIBRATE',
    'android.permission.WAKE_LOCK',  # the widgets on the home screen
    'android.permission.INTERNET',  # buying Premium, and nothing else
    'android.permission.ACCESS_NETWORK_STATE',
    'com.android.vending.BILLING',
}
OWN = '.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION'  # Android's own, between the parts of one app
MIN_COVERAGE = 25
PAGE = 16384


def paying(z: zipfile.ZipFile) -> str:
    """'pretended', 'off', 'real' or 'no key': how buying works in this file, read from the compiled code."""
    name = next(n for n in z.namelist() if n.endswith('assets/index.android.bundle'))
    compiled = z.read(name)
    switches: dict[str, set[bool]] = {'PREMIUM_PREVIEW': set(), 'BILLING_ENABLED': set()}
    with tempfile.TemporaryDirectory() as tmp:
        code, dump = Path(tmp) / 'app.hbc', Path(tmp) / 'app.txt'
        code.write_bytes(compiled)
        subprocess.run([HERMESC, '-b', '-dump-bytecode', '-out', dump, code], check=True, capture_output=True)
        # The value is loaded into a register right before it is stored: LoadConstTrue r5 … PutById r2, r5, 13, "PREMIUM_PREVIEW"
        loaded: dict[str, bool] = {}
        with dump.open(errors='replace') as lines:
            for line in lines:
                if m := re.match(r'\s+LoadConst(True|False)\s+(r\d+)', line):
                    loaded[m[2]] = m[1] == 'True'
                elif m := re.match(r'\s+Put\w+\s+r\d+, (r\d+), .*"(PREMIUM_PREVIEW|BILLING_ENABLED)"', line):
                    if m[1] in loaded:
                        switches[m[2]].add(loaded[m[1]])
                elif m := re.match(r'\s+\w+\s+(r\d+)', line):
                    loaded.pop(m[1], None)
    for switch, found in switches.items():
        if len(found) != 1:
            sys.exit(f'Could not tell whether {switch} is on')
    if switches['PREMIUM_PREVIEW'].pop():
        return 'pretended'
    if not switches['BILLING_ENABLED'].pop():
        return 'off'
    return 'real' if re.search(rb'goog_[A-Za-z]{8}', compiled) else 'no key'


def proto(data: bytes) -> list[tuple[int, object]]:
    """The fields of one protobuf message, as (number, value). A store file keeps its manifest this way."""
    out, at = [], 0

    def number() -> int:
        nonlocal at
        value = shift = 0
        while True:
            byte = data[at]
            at += 1
            value |= (byte & 127) << shift
            shift += 7
            if byte < 128:
                return value

    while at < len(data):
        key = number()
        kind = key & 7
        if kind == 0:
            value = number()
        elif kind == 2:
            size = number()
            value, at = data[at:at + size], at + size
        else:
            size = 8 if kind == 1 else 4
            value, at = data[at:at + size], at + size
        out.append((key >> 3, value))
    return out


def elements(node: bytes):
    """Every element of a store file's manifest, as (name, attributes). Field numbers: aapt2's Resources.proto."""
    for number, element in proto(node):
        if number != 1:
            continue
        fields = proto(element)
        name = next((v.decode() for n, v in fields if n == 3), '')
        attributes = {}
        for n, v in fields:
            if n == 4:
                a = dict(proto(v))
                attributes[a.get(2, b'').decode()] = a.get(3, b'').decode()
        yield name, attributes
        for n, v in fields:
            if n == 5:
                yield from elements(v)


def manifest(path: str, z: zipfile.ZipFile) -> dict:
    if 'base/manifest/AndroidManifest.xml' in z.namelist():
        found = list(elements(z.read('base/manifest/AndroidManifest.xml')))
        first = lambda tag: next((a for n, a in found if n == tag), {})
        return {
            'package': first('manifest').get('package'),
            'version': first('manifest').get('versionCode'),
            'target': first('uses-sdk').get('targetSdkVersion'),
            'debug': first('application').get('debuggable') == 'true',
            'back': first('application').get('enableOnBackInvokedCallback') == 'false',
            'permissions': {a['name'] for n, a in found if n.startswith('uses-permission')},
        }
    aapt2 = max((SDK / 'build-tools').glob('*/aapt2'))
    dump = lambda *what: subprocess.run([aapt2, 'dump', *what, path], check=True, capture_output=True, text=True).stdout
    text = dump('badging')
    one = lambda pattern: (re.search(pattern, text) or [None, None])[1]
    return {
        'package': one(r"^package: name='([^']+)'"),
        'version': one(r"versionCode='([^']+)'"),
        'target': one(r"targetSdkVersion:'([^']+)'"),
        'debug': 'application-debuggable' in text,
        'back': re.search(r'enableOnBackInvokedCallback\(\w+\)=false', dump('xmltree', '--file', 'AndroidManifest.xml')) is not None,
        'permissions': set(re.findall(r"^uses-permission[^:]*: name='([^']+)'", text, re.M)),
    }


def page_size(library: bytes) -> int:
    """The smallest step between the parts of a 64-bit library that Android loads into memory."""
    start, = struct.unpack_from('<Q', library, 32)
    size, count = struct.unpack_from('<HH', library, 54)
    steps = [struct.unpack_from('<Q', library, start + i * size + 48)[0]
             for i in range(count) if struct.unpack_from('<I', library, start + i * size)[0] == 1]
    return min(steps)


def main(path: str, kind: str) -> int:
    store = kind != 'test'
    wrong: list[str] = []
    with zipfile.ZipFile(path) as z:
        names = z.namelist()

        pays, should = paying(z), {'store': 'real', 'first': 'off', 'test': 'pretended'}[kind]
        print(f'Paying       {pays}')
        if pays != should:
            wrong.append(f'paying should be "{should}" here' + (': EXPO_PUBLIC_REVENUECAT_ANDROID_KEY is missing in eas.json' if pays == 'no key' else ''))

        m = manifest(path, z)
        print(f'Name         {m["package"]}, version {m["version"]}, for Android level {m["target"]}')
        if store and m['package'] != 'app.protecturtle':
            wrong.append('this is not the real app')
        if m['target'] != '36':
            wrong.append('the Android level should be 36')
        if m['debug']:
            wrong.append('this is a debug file')
        print(f'Back button  {"reaches the app" if m["back"] else "lost on Android 16"}')
        if not m['back']:
            wrong.append('on Android 16 one swipe back pushes the shield away (withBackButton in withTurtleNative.js)')

        extra = sorted(p for p in m['permissions'] if p not in ALLOWED and not p.endswith(OWN))
        print(f'Permissions  {len(m["permissions"])}, of which {len(extra)} we never asked for')
        wrong += [f'permission {p}: block it in app.config.ts' for p in extra]

        dex = [z.read(n) for n in names if re.search(r'(^|/)classes\d*\.dex$', n)]
        code = sum(map(len, dex)) / 1048576
        report = next((n for n in names if n.endswith('com.android.tools/r8.json')), None)
        if report:
            stats = json.loads(z.read(report)).get('stats', {})
            # R8 writes down which part it had to leave alone; Google counts the rest.
            done = {label: 100 - stats[key] for label, key in (
                ('shrunk', 'noShrinkingPercentage'), ('renamed', 'noObfuscationPercentage'),
                ('optimized', 'noOptimizationPercentage')) if key in stats}
            print(f'Code         {code:.1f} MB, ' + ', '.join(f'{v:.0f}% {k}' for k, v in done.items()))
            wrong += [f'only {v:.0f}% of the code is {k}, Google wants {MIN_COVERAGE}%' for k, v in done.items() if v < MIN_COVERAGE]
            if len(done) != 3:
                wrong.append('R8 left no numbers about the code')
        else:
            print(f'Code         {code:.1f} MB')
            if store:
                wrong.append('R8 did not run: the code was not made smaller')
        # Our rules keep every label under its own name; R8 alone gives this one another.
        if not any(b'Lexpo/modules/kotlin/records/Field;' in d for d in dex):
            wrong.append('our rules for R8 took no part: the app cannot open its own database and never starts')

        libraries = [n for n in names if re.search(r'(^|/)lib/(arm64-v8a|x86_64)/.*\.so$', n)]
        small = sorted({n.rsplit('/', 1)[1] for n in libraries if page_size(z.read(n)) < PAGE})
        print(f'Memory       {len(libraries)} libraries, {len(small)} too tight')
        wrong += [f'{n} does not fit memory pages of 16 KB' for n in small]
        if store and not any('/arm64-v8a/' in n for n in libraries):
            wrong.append('the libraries for today\'s phones are missing')

    for problem in wrong:
        print(f'WRONG: {problem}', file=sys.stderr)
    return 1 if wrong else 0


if __name__ == '__main__':
    if len(sys.argv) != 3 or sys.argv[2] not in ('store', 'first', 'test'):
        sys.exit(__doc__)
    sys.exit(main(sys.argv[1], sys.argv[2]))
