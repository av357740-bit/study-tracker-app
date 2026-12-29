package com.studytracker.app

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.media.RingtoneManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat

/**
 * Builds and shows the ClassMate alarm notification.
 *
 * The notification is high priority and uses a full-screen intent, so on a phone
 * that allows it the alarm screen appears over the lock screen with the app
 * closed. Snooze (5 / 10 / 15 / 30 minutes) and Dismiss are always available as
 * notification actions, even when the full-screen screen is not allowed.
 */
object AlarmNotifier {

    const val ALARM_CHANNEL_ID = "study_tracker_alarms_v2"
    const val CHANNEL_ID = ALARM_CHANNEL_ID
    const val CHANNEL_NAME = "Study Tracker Alarms & Timers"
    const val CHANNEL_DESC = "Loud ringing alarms for Official Clock Alarms and Study Timers, even when the screen is off."

    const val REMINDER_CHANNEL_ID = "study_tracker_reminders_oneshot_v2"
    const val REMINDER_CHANNEL_NAME = "Reminders & Study Alerts (One-Shot)"
    const val REMINDER_CHANNEL_DESC = "One-shot alert sound (no looping) for Clock Reminders and Study Alerts."

    const val PRE_ALARM_CHANNEL_ID = "clock_pre_alarm_silent"
    const val PRE_ALARM_CHANNEL_NAME = "Upcoming alarm countdown"
    const val PRE_ALARM_CHANNEL_DESC = "Silent countdown notification shown 20 minutes before an alarm rings."

