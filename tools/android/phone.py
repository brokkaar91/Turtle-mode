"""Uses the app on the Android of start.sh, as someone with a phone would, and says what it sees.

    TURTLE_ARCHS=x86_64 bash scripts/build-local.sh --proef app-x86.apk     (this Android needs its own build)
    APK=app-x86.apk python3 -u tools/android/phone.py ready calm apps install welcome setup day away
    NEXT=newer-x86.apk python3 -u tools/android/phone.py update month over buy                    (what Geoff does with a new test app)
    python3 -u tools/android/phone.py chrome sites deep asleep                                      (rabbit holes and the back door, in a real Chrome)
    python3 -u tools/android/phone.py back                                                          (one swipe back never opens the app behind him; look at this on the newest Android)
    python3 -u tools/android/phone.py swiped backup                                                 (our screens are gone, and he comes all the same)
    PACKAGE=app.protecturtle NEXT=store-with-prices.apk python3 -u tools/android/phone.py update prices      (does the payment service survive the smaller code?)
    python3 -u tools/android/phone.py widget share                                                  (the turtle on the home screen, and the race as a picture)
    python3 -u tools/android/phone.py typing grows beach friend                                           (does the keyboard cover what someone types?)
    PACKAGE=app.protecturtle APK=store.apks python3 -u tools/android/phone.py install welcome setup …    (the real app instead of the test app: from-store.sh)

Every step is a function below, so `python3 phone.py "tab('Race')"` works too. Pictures and the log go to $TURTLE_ANDROID/phone.
Slow: a step takes from half a minute to four. Reading the screen pushes our service aside for a moment, so tapping waits until it is back.
"""
import glob, html, json, os, re, sqlite3, subprocess, sys, tempfile, time, zipfile

A = os.environ.get('TURTLE_ANDROID', os.path.expanduser('~/.cache/turtle-android')); W = A + '/phone'
P = os.environ.get('PACKAGE', 'app.protecturtle.test'); SERVICE = f'{P}/app.protecturtle.nativemodule.TurtleAccessibilityService'
IG, TT, YT = 'com.instagram.android', 'com.zhiliaoapp.musically', 'com.google.android.youtube'; CHROME = 'com.android.chrome'
ADB = [A + '/sdk/platform-tools/adb', '-s', 'emulator-' + os.environ.get('PORT', '5580')]; DB = f'/data/data/{P}/files/SQLite'; T0 = time.time()

def log(*a): print('%4.0f s' % (time.time() - T0), *a, flush=True)
def adb(*a, t=300):
    r = subprocess.run(ADB + list(a), capture_output=True, text=True, timeout=t); return (r.stdout + r.stderr).strip()
def sh(c, t=60):
    try: return subprocess.run(ADB + ['shell', c], capture_output=True, text=True, timeout=t).stdout
    except subprocess.TimeoutExpired: return '(too slow)'
def screen(t=90):
    """Every text on screen: (text, box, can be tapped)."""
    out = sh('uiautomator dump /sdcard/u.xml >/dev/null 2>&1; cat /sdcard/u.xml; rm -f /sdcard/u.xml', t); L = []
    for m in re.finditer(r'<node [^>]*>', out):
        g = lambda k: (re.search(k + r'="([^"]*)"', m.group(0)) or [0, ''])[1]
        s = html.unescape(g('text') or g('content-desc')); b = [int(x) for x in re.findall(r'\d+', g('bounds'))]
        if s and len(b) == 4: L.append((s, b, g('clickable') == 'true'))
    return L
def words(L): return ' | '.join(x[0][:60] for x in L)
def front(): return (re.search(r'(?:topResumedActivity|mResumedActivity|ResumedActivity)[^\n]*?u0 ([^ }]+)', sh('dumpsys activity activities', 40)) or [0, '?'])[1]
def photo(name):
    with open(f'{W}/{name}.png', 'wb') as f: f.write(subprocess.run(ADB + ['exec-out', 'screencap', '-p'], capture_output=True, timeout=60).stdout)
    log('photo', name)
