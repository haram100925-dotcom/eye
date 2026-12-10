# Add project specific ProGuard / R8 rules here.
# R8 optimization and obfuscation remain active to satisfy Google Play >= 25% DEX coverage.

# Preserve stack trace line numbers (Play Console mapping.txt handles deobfuscation)
-keepattributes SourceFile,LineNumberTable,*Annotation*,Signature,InnerClasses,EnclosingMethod
-renamesourcefileattribute SourceFile

# Android WebView JavascriptInterface bridge methods
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

# Capacitor core bridge & plugin reflection annotations
-keep @com.getcapacitor.annotation.CapacitorPlugin public class * {
    @com.getcapacitor.annotation.PermissionCallback <methods>;
    @com.getcapacitor.annotation.ActivityCallback <methods>;
    @com.getcapacitor.annotation.Permission <methods>;
    @com.getcapacitor.PluginMethod public <methods>;
}
-keep public class * extends com.getcapacitor.Plugin { *; }
-keep @interface com.getcapacitor.annotation.** { *; }
-keep @interface com.getcapacitor.PluginMethod { *; }
-keepclassmembers class * extends com.getcapacitor.Plugin {
    @com.getcapacitor.annotation.ActivityCallback <methods>;
    @com.getcapacitor.annotation.PermissionCallback <methods>;
}

# @capacitor-community/admob plugin classes (reflection-invoked by Capacitor bridge)
-keep class com.getcapacitor.community.admob.** { *; }

# Google Mobile Ads SDK reflection / mediation callbacks
-keepclassmembers class com.google.android.gms.ads.** {
    public <init>(...);
    public *;
}
-keepclassmembers class com.google.ads.** {
    public <init>(...);
    public *;
}

# MainActivity entry point
-keep public class kr.pe.cronya.twa.MainActivity { *; }
