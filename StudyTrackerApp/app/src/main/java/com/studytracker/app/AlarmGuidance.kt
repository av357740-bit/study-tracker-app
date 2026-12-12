package com.studytracker.app

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.PowerManager
import android.provider.Settings
import androidx.core.app.NotificationManagerCompat

/**
 * The three things only the user can do, plus the status of each one.
 *
 * Android will not let an app allow its own notifications, its own "Alarms &
 * reminders" access or its own battery setting - so the app explains them in
 * plain English, shows whether each one is already done, and opens the right
 * settings screen with one tap.
 */
object AlarmGuidance {

    const val NOTIFICATION_REQUEST_CODE = 4101

    /** Are notifications allowed for this app? */
    fun notificationsEnabled(ctx: Context): Boolean {
        return try {
            NotificationManagerCompat.from(ctx).areNotificationsEnabled()
        } catch (e: Exception) {
            true   // unknown: do not frighten the user with a wrong warning
        }
    }

    /** Is "Alarms & reminders" (exact alarms) allowed? */
    fun exactAllowed(ctx: Context): Boolean = ReminderScheduler.canExact(ctx)

    /** Is the battery setting "Unrestricted" for this app? */
    fun batteryUnrestricted(ctx: Context): Boolean {
        return try {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) {
                true
            } else {
                val pm = ctx.getSystemService(Context.POWER_SERVICE) as PowerManager
                pm.isIgnoringBatteryOptimizations(ctx.packageName)
            }
        } catch (e: Exception) {
            false
        }
    }

    /**
     * A short, honest, English status for the settings screen. It says plainly
     * when exact alarms are NOT permitted and that reminders will then ring
     * approximately.
     */
    fun statusSummary(ctx: Context): String {
        return try {
            val sb = StringBuilder()
            sb.append(if (notificationsEnabled(ctx))
                "Notifications: allowed" else
                "Notifications: NOT allowed - reminders cannot ring until you allow them")
            sb.append("\n")
            sb.append(if (exactAllowed(ctx))
                "Alarms & reminders: allowed (exact alarms)" else
                "Alarms & reminders: NOT allowed - exact alarms are blocked, so reminders " +
                    "ring approximately (a few minutes late) until you allow it")
            sb.append("\n")
            sb.append(if (batteryUnrestricted(ctx))
                "Battery: unrestricted" else
                "Battery: restricted - Android may delay reminders while the app is closed")
            sb.append("\n")
            val count = ReminderScheduler.scheduledCount(ctx)
            val next = ReminderScheduler.nextLabel(ctx)
            sb.append(
                if (count <= 0) "Scheduled alarms: none yet (sign in and open the app once)"
                else "Scheduled alarms: $count" + (if (next.isBlank()) "" else " - next: $next")
            )
            sb.toString()
        } catch (e: Exception) {
            "Alarm status could not be read"
        }
    }

    /** Opens the notification settings for this app. */
    fun openNotificationSettings(a: Activity) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                val i = Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                i.putExtra(Settings.EXTRA_APP_PACKAGE, a.packageName)
                a.startActivity(i)
                return
            }
        } catch (e: Exception) {
        }
        openAppDetails(a)
    }

    /** Opens "Alarms & reminders" for this app (Android 12+). */
    fun openExactAlarmSettings(a: Activity) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                val i = Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM)
                i.data = Uri.parse("package:" + a.packageName)
                a.startActivity(i)
                return
            }
        } catch (e: Exception) {
        }
        // older phones have no such switch - nothing to allow
        openAppDetails(a)
    }

    /** Opens the battery setting so the user can pick "Unrestricted". */
    fun openBatterySettings(a: Activity) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                val i = Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS)
                i.data = Uri.parse("package:" + a.packageName)
                a.startActivity(i)
                return
            }
        } catch (e: Exception) {
        }
        try {
            val i = Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)
            a.startActivity(i)
            return
        } catch (e: Exception) {
        }
        openAppDetails(a)
    }

    fun openAppDetails(a: Activity) {
        try {
            val i = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS)
            i.data = Uri.parse("package:" + a.packageName)
            a.startActivity(i)
        } catch (e: Exception) {
            // nothing else we can do - the guide text is still on the screen
        }
    }

    /**
     * Asks for POST_NOTIFICATIONS on Android 13+. Returns true when the system
     * dialog was shown.
     */
    fun requestNotifications(a: Activity): Boolean {
        return try {
            if (Build.VERSION.SDK_INT < 33) return false
            if (notificationsEnabled(a)) return false
            a.requestPermissions(
                arrayOf(android.Manifest.permission.POST_NOTIFICATIONS),
                NOTIFICATION_REQUEST_CODE
            )
            true
        } catch (e: Exception) {
            false
        }
    }
}