def bound(s=120):
    t = time.time()
    while time.time() < t + s:
        if 'turtle' in sh('dumpsys accessibility | grep -A3 "Bound services"', 30): return round(time.time() - t, 1)
        time.sleep(2)
    log('service NOT connected'); return None
def comes(pkg, s=150):
    """Waits until this is in front, and says how long it took."""
    t = time.time(); v = ''
    while time.time() < t + s:
        v = front()
        if pkg in v: return round(time.time() - t, 1)
        time.sleep(.7)
    log('NOT in front:', pkg, 'but:', v); return None
def tap(what, s=150):
    e = time.time() + s; L = []
    while time.time() < e:
        L = screen(); f = [x for x in L if re.search(what, x[0], re.I)]
        if f:
            b = sorted(f, key=lambda x: (not x[2], len(x[0])))[0][1]; w = bound(); time.sleep(2)
            sh(f'input tap {(b[0] + b[2]) // 2} {(b[1] + b[3]) // 2}'); log('tapped', what, 'service back after', w); return True
        time.sleep(3)
    log('NOT seen', what, '|', words(L)[:300]); return False
def seen(what, s=400):
    """Waits for this text on screen, and says how long it took: a cold start takes minutes here."""
    t = time.time(); L = []
    while time.time() < t + s:
        L = screen()
        if any(re.search(what, x[0], re.I) for x in L): log('seen', what, 'after', round(time.time() - t), 's:', words(L)[:300]); return True
        time.sleep(4)
    log('NOT seen', what, '|', words(L)[:300]); return False
def start(): sh(f'am start -n {P}/{P}.MainActivity')
def openapp(pkg): sh(f'am start -n {pkg}/standin.Main >/dev/null 2>&1')
def home(): sh('input keyevent KEYCODE_HOME')
def visit(host):
    """Goes there in Chrome. There is no internet on this phone, but the address is all we read."""
    sh(f'am start -a android.intent.action.VIEW -d https://{host}/ -p {CHROME} >/dev/null 2>&1')

# ---- the steps

def ready():
    """Just after a start Android's own services can still fall over: three answers in a row."""
    log(adb('root', t=40)); time.sleep(3); n, e = 0, time.time() + 1500
    while time.time() < e and n < 3:
        n = n + 1 if 'package:' in sh('pm path android', 40) and 'ResumedActivity' in sh('dumpsys activity activities', 40) else 0; time.sleep(6)
    sh('settings put global window_animation_scale 0; settings put global transition_animation_scale 0; settings put global animator_duration_scale 0; svc power stayon true; settings put system screen_off_timeout 1800000')
    log('ready', n == 3)
def calm():
    """Google's own apps keep this phone so busy that Android's usage log runs a quarter of an hour behind (2026-12-29). Our test needs none of them."""
    for p in ('gms', 'gsf', 'gm', 'tts', 'as', 'as.oss', 'odad', 'calendar', 'contacts', 'dialer', 'googlequicksearchbox', 'configupdater', 'partnersetup', 'onetimeinitializer',
              'settings.intelligence', 'adservices.api', 'federatedcompute', 'apps.messaging', 'apps.wellbeing', 'apps.photos', 'apps.docs', 'apps.maps', 'apps.youtube.music'):
        sh(f'pm disable-user --user 0 com.google.android.{p}')
    sh('pm disable-user --user 0 com.android.vending; pm disable-user --user 0 com.android.chrome'); time.sleep(90); log('calm', sh('uptime').strip()[-40:])
def apps():
    for f in (IG, TT, YT): log(f, adb('install', '-r', f'{W}/apps/{f}.apk', t=590)[-60:])
def put(path):
    """An .apk, or the pieces that from-store.sh cut out of a store file."""
    if not path.endswith('.apks'): return adb('install', '-r', path, t=590)
    d = tempfile.mkdtemp(); zipfile.ZipFile(path).extractall(d); return adb('install-multiple', '-r', *glob.glob(d + '/splits/*.apk'), t=590)
def install():
    sh('settings put secure enabled_accessibility_services ""'); adb('uninstall', P, t=200)
    for _ in range(3):
        log(put(os.environ['APK'])[-120:])
        if 'package:' in sh(f'pm path {P}'): return
