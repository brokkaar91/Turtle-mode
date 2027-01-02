import type { ExpoConfig } from 'expo/config';

/**
 * Protecturtle — Expo config.
 * The Android manifest entries the native module needs (accessibility service,
 * foreground service, overlay permission, <queries>) are added by the config
 * plugin in modules/turtle-native/plugin.
 */
/** The test app next to the real one; same switch and same addresses as src/config/trial.ts. */
const PROEF = process.env.EXPO_PUBLIC_PROEF === '1';

const config: ExpoConfig = {
  name: PROEF ? 'Protecturtle Test' : 'Protecturtle',
  // Its own EAS project (2026-12-29), with its own signing keys and version numbers.
  // The project on expo.dev is still called turtle-mode, and the two must be the same. Nobody sees it.
  slug: 'turtle-mode',
  scheme: PROEF ? 'protecturtletest' : 'protecturtle',
  version: '1.0.0',
  orientation: 'portrait',
  platforms: ['android'],
  // By day or by night like the phone, or as chosen in More (src/theme).
  userInterfaceStyle: 'automatic',
  backgroundColor: '#FFF9EF',
  // All pictures: tools/turtle/icons.py.
  icon: './assets/icon.png',
  splash: { image: './assets/splash.png', resizeMode: 'contain', backgroundColor: '#FFF9EF' },
  android: {
    // Permanent once published on Google Play: it can never change afterwards.
    package: PROEF ? 'app.protecturtle.test' : 'app.protecturtle',
    // Usage data never leaves the phone (CLAUDE.md rule 1), so Android's
    // automatic backup to Google Drive is off too.
    allowBackup: false,
    // EAS keeps the real versionCode (eas.json: appVersionSource "remote") and
    // raises it on every production build; this is only the starting value.
    versionCode: 1,
    // Android 16 (targetSdk 36) always draws edge-to-edge; opting out is no
    // longer possible, so we declare it rather than be surprised by it.
    edgeToEdgeEnabled: true,
    // compileSdk 36 / targetSdk 36 / minSdk 28 are set by the config plugin,
    // which is where Expo expects gradle-level values to come from.
    splash: {
      image: './assets/splash.png',
      resizeMode: 'contain',
      backgroundColor: '#FFF9EF',
      dark: { image: './assets/splash.png', resizeMode: 'contain', backgroundColor: '#0A1C30' },
    },
    // The turtle over his shield. Android 13+ themed icons use the monochrome layer.
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      backgroundImage: './assets/adaptive-background.png',
      monochromeImage: './assets/monochrome-icon.png',
      backgroundColor: '#FBD75A',
    },
    // No QUERY_ALL_PACKAGES, no Device Admin, no battery-optimisation request.
    permissions: [
      'android.permission.PACKAGE_USAGE_STATS',
      'android.permission.SYSTEM_ALERT_WINDOW',
      'android.permission.POST_NOTIFICATIONS',
      'android.permission.FOREGROUND_SERVICE',
      'android.permission.FOREGROUND_SERVICE_SPECIAL_USE',
      'android.permission.RECEIVE_BOOT_COMPLETED',
      'android.permission.VIBRATE',
    ],
    // What packages ask for and we don't use, so Google Play never lists it. scripts/check-build.py
    // finds new ones in the finished file.
    blockedPermissions: [
      'android.permission.QUERY_ALL_PACKAGES',
      // expo-file-system: we only write to our own cache (export, shared week image).
      'android.permission.READ_EXTERNAL_STORAGE',
      'android.permission.WRITE_EXTERNAL_STORAGE',
      // expo-notifications: messages from a server, and who sent you to the store. Our notifications come from the phone itself.
      'com.google.android.c2dm.permission.RECEIVE',
      'com.google.android.finsky.permission.BIND_GET_INSTALL_REFERRER_SERVICE',
      // expo-notifications again: a number on the app icon, per brand of phone. We never show one: nobody has to come back for a number.
      'android.permission.READ_APP_BADGE',
      'com.anddoes.launcher.permission.UPDATE_COUNT',
      'com.htc.launcher.permission.READ_SETTINGS',
      'com.htc.launcher.permission.UPDATE_SHORTCUT',
      'com.huawei.android.launcher.permission.CHANGE_BADGE',
      'com.huawei.android.launcher.permission.READ_SETTINGS',
      'com.huawei.android.launcher.permission.WRITE_SETTINGS',
      'com.majeur.launcher.permission.UPDATE_BADGE',
      'com.oppo.launcher.permission.READ_SETTINGS',
      'com.oppo.launcher.permission.WRITE_SETTINGS',
      'com.sec.android.provider.badge.permission.READ',
      'com.sec.android.provider.badge.permission.WRITE',
      'com.sonyericsson.home.permission.BROADCAST_BADGE',
      'com.sonymobile.home.permission.PROVIDER_INSERT_BADGE',
      'me.everything.badger.permission.BADGE_COUNT_READ',
      'me.everything.badger.permission.BADGE_COUNT_WRITE',
    ],
  },
  plugins: [
    'expo-router',
    './modules/turtle-native/plugin/withTurtleNative',
    // No veil behind Android's three buttons: our own colors go on under them (SystemBars in src/app/_layout.tsx colors the buttons).
    ['react-native-edge-to-edge', { android: { parentTheme: 'Default', enforceNavigationBarContrast: false } }],
    // The widgets on the home screen (src/widgets): first the turtle with what is left, in one row (Geoff, 2026-12-27),
    // then the total screen time (2026-12-13).
    [
      'react-native-android-widget',
      {
        fonts: ['./assets/fonts/TurtleRound.ttf', './assets/fonts/TurtleText.ttf'],
        widgets: [
          {
            name: 'Turtle',
            label: '@string/turtle_widget_timeleft',
            // A reference, so Android shows it in the phone's language (res/values*/strings.xml).
            description: '@string/turtle_widget_timeleft_desc',
            // One cell high; higher shows a second row, narrower fewer apps.
            minWidth: '180dp',
            minHeight: '40dp',
            targetCellWidth: 4,
            targetCellHeight: 1,
            resizeMode: 'horizontal|vertical',
            previewImage: './assets/widget-timeleft-preview.png',
            updatePeriodMillis: 1800000,
          },
          {
            name: 'ScreenTime',
            label: '@string/turtle_widget_screentime',
            description: '@string/turtle_widget_screentime_desc',
            minWidth: '110dp',
            minHeight: '110dp',
            targetCellWidth: 2,
            targetCellHeight: 2,
            resizeMode: 'horizontal|vertical',
            previewImage: './assets/widget-screentime-preview.png',
            updatePeriodMillis: 1800000,
          },
        ],
      },
    ],
    [
      'expo-notifications',
      {
        icon: './assets/notification-icon.png',
        color: '#107E77',
        defaultChannel: 'turtle-news',
      },
    ],
  ],
  experiments: { typedRoutes: true },
  // EAS cannot write into a dynamic (.ts) config, so the ids it hands out on
  // `eas init` are filled in here by hand. Neither is a secret: both appear in
  // the public expo.dev project URL.
  owner: 'brokkaar91',
  extra: {
    eas: { projectId: '5b0aa6be-62ef-4598-b602-e9e56ed6c6cb' },
  },
};

export default config;
