# Keep JavascriptInterface methods so JavaScript to Java bridge continues to work
-keepattributes JavascriptInterface
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