def welcome():
    """The very first screen, drawn by Android itself."""
    start(); e = time.time() + 400
    while time.time() < e and 'turtle.db' not in sh(f'ls {DB} 2>/dev/null', 20): time.sleep(4)
    time.sleep(45); photo('welcome'); log(words(screen())[:300])
def pull(to):
    os.makedirs(W + '/db', exist_ok=True)
    for x in ('', '-wal', '-shm'):
        if os.path.exists(f'{W}/db/{to}{x}'): os.remove(f'{W}/db/{to}{x}')
        adb('pull', f'{DB}/turtle.db{x}', f'{W}/db/{to}{x}')
    return sqlite3.connect(f'{W}/db/{to}')
def setup(day=60, stretch=3, instead=('read', 'walk', 'tea'), more=None):
    """As if someone started ten days ago: three apps, an agreement, both permissions. `more`: anything else that has to be on the phone already."""
    sh(f'appops set {P} GET_USAGE_STATS allow; appops set {P} ACCESS_RESTRICTED_SETTINGS allow; appops set {P} SYSTEM_ALERT_WINDOW allow; pm grant {P} android.permission.POST_NOTIFICATIONS; am force-stop {P}')
    c = pull('in.db'); now = int(time.time() * 1000); one = 86400000; first = time.strftime('%Y-%m-%d', time.localtime(time.time() - 9 * 86400))
    put = lambda k, v: c.execute('INSERT OR REPLACE INTO settings (key,value) VALUES (?,?)', (k, json.dumps(v)))
    for k, v in ({'language': 'nl', 'oneTotal': True, 'oneAgreement': True, 'onboardingDone': True, 'startedAt': now - 10 * one, 'age': 30, 'instead': list(instead), 'dealLog': {},
                 'baseline': {'capturedAt': now - 10 * one, 'phoneDailyMinutes': 300, 'perAppDailyMinutes': {IG: 80, TT: 60, YT: 40}, 'daysMeasured': 7},
                 'agreement': {'saved': {'deal': {'day': day, 'stretch': stretch, 'from': None, 'till': 7, 'times': None, 'lock': False, 'own': {}}, 'started': first, 'changedAt': now - 9 * one}, 'apps': {p: first for p in (IG, TT, YT)}}} | (more or {})).items(): put(k, v)
    for p, n in ((IG, 'Instagram'), (TT, 'TikTok'), (YT, 'YouTube')): c.execute('INSERT OR REPLACE INTO apps (package,label,category,selected) VALUES (?,?,?,1)', (p, n, 'scroll'))
    c.commit(); c.execute('PRAGMA wal_checkpoint(TRUNCATE)'); c.close(); own = sh(f'stat -c %u:%g {DB}/turtle.db').strip()
    sh(f'rm -f {DB}/turtle.db-wal {DB}/turtle.db-shm'); adb('push', f'{W}/db/in.db', f'{DB}/turtle.db'); sh(f'chown {own} {DB}/turtle.db; chmod 660 {DB}/turtle.db; restorecon {DB}/turtle.db'); time.sleep(5)
    for i in range(8):
        sh(f'settings put secure enabled_accessibility_services {SERVICE}; settings put secure accessibility_enabled 1'); time.sleep(9)
        if bound(5) is not None: log('service on, attempt', i + 1); break
    start(); e = time.time() + 240
    while time.time() < e and IG not in sh(f'cat /data/data/{P}/shared_prefs/turtle_native.xml 2>/dev/null', 20): time.sleep(4)
    time.sleep(12); photo('today'); log(words(screen())[:500])
def counter(what='', pkg=IG):
    c = pull('out.db'); get = lambda k: json.loads((c.execute('SELECT value FROM settings WHERE key=?', (k,)).fetchone() or ['null'])[0])
    r = (list((get('dealLog') or {}).values()) or [{}])[-1].get(pkg, {}); visit = get('dealVisit'); n = c.execute('SELECT outcome,count(*) FROM pauses GROUP BY outcome').fetchall(); c.close()
    log(f'COUNTER {what}: {r.get("spent", 0) / 1000:.1f} s in {pkg.split(".")[1]}, {r.get("run", 0) / 1000:.1f} s in a row, opened {r.get("opens", 0)}x; visit {"on" if visit else "over"}; choices {n}'); return r.get('spent', 0)