    /** Creates the versioned Alarm & One-Shot Reminder notification channels. Safe to call repeatedly. */
    fun ensureChannel(ctx: Context) {
        try {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
            val mgr = ctx.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            if (mgr.getNotificationChannel(ALARM_CHANNEL_ID) == null) {
                val alarmCh = NotificationChannel(
                    ALARM_CHANNEL_ID,
                    CHANNEL_NAME,
                    NotificationManager.IMPORTANCE_HIGH
                )
                alarmCh.description = CHANNEL_DESC
                alarmCh.enableVibration(true)
                alarmCh.vibrationPattern = longArrayOf(0, 600, 400, 600, 400, 600)
                alarmCh.lockscreenVisibility = Notification.VISIBILITY_PUBLIC
                alarmCh.setShowBadge(true)
                try {
                    val sound = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
                        ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)
                    if (sound != null) {
                        val attrs = AudioAttributes.Builder()
                            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                            .setUsage(AudioAttributes.USAGE_ALARM)
                            .build()
                        alarmCh.setSound(sound, attrs)
                    }
                } catch (_: Exception) {
                }
                mgr.createNotificationChannel(alarmCh)
            }
            ensureReminderChannel(ctx)
            ensurePreAlarmChannel(ctx)
        } catch (_: Exception) {
            // never crash because a channel could not be created
        }
    }

    /** Creates the dedicated One-Shot channel for Clock Reminders & Study Alerts (NO looping / USAGE_NOTIFICATION). */
    fun ensureReminderChannel(ctx: Context) {
        try {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
            val mgr = ctx.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            if (mgr.getNotificationChannel(REMINDER_CHANNEL_ID) != null) return
            val remCh = NotificationChannel(
                REMINDER_CHANNEL_ID,
                REMINDER_CHANNEL_NAME,
                NotificationManager.IMPORTANCE_HIGH
            ).apply {
                description = REMINDER_CHANNEL_DESC
                enableVibration(true)
                vibrationPattern = longArrayOf(0, 350, 200, 350)
                lockscreenVisibility = Notification.VISIBILITY_PUBLIC
                setShowBadge(true)
                // Silence channel sound when AlarmAudioPlayer handles custom/one-shot tone,
                // or use standard notification sound (never USAGE_ALARM).
                try {
                    val notifSound = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)
                    if (notifSound != null) {
                        val attrs = AudioAttributes.Builder()
                            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                            .setUsage(AudioAttributes.USAGE_NOTIFICATION)
                            .build()
                        setSound(notifSound, attrs)
                    }
                } catch (_: Exception) {
                }
            }
            mgr.createNotificationChannel(remCh)
        } catch (_: Exception) {
        }
    }

    /** Creates the silent low-importance channel for 20-minute pre-alarm countdowns. */
    fun ensurePreAlarmChannel(ctx: Context) {
        try {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
            val mgr = ctx.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            if (mgr.getNotificationChannel(PRE_ALARM_CHANNEL_ID) != null) return
            val ch = NotificationChannel(
                PRE_ALARM_CHANNEL_ID,
                PRE_ALARM_CHANNEL_NAME,
                NotificationManager.IMPORTANCE_LOW
            ).apply {
                description = PRE_ALARM_CHANNEL_DESC
                setSound(null, null)
                enableVibration(false)
                enableLights(false)
                setShowBadge(false)
                lockscreenVisibility = Notification.VISIBILITY_PUBLIC
            }
            mgr.createNotificationChannel(ch)
        } catch (_: Exception) {
        }
    }

    /** A stable notification id for one reminder. */
    fun notificationId(id: String): Int {
        return try {
            val h = id.hashCode() and 0x0FFFFFFF
            if (h == 0) 4201 else h
        } catch (e: Exception) {
            4201
        }
    }

    /** A distinct stable notification id for an alarm's silent 20-min countdown. */
    fun preAlarmNotificationId(id: String): Int {
        return try {
            val h = ("pre_" + id).hashCode() and 0x0FFFFFFF
            if (h == 0) 5201 else (h + 0x10000000)
        } catch (_: Exception) {
            5201
        }
    }

    /**
     * Shows the Alarm (looping, exact 3 buttons: Dismiss, Snooze 10m, Open)
     * or One-Shot Reminder / Study Alert (no loop, exact 3 buttons: Mark Complete, Snooze 15m, Dismiss).
     * Returns true when the notification was posted.
     */
    fun show(
        ctx: Context,
        id: String,
        title: String,
        time: String,
        notes: String,
        level: Int,
        snoozeDefault: Int,
        toneUri: String = "",
        toneSource: String = "builtin",
        snoozeEnabled: Boolean = true,
        snoozeCount: Int = 3,
        isReminder: Boolean = false,
        isClockReminder: Boolean = false
    ): Boolean {
        return try {
            ensureChannel(ctx)
            val app = ctx.applicationContext

            // Where a tap on the notification goes: full alarm screen for Alarms/Timers, Clock/Alerts tab for Reminders.
            val fullIntent = Intent(app, AlarmActivity::class.java).apply {
                addFlags(
                    Intent.FLAG_ACTIVITY_NEW_TASK or
                        Intent.FLAG_ACTIVITY_CLEAR_TOP or
                        Intent.FLAG_ACTIVITY_EXCLUDE_FROM_RECENTS
                )
                putExtra(ReminderScheduler.EXTRA_ID, id)
                putExtra(ReminderScheduler.EXTRA_TITLE, title)
                putExtra(ReminderScheduler.EXTRA_TIME, time)
                putExtra(ReminderScheduler.EXTRA_NOTES, notes)
                putExtra(ReminderScheduler.EXTRA_LEVEL, level)
                putExtra(ReminderScheduler.EXTRA_MINUTES, if (isReminder) 15 else snoozeDefault)
                putExtra(ReminderScheduler.EXTRA_SNOOZE_MIN, if (isReminder) 15 else snoozeDefault)
                putExtra(ReminderScheduler.EXTRA_SNOOZE_ENABLED, snoozeEnabled)
                putExtra(ReminderScheduler.EXTRA_SNOOZE_COUNT, snoozeCount)
                putExtra(ReminderScheduler.EXTRA_TONE_URI, toneUri)
                putExtra(ReminderScheduler.EXTRA_TONE_SOURCE, toneSource)
                putExtra(ReminderScheduler.EXTRA_IS_REMINDER, isReminder)
                putExtra(ReminderScheduler.EXTRA_IS_CLOCK_REMINDER, isClockReminder)
            }
            val fullPi = PendingIntent.getActivity(
                app, notificationId(id), fullIntent, piFlags()
            )

            val targetChannel = if (isReminder) REMINDER_CHANNEL_ID else ALARM_CHANNEL_ID
            val builder = NotificationCompat.Builder(app, targetChannel)
                .setSmallIcon(R.drawable.ic_ring_on)
                .setContentTitle(title)
                .setContentText(bodyText(time, notes, isReminder))
                .setStyle(NotificationCompat.BigTextStyle().bigText(bodyText(time, notes, isReminder)))
                .setPriority(if (isReminder) NotificationCompat.PRIORITY_HIGH else NotificationCompat.PRIORITY_MAX)
                .setCategory(if (isReminder) NotificationCompat.CATEGORY_REMINDER else NotificationCompat.CATEGORY_ALARM)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setAutoCancel(isReminder)
                .setOngoing(!isReminder)
                .setWhen(System.currentTimeMillis())
                .setShowWhen(true)
                .setOnlyAlertOnce(false)
                .setContentIntent(fullPi)

            if (!isReminder) {
                builder.setFullScreenIntent(fullPi, true)
                // Official Alarms & Timers: EXACT 3 visible buttons -> Dismiss, Snooze 10m, Open
                builder.addAction(
                    0,
                    "Dismiss",
                    actionPendingIntent(app, ReminderScheduler.ACTION_DISMISS, id, title, time, notes, level, 0, toneUri, toneSource, false, 0, false, false)
                )
                val alarmSnoozeMins = if (snoozeDefault > 0) snoozeDefault else 10
                builder.addAction(
                    0,
                    "Snooze ${alarmSnoozeMins}m",
                    actionPendingIntent(app, ReminderScheduler.ACTION_SNOOZE, id, title, time, notes, level, alarmSnoozeMins, toneUri, toneSource, snoozeEnabled && snoozeCount > 0, snoozeCount.coerceAtLeast(1), false, false)
                )
                builder.addAction(
                    0,
                    "Open",
                    fullPi
                )
            } else {
                // Clock Reminders & Study Alerts (One-Shot): EXACT 3 visible buttons -> Mark Complete, Snooze 15m, Dismiss
                builder.addAction(
                    0,
                    "Mark Complete",
                    actionPendingIntent(app, ReminderScheduler.ACTION_MARK_COMPLETE, id, title, time, notes, level, 0, toneUri, toneSource, false, 0, true, isClockReminder)
                )
                builder.addAction(
                    0,
                    "Snooze 15m",
                    actionPendingIntent(app, ReminderScheduler.ACTION_SNOOZE, id, title, time, notes, level, 15, toneUri, toneSource, true, snoozeCount.coerceAtLeast(1), true, isClockReminder)
                )
                builder.addAction(
                    0,
                    "Dismiss",
                    actionPendingIntent(app, ReminderScheduler.ACTION_DISMISS, id, title, time, notes, level, 0, toneUri, toneSource, false, 0, true, isClockReminder)
                )
            }

            val notification = builder.build()
            // Strict One-Shot rule: NEVER set FLAG_INSISTENT on Clock Reminders or Study Alerts!
            if (!isReminder) {
                notification.flags = notification.flags or Notification.FLAG_INSISTENT
            }

            val mgr = NotificationManagerCompat.from(app)
            if (!mgr.areNotificationsEnabled()) return false
            mgr.notify(notificationId(id), notification)
            true
        } catch (e: Exception) {
            // a notification problem must never crash the app
            false
        }
    }

    /** Shows a silent countdown notification 20 minutes before an alarm rings. */
    fun showPreAlarm(
        ctx: Context,
        id: String,
        title: String,
        triggerMs: Long,
        timeLabel: String
    ): Boolean {
        return try {
            if (id.isBlank()) return false
            val app = ctx.applicationContext
            if (triggerMs <= System.currentTimeMillis() + 5_000L) return false
            ensurePreAlarmChannel(app)
            val mgr = NotificationManagerCompat.from(app)
            if (!mgr.areNotificationsEnabled()) return false

            val openIntent = Intent(app, WebAppActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
                putExtra(WebAppActivity.EXTRA_TAB, "clock")
            }
            val openPi = PendingIntent.getActivity(
                app, preAlarmNotificationId(id), openIntent, piFlags()
            )
            val safeTitle = title.ifBlank { "Upcoming Alarm" }
            val content = if (timeLabel.isBlank()) "Alarm coming up soon" else "Rings at $timeLabel"

            val builder = NotificationCompat.Builder(app, PRE_ALARM_CHANNEL_ID)
                .setSmallIcon(R.drawable.ic_ring_on)
                .setContentTitle("⏰ $safeTitle")
                .setContentText(content)
                .setPriority(NotificationCompat.PRIORITY_LOW)
                .setCategory(NotificationCompat.CATEGORY_REMINDER)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setSilent(true)
                .setOnlyAlertOnce(true)
                .setAutoCancel(true)
                .setOngoing(false)
                .setWhen(triggerMs)
                .setShowWhen(true)
                .setContentIntent(openPi)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                builder.setUsesChronometer(true)
                builder.setChronometerCountDown(true)
            }

            mgr.notify(preAlarmNotificationId(id), builder.build())
            true
        } catch (_: Exception) {
            false
        }
    }

    /** Removes the silent 20-minute pre-alarm countdown notification for [id]. */
    fun cancelPreAlarm(ctx: Context, id: String) {
        try {
            if (id.isBlank()) return
            val mgr = NotificationManagerCompat.from(ctx.applicationContext)
            mgr.cancel(preAlarmNotificationId(id))
        } catch (_: Exception) {
        }
    }

    /** Removes the alarm notification (used by Dismiss / Snooze). */
    fun cancel(ctx: Context, id: String) {
        try {
            val mgr = NotificationManagerCompat.from(ctx.applicationContext)
            mgr.cancel(notificationId(id))
            mgr.cancel(preAlarmNotificationId(id))
        } catch (e: Exception) {
        }
    }

    private fun bodyText(time: String, notes: String, isReminder: Boolean = false): String {
        val label = if (isReminder) "Reminder" else "Alarm"
        val head = if (time.isBlank()) "Time to study" else "$label at $time"
        return if (notes.isBlank()) head else "$head\n$notes"
    }

    private fun piFlags(): Int {
        var flags = PendingIntent.FLAG_UPDATE_CURRENT
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            flags = flags or PendingIntent.FLAG_IMMUTABLE
        }
        return flags
    }

    private fun actionPendingIntent(
        app: Context,
        action: String,
        id: String,
        title: String,
        time: String,
        notes: String,
        level: Int,
        minutes: Int,
        toneUri: String = "",
        toneSource: String = "builtin",
        snoozeEnabled: Boolean = true,
        snoozeCount: Int = 3,
        isReminder: Boolean = false,
        isClockReminder: Boolean = false
    ): PendingIntent {
        val intent = Intent(app, AlarmActionReceiver::class.java).apply {
            this.action = action
            putExtra(ReminderScheduler.EXTRA_ID, id)
            putExtra(ReminderScheduler.EXTRA_TITLE, title)
            putExtra(ReminderScheduler.EXTRA_TIME, time)
            putExtra(ReminderScheduler.EXTRA_NOTES, notes)
            putExtra(ReminderScheduler.EXTRA_LEVEL, level)
            putExtra(ReminderScheduler.EXTRA_MINUTES, minutes)
            putExtra(ReminderScheduler.EXTRA_TONE_URI, toneUri)
            putExtra(ReminderScheduler.EXTRA_TONE_SOURCE, toneSource)
            putExtra(ReminderScheduler.EXTRA_SNOOZE_ENABLED, snoozeEnabled && snoozeCount > 0)
            putExtra(ReminderScheduler.EXTRA_SNOOZE_COUNT, snoozeCount.coerceIn(0, 10))
            putExtra(ReminderScheduler.EXTRA_IS_REMINDER, isReminder)
            putExtra(ReminderScheduler.EXTRA_IS_CLOCK_REMINDER, isClockReminder)
        }
        val code = (action + "|" + id + "|" + minutes).hashCode() and 0x3FFFFFFF
        return PendingIntent.getBroadcast(app, code, intent, piFlags())
    }
}
