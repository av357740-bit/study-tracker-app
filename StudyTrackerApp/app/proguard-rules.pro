# Keep JavaScript bridge methods intact under R8 minification
-keepattributes JavascriptInterface
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
-keepclassmembers class com.studytracker.app.** {
    @android.webkit.JavascriptInterface *;
}

# Keep Android entry points, widgets, receivers, and services
-keep public class com.studytracker.app.*Activity { *; }
-keep public class com.studytracker.app.*Provider { *; }
-keep public class com.studytracker.app.*Receiver { *; }
-keep public class com.studytracker.app.*Service { *; }
-keep public class com.studytracker.app.*Worker { *; }
-keep public class com.studytracker.app.StudyTrackerApp { *; }

# Keep source file names and line numbers for readable crash reports
-keepattributes SourceFile,LineNumberTable
-dontwarn kotlin.**
-dontwarn androidx.**