def day():
    """One visit: the breath, the pill next to the clock, the home screen, and the shield by itself when the stretch is over."""
    home(); time.sleep(5); openapp(IG); log('shield after', comes(P)); time.sleep(12); photo('shield'); log(words(screen())[:300])
    tap('^Open voor'); log('in Instagram after', comes('instagram', 90)); t = time.time(); time.sleep(8); photo('pill')
    while time.time() < t + 60: time.sleep(.3)
    home(); time.sleep(14); a = counter('after a minute'); time.sleep(25); log('STANDS STILL outside the app:', a == counter('half a minute later')); photo('home')
    openapp(IG); log('back in Instagram after', comes('instagram', 60)); log('shield by itself after', comes(P, 400)); time.sleep(14); photo('enough'); log(words(screen())[:300]); counter('after the stretch')
def away():
    """Walks away: the turtle goes along, and shells come in."""
    tap('^Ga (lezen|wandelen|thee)'); time.sleep(.6); photo('away'); time.sleep(6); log('in front:', front()); counter('after walking away'); tab('Race')
def back():
    """The back button on the shield goes home, never into the app behind it. On a page of Protecturtle it goes one page back. Android 16 hides the button from an app that does not ask for it."""
    home(); time.sleep(6); openapp(IG); log('shield after', comes(P)); time.sleep(12); sh('input keyevent KEYCODE_BACK'); time.sleep(8); v = front(); photo('back-shield')
    log('BACK on the shield leads to', v, 'WRONG' if IG in v or P in v else 'GOOD'); home(); time.sleep(6)
    start(); time.sleep(10); link('settings/sites'); seen('^Tik op een hol', 200); sh('input keyevent KEYCODE_BACK'); time.sleep(8); v = front(); photo('back-page'); log('BACK on a page leads to', v, 'GOOD' if P in v else 'WRONG')
def tab(name):
    start(); time.sleep(8); tap(f'^{name}'); time.sleep(12); photo('tab-' + name.lower()); log(words(screen())[:400])
def down(): sh('input swipe 360 1050 360 450 500'); time.sleep(5)
def reach(what):
    """Scrolls down until this text is on screen."""
    for _ in range(9):
        if any(re.search(what, x[0], re.I) for x in screen()): return True
        down()
    log('NOT reached', what); return False
def top(): [sh('input swipe 360 500 360 1300 200') for _ in range(3)]; time.sleep(5)
def update():
    """The next test app over this one, as on a real phone: he has to be back on guard without being asked."""
    log('update:', put(os.environ['NEXT'])[-80:]); log('back on guard by itself after', bound(240))
    start(); time.sleep(60); photo('update'); log(words(screen())[:300])
def message():
    """When Android will show our next dated message (the end of the free month)."""
    out = sh('dumpsys alarm', 60); L = []
    for m in re.finditer(r'Alarm\{[^\n]*' + re.escape(P) + r'\}(.*?)(?=Alarm\{|\Z)', out, re.S):
        if 'NOTIFICATION_EVENT' in m.group(1): L += re.findall(r'origWhen=([\d-]+ [\d:]+)', m.group(1))
    log('messages waiting:', sorted(set(L))); return L
def month():
    """The free month: Today says until when, and one message waits for two days before the end."""
    tab('Vandaag'); down(); photo('month'); log(words(screen())[:500]); message()
def guarded(pkg, want=True):
    """Does he come when this app opens?"""
    home(); time.sleep(6); openapp(pkg); t = comes(P, 60 if want else 40); log(pkg, 'shield after', t, 'GOOD' if (t is not None) == want else 'WRONG'); return t
def over():
    """The free month is over (the switch in the test app): the app that stays free keeps its shield, another one opens."""
    tab('Meer'); tap('^Test: de gratis maand'); time.sleep(6); photo('over-switch'); tab('Vandaag'); down(); photo('over'); log(words(screen())[:500]); message()
    guarded(TT, False); guarded(IG)
