const {
  AndroidConfig,
  withAndroidManifest,
  withAndroidStyles,
  withAppBuildGradle,
  withGradleProperties,
  withStringsXml,
} = require('expo/config-plugins');

/**
 * Config plugin for modules/turtle-native.
 *
 * Expo regenerates android/ on every prebuild, so everything the native module
 * needs in the app's own manifest has to be added here rather than edited by
 * hand. The module's own manifest (modules/turtle-native/android/src/main/
 * AndroidManifest.xml) declares the services and receivers; this plugin adds the
 * app-level entries, the SDK levels and how the code is made smaller.
 *
 * Deliberately NOT added, per CLAUDE.md rule 4: QUERY_ALL_PACKAGES, Device
 * Admin, REQUEST_IGNORE_BATTERY_OPTIMIZATIONS.
 */

/** The apps in the launcher, and which app is the home screen itself. */
const MAIN_QUERIES = ['android.intent.category.LAUNCHER', 'android.intent.category.HOME'];

const mainQuery = (category) => ({
  intent: [
    {
      action: [{ $: { 'android:name': 'android.intent.action.MAIN' } }],
      category: [{ $: { 'android:name': category } }],
    },
  ],
});

/** Settings in android/gradle.properties. */
function withProperties(config, properties) {
  return withGradleProperties(config, (cfg) => {
    for (const [key, value] of Object.entries(properties)) {
      const existing = cfg.modResults.find((p) => p.type === 'property' && p.key === key);
      if (existing) existing.value = value;
      else cfg.modResults.push({ type: 'property', key, value });
    }
    return cfg;
  });
}

/** targetSdk 36 / minSdk 28, per CLAUDE.md "Tech stack". */
function withSdkVersions(config) {
  return withProperties(config, {
    'android.compileSdkVersion': '36',
    'android.targetSdkVersion': '36',
    'android.minSdkVersion': '28',
  });
}

/**
 * R8 makes the program code smaller. From 2027-02-15 Google Play wants at least 25% of the code of an app
 * like ours shrunk, renamed and optimized; scripts/check-build.py reads the numbers from the finished file.
 * Expo leaves R8 off, and its template names the rules file that forbids optimizing.
 */
function withSmallerCode(config) {
  config = withProperties(config, {
    'android.enableProguardInReleaseBuilds': 'true',
    // R8 needs more room than the 2 GB of the template.
    'org.gradle.jvmargs': '-Xmx4096m -XX:MaxMetaspaceSize=1024m',
  });
  return withAppBuildGradle(config, (cfg) => {
    const before = 'getDefaultProguardFile("proguard-android.txt")';
    const after = 'getDefaultProguardFile("proguard-android-optimize.txt")';
    if (!cfg.modResults.contents.includes(after)) {
      if (!cfg.modResults.contents.includes(before)) throw new Error('withSmallerCode: the template of build.gradle changed');
      cfg.modResults.contents = cfg.modResults.contents.replace(before, after);
    }
    return cfg;
  });
}

/**
 * The `<queries>` block. This is how the app lists the user's launcher apps
 * without QUERY_ALL_PACKAGES, and knows the home screen when it comes back.
 */
function withLauncherQueries(config) {
  return withAndroidManifest(config, (cfg) => {
    const manifest = cfg.modResults.manifest;
    if (!Array.isArray(manifest.queries)) manifest.queries = [];
    const has = (category) =>
      manifest.queries.some((q) =>
        (q.intent ?? []).some(
          (i) =>
            (i.action ?? []).some((a) => a.$?.['android:name'] === 'android.intent.action.MAIN') &&
            (i.category ?? []).some((c) => c.$?.['android:name'] === category),
        ),
      );
    for (const category of MAIN_QUERIES) if (!has(category)) manifest.queries.push(mainQuery(category));
    return cfg;
  });
}

/** The main activity has to be reachable over another app, and there is only one of it. */
function withPauseActivityFlags(config) {
  return withAndroidManifest(config, (cfg) => {
    const application = AndroidConfig.Manifest.getMainApplicationOrThrow(cfg.modResults);
    const activity = (application.activity ?? []).find(
      (a) => a.$?.['android:name'] === '.MainActivity',
    );
    if (activity) {
      // singleTask so a pause brings the existing instance forward instead of
      // stacking a second copy on top of the first.
      activity.$['android:launchMode'] = 'singleTask';
      activity.$['android:showWhenLocked'] = 'false';
      activity.$['android:turnScreenOn'] = 'false';
      activity.$['android:excludeFromRecents'] = 'false';
    }
    return cfg;
  });
}

/**
 * The back button reaches the app. On Android 16 an app for level 36 no longer hears it, unless it asks for that here, and
 * React Native 0.79 knows no other way: one swipe back pushed the turtle aside, straight into the app behind him.
 * Expo SDK 54 has a setting of its own for this (android.predictiveBackGestureEnabled).
 * https://developer.android.com/about/versions/16/behavior-changes-16#predictive-back
 */
function withBackButton(config) {
  return withAndroidManifest(config, (cfg) => {
    AndroidConfig.Manifest.getMainApplicationOrThrow(cfg.modResults).$['android:enableOnBackInvokedCallback'] = 'false';
    return cfg;
  });
}

/** The accessibility disclosure string, so Play review can find it in the APK. */
function withAccessibilityStrings(config) {
  return withStringsXml(config, (cfg) => {
    cfg.modResults = AndroidConfig.Strings.setStringItem(
      [
        {
          $: { name: 'turtle_accessibility_label', translatable: 'false' },
          // "Protecturtle", or "Protecturtle Test" for the trial app (app.config.ts).
          _: cfg.name,
        },
      ],
      cfg.modResults,
    );
    return cfg;
  });
}

/**
 * The app is dark, whatever the phone is set to. While it started, a phone in
 * light mode still drew a white strip behind Android's own buttons (seen on a
 * real Android 14, 2026-12-27).
 */
function withDarkBars(config) {
  return withAndroidStyles(config, (cfg) => {
    for (const style of cfg.modResults.resources.style ?? []) {
      if (!['AppTheme', 'Theme.App.SplashScreen'].includes(style.$.name)) continue;
      for (const name of ['android:windowLightStatusBar', 'android:windowLightNavigationBar']) {
        style.item = (style.item ?? []).filter((item) => item.$.name !== name);
        style.item.push({ $: { name }, _: 'false' });
      }
    }
    return cfg;
  });
}

module.exports = function withTurtleNative(config) {
  config = withSdkVersions(config);
  config = withSmallerCode(config);
  config = withLauncherQueries(config);
  config = withPauseActivityFlags(config);
  config = withBackButton(config);
  config = withAccessibilityStrings(config);
  config = withDarkBars(config);
  return config;
};
