# R8 makes the program code smaller (withSmallerCode in the plugin next to this). It may throw away and rename what is not used,
# everywhere. It may also rewrite code, which Google Play asks for, but not all of it can take that.

# A label (annotation) is only ever found by looking it up while the app runs. R8 sees nobody making one, and decides there are none.
# On 2027-01-02 that turned Expo's code for reading settings into "throw null": the app could not open its own database, and never started.
-keep @interface * { *; }

# A planned message is saved as a whole object, under the names in the code. With other names in every build, the next update could not
# read the messages of the one before.
-keep class expo.modules.notifications.** { *; }

# React Native, Expo and their packages look up their own classes while the app runs, and leave rewriting off themselves. Keep it that way.
-keep,allowshrinking,allowobfuscation class expo.** { *; }
-keep,allowshrinking,allowobfuscation class com.facebook.** { *; }
-keep,allowshrinking,allowobfuscation class com.swmansion.** { *; }
-keep,allowshrinking,allowobfuscation class com.horcrux.svg.** { *; }
-keep,allowshrinking,allowobfuscation class com.th3rdwave.safeareacontext.** { *; }
-keep,allowshrinking,allowobfuscation class com.reactnativeandroidwidget.** { *; }
-keep,allowshrinking,allowobfuscation class com.reactnativecommunity.** { *; }
-keep,allowshrinking,allowobfuscation class com.zoontek.** { *; }
-keep,allowshrinking,allowobfuscation class fr.greweb.** { *; }
-keep,allowshrinking,allowobfuscation class com.revenuecat.purchases.react.** { *; }
-keep,allowshrinking,allowobfuscation class com.revenuecat.purchases.hybridcommon.** { *; }

# And ours: small, and the part that has to be there every time.
-keep,allowshrinking,allowobfuscation class app.protecturtle.** { *; }