def buy():
    """Buying, which costs nothing in the test app: he guards them all again."""
    tab('Vandaag'); top(); down(); tap('^Bewaak al mijn apps'); time.sleep(12); photo('prices'); log(words(screen())[:500]); tap('^Betaal'); time.sleep(12); photo('bought'); log(words(screen())[:300])
    guarded(TT)
def prices():
    """A store version with a key: the payment service is asked for the first time. Without Google Play on this phone the prices still have to be there."""
    start(); time.sleep(8); adb('logcat', '-c'); link('paywall'); seen('^Betaal', 200); time.sleep(20); photo('prices'); log(words(screen())[:500])
    L = adb('logcat', '-d', t=60).split('\n'); log('still running:', bool(sh(f'pidof {P}').strip()), '| what it said:', [x[31:190] for x in L if re.search(r'FATAL|\[Purchases\]|ReactNativeJS', x)][-8:])
def chrome():
    """A real browser, without its questions for a new phone."""
    sh(f'pm enable {CHROME}; pm grant {CHROME} android.permission.POST_NOTIFICATIONS; am set-debug-app --persistent {CHROME}; echo "chrome --disable-fre --no-default-browser-check --no-first-run" > /data/local/tmp/chrome-command-line; chmod 644 /data/local/tmp/chrome-command-line', 120)
    visit('www.nu.nl'); log('Chrome after', comes(CHROME, 90)); time.sleep(25); photo('chrome'); log(words(screen())[:300])
def sites():
    """Closes a rabbit hole and the back door, and then goes there."""
    tab('Afspraak'); down(); down(); tap('^Websites'); time.sleep(12); photo('holes'); log(words(screen())[:400])
    tap('^Achterdeur dicht'); time.sleep(3); down(); tap('^Reddit dichtzetten'); time.sleep(6); photo('holes-closed'); log(words(screen())[:400])
    home(); time.sleep(6); visit('www.nu.nl'); log('another site: no shield', 'GOOD' if comes(P, 25) is None else 'WRONG')
    visit('www.reddit.com'); log('RABBIT HOLE: shield after', comes(P)); time.sleep(12); photo('hole'); log(words(screen())[:300])
    tap('^Nieuw tabblad'); log('in the browser after', comes(CHROME, 60)); log('an empty tab: he stays away', 'GOOD' if comes(P, 30) is None else 'WRONG'); photo('new-tab'); log(words(screen())[:200])
    visit('www.tiktok.com'); log('BACK DOOR: shield after', comes(P)); time.sleep(12); photo('door'); log(words(screen())[:300])
    tap('^Open voor'); log('in the browser after', comes(CHROME, 60)); time.sleep(60); visit('www.nu.nl'); time.sleep(20); a = counter('after a minute on tiktok.com', TT); time.sleep(30); log('STANDS STILL on another site:', a == counter('half a minute later', TT))
def deep():
    """A deep hole (gambling): he stays put, nothing to open, and somebody to talk to. And a rabbit hole that was opened anyway stays open for a while."""
    home(); time.sleep(8); tab('Afspraak'); down(); down(); tap('^Websites'); time.sleep(10); [down() for _ in range(4)]; tap('^Goksites dichtzetten'); time.sleep(6); photo('deep')
    visit('www.unibet.nl'); log('DEEP HOLE: shield after', comes(P)); log('and somebody to talk to', 'GOOD' if seen('Praat met iemand', 120) else 'WRONG'); photo('deep-shield')
    home(); time.sleep(8); visit('www.reddit.com'); comes(P); seen('zit erop', 120); time.sleep(9); tap('^Toch openen'); log('in the browser after', comes(CHROME, 60)); log('let in: he stays away', 'GOOD' if comes(P, 45) is None else 'WRONG')
def asleep():
    """Android closed Protecturtle: its service comes back, but nothing of the app runs. He has to come all the same."""
    for host, name, words_on_it in (('www.reddit.com', 'rabbit hole', 'zit erop'), ('www.instagram.com', 'back door', 'achterdeur')):
        home(); time.sleep(6); sh(f'kill -9 $(pidof {P})'); time.sleep(4); log('closed; service back after', bound(150)); time.sleep(12)
        visit('www.nu.nl'); time.sleep(12); visit(host); log(f'{name.upper()} while closed: he comes after', comes(P, 240)); log('and says so', 'GOOD' if seen(words_on_it) else 'WRONG'); photo('asleep-' + name.split()[0])

def keys():
    """Waits until Android's keyboard is up."""
    t = time.time()
    while time.time() < t + 90:
        if 'mInputShown=true' in sh('dumpsys input_method | grep mInputShown', 40): log('the keyboard is up after', round(time.time() - t, 1)); time.sleep(8); return True
        time.sleep(2)
    log('NO keyboard'); return False
def above():
    """Is the field whole, above the keyboard? Measured, not looked at: Android says where both of them are, and a field that is cut off is lower than a finger (48dp)."""
    top = re.search(r'type=ime frame=\[\d+,(\d+)\]', sh('dumpsys window', 60)); out = sh('uiautomator dump /sdcard/u.xml >/dev/null 2>&1; cat /sdcard/u.xml; rm -f /sdcard/u.xml', 90)
    field = re.search(r'class="android.widget.EditText"[^>]*bounds="\[\d+,(\d+)\]\[\d+,(\d+)\]"', out); a, b = [int(x) for x in field.groups()] if field else (0, 0); k = int(top.group(1)) if top else 0
    good = 0 < b <= k and b - a >= 90; log(f'the field is at {a} to {b}, the keyboard begins at {k}', 'GOOD' if good else 'WRONG'); return good
def grows():
    """Someone who looks up an emoji gets a higher keyboard while it is already up. The field has to move along. The two taps are on the keyboard itself: Android does not list what is on it."""
    sh('settings put secure show_ime_with_hard_keyboard 1'); link('deal'); seen('^Jouw afspraak', 200); tap('^(een van mijn|lezen)'); seen('^Iets van jezelf', 60); tap('^Iets van jezelf'); keys(); sh('input text Gitaar'); time.sleep(8); above()
    sh('input tap 216 1340'); time.sleep(9); sh('input tap 360 960'); time.sleep(9); photo('grows'); above(); [(sh('input keyevent KEYCODE_BACK'), time.sleep(3)) for _ in range(3)]
def typing():
    """What someone types stays above the keyboard: their own idea in a sheet. And the button next to it works the first time."""
    sh('settings put secure show_ime_with_hard_keyboard 1'); tab('Afspraak'); tap('^(een van mijn|lezen)'); seen('^Iets van jezelf', 60); photo('type-sheet')
    tap('^Iets van jezelf'); keys(); sh('input text Gitaar'); time.sleep(8); photo('type-sheet-keys'); above(); tap('^Toevoegen'); time.sleep(8); photo('type-sheet-added'); log(words(screen())[:400])
    sh('input keyevent KEYCODE_BACK'); time.sleep(8); photo('type-sheet-after'); log(words(screen())[:300]); tap('^Afgesproken'); time.sleep(8); log(words(screen())[:300])
def link(to):
    """Opens a page of the app by its address."""
    sh(f"am start -a android.intent.action.VIEW -d '{"protecturtletest" if P.endswith(".test") else "protecturtle"}://{to}' {P}")
def beach():
    """An address of their own, typed on the beach."""
    sh('settings put secure show_ime_with_hard_keyboard 1'); link('settings/sites'); seen('^Tik op een hol', 200); reach('^(Eigen hol|Zelf een site dichtzetten)'); tap('^(Eigen hol|Zelf een site dichtzetten)'); keys(); sh('input text tweakers.net'); time.sleep(8); photo('type-beach'); above()
def friend():
    """The key of a friend: the boxes stay above the keyboard, and a tap on them brings it back after someone put it away. (setup(more={'siteGuard': …}) first.)"""
    sh('settings put secure show_ime_with_hard_keyboard 1'); link('today'); time.sleep(9); link('pause/site-key?demo=1'); seen('Echt nodig', 200); tap('^Typ de sleutel'); keys(); sh('input text 12'); time.sleep(8); photo('type-key'); above()
    sh('input keyevent KEYCODE_BACK'); time.sleep(10); photo('type-key-away'); tap('^(Typ de sleutel|12$)'); log('put away, and back with a tap', 'GOOD' if keys() else 'WRONG'); sh('input text 3'); time.sleep(8); photo('type-key-back'); above(); log(words(screen())[:400])

def task():
    """The number of our task, and whether Android hides it: a hidden one is thrown away with the next app that opens."""
    m = re.search(r'\* Recent #\d+: Task\{\w+ #(\d+)[^\n]*:' + re.escape(P) + r'\}(.*?)(?=\* Recent #|\Z)', sh('dumpsys activity recents', 40), re.S)
    return (m.group(1), 'flg=0x' in m.group(2) and int(re.search(r'flg=0x(\w+)', m.group(2)).group(1), 16) & 0x800000 != 0) if m else (None, None)
def swipe_away():
    """Protecturtle swiped off the screen of recent apps. What runs behind it goes on."""
    home(); time.sleep(5); pid, (n, hidden) = sh(f'pidof {P}').strip(), task(); sh(f'am stack remove {n}'); time.sleep(8)
    log('swiped away, task', n, '(hidden)' if hidden else '(not hidden)', '| still running:', pid == sh(f'pidof {P}').strip(), '| screens gone:', task()[0] is None)
def swiped():
    """Our screens are gone, and the rest goes on: before an app is opened, and halfway a visit."""
    start(); time.sleep(20); swipe_away(); openapp(IG); log('SHIELD on new screens after', comes(P)); seen('^Open voor', 120); photo('swiped')
    tap('^Open voor'); log('in Instagram after', comes('instagram', 90)); t = time.time(); time.sleep(10); pid, n = sh(f'pidof {P}').strip(), task()[0]; sh(f'am stack remove {n}')
    log('swiped away halfway; still running:', pid == sh(f'pidof {P}').strip()); log('shield by itself', comes(P, 400), 's later, after', round(time.time() - t), 's in it'); seen('^Nog', 120); photo('swiped-enough'); counter('after the stretch')
def backup():
    """Without the accessibility service: the backup looks which app is in front, also after Protecturtle was swiped away."""
    home(); sh('settings put secure enabled_accessibility_services ""'); time.sleep(6); start(); time.sleep(25); log('service off; the backup runs:', 'ForegroundPollService' in sh(f'dumpsys activity services {P}', 40))
    swipe_away(); log('the backup still runs:', 'ForegroundPollService' in sh(f'dumpsys activity services {P}', 40)); openapp(TT); log('BACKUP: shield after', comes(P)); seen('^Open voor', 120); photo('backup')
    home(); sh(f'settings put secure enabled_accessibility_services {SERVICE}; settings put secure accessibility_enabled 1'); log('service on again after', bound(150))
def widget():
    """The button in the app, Android's own question, and the turtle on the home screen."""
    start(); time.sleep(8); link('settings/widgets'); seen('^Zet op mijn beginscherm', 200); tap('^Zet op mijn beginscherm'); time.sleep(8); photo('widget-ask'); log(words(screen())[:300])
    tap('^(Add to home screen|Add automatically|Toevoegen|Automatisch)'); time.sleep(8); home(); time.sleep(25); photo('widget'); log(words(screen())[:300])
def share():
    """The race as a picture, in Android's own sheet."""
    start(); time.sleep(8); link('race'); seen('^De race', 200); photo('race'); tap('^Deel mijn race'); time.sleep(25); photo('share'); log('sharing:', front(), '|', words(screen())[:300]); sh('input keyevent KEYCODE_BACK'); time.sleep(5); log('and back in', front())

if __name__ == '__main__':
    os.makedirs(W, exist_ok=True)
    for x in sys.argv[1:]:
        try: eval(x if '(' in x else x + '()')
        except Exception as e: log('ERROR in', x, repr(e)[:300])
    log('done')
