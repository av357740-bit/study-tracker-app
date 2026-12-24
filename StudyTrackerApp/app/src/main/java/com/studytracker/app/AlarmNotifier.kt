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
 * Builds and posts AI Study Tracker notifications with strict separation between:
 *  - ALARMS (channel: classmate_reminders): loops like a real phone alarm (FLAG_INSISTENT,
 *    ongoing, full-screen over lock screen, stopped by Dismiss / Snooze / Volume / Power button).
 *  - REMINDERS (channel: study_reminder_oneshot): rings/chimes ONLY ONCE (no FLAG_INSISTENT,
 *    auto-cancel, single crisp message).
 *  - CUSTOM TONE (channel: study_custom_tone_silent): silent notification channel so when
 *    AlarmAudioPlayer plays a user MP3/ringtone, two sounds NEVER overlap!
 */
object AlarmNotifier {

    const val CHANNEL_ID = "classmate_reminders"
    const val CHANNEL_NAME = "Alarms (Looping)"
    const val CHANNEL_DESC = "Rings like a phone alarm until dismissed, snoozed, or side button is pressed."

    const val REMINDER_CHANNEL_ID = "study_reminder_oneshot"
    const val REMINDER_CHANNEL_NAME = "Reminders (One-Time)"
    const val REMINDER_CHANNEL_DESC = "Plays once as a crisp reminder notification without looping."

    const val SILENT_CHANNEL_ID = "study_custom_tone_silent"
    const val SILENT_CHANNEL_NAME = "Custom Tone Alerts"
    const val SILENT_CHANNEL_DESC = "Visual alert used when a custom MP3 or ringtone plays directly."

    const val PRE_ALARM_CHANNEL_ID = "study_pre_alarm_live"
    const val PRE_ALARM_CHANNEL_NAME = "Upcoming Alarm Countdown"
    const val PRE_ALARM_CHANNEL_DESC = "Shows a quiet live countdown 20 minutes before an alarm rings."

    /** Creates all notification channels safely. Safe to call any number of times. */
    fun ensureChannel(ctx: Context) {
        try {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
            val mgr = ctx.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

            // 1. Alarm channel (looping alarm stream)
            if (mgr.getNotificationChannel(CHANNEL_ID) == null) {
                val alarmCh = NotificationChannel(
                    CHANNEL_ID,
                    CHANNEL_NAME,
                    NotificationManager.IMPORTANCE_HIGH
                ).apply {
                    description = CHANNEL_DESC
                    enableVibration(true)
                    vibrationPattern = longArrayOf(0, 600, 400, 600, 400, 600)
                    lockscreenVisibility = Notification.VISIBILITY_PUBLIC
                    setShowBadge(true)
                    try {
                        val sound = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
                            ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)
                        if (sound != null) {
                            val attrs = AudioAttributes.Builder()
                                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                                .setUsage(AudioAttributes.USAGE_ALARM)
                                .build()
                            setSound(sound, attrs)
                        }
                    } catch (_e: Exception) { SafeLog.w("AlarmNotifier", _e) }
                }
                mgr.createNotificationChannel(alarmCh)
            }

            // 2. One-shot Reminder channel (plays ONLY ONCE on notification stream)
            if (mgr.getNotificationChannel(REMINDER_CHANNEL_ID) == null) {
                val remCh = NotificationChannel(
                    REMINDER_CHANNEL_ID,
                    REMINDER_CHANNEL_NAME,
                    NotificationManager.IMPORTANCE_HIGH
                ).apply {
                    description = REMINDER_CHANNEL_DESC
                    enableVibration(true)
                    vibrationPattern = longArrayOf(0, 220, 140, 220)
                    lockscreenVisibility = Notification.VISIBILITY_PUBLIC
                    setShowBadge(true)
                    try {
                        val sound = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)
                        if (sound != null) {
                            val attrs = AudioAttributes.Builder()
                                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                                .setUsage(AudioAttributes.USAGE_NOTIFICATION)
                                .build()
                            setSound(sound, attrs)
                        }
                    } catch (_e: Exception) { SafeLog.w("AlarmNotifier", _e) }
                }
                mgr.createNotificationChannel(remCh)
            }

            // 3. Silent visual channel (used when AlarmAudioPlayer handles custom audio — zero double-sound!)
            if (mgr.getNotificationChannel(SILENT_CHANNEL_ID) == null) {
                val silentCh = NotificationChannel(
                    SILENT_CHANNEL_ID,
                    SILENT_CHANNEL_NAME,
                    NotificationManager.IMPORTANCE_HIGH
                ).apply {
                    description = SILENT_CHANNEL_DESC
                    enableVibration(true)
                    vibrationPattern = longArrayOf(0, 400, 250, 400)
                    lockscreenVisibility = Notification.VISIBILITY_PUBLIC
                    setShowBadge(true)
                    setSound(null, null)
                }
                mgr.createNotificationChannel(silentCh)
            }

            // 4. Silent Pre-Alarm live countdown channel (20 minutes before alarm rings)
            if (mgr.getNotificationChannel(PRE_ALARM_CHANNEL_ID) == null) {
                val preCh = NotificationChannel(
                    PRE_ALARM_CHANNEL_ID,
                    PRE_ALARM_CHANNEL_NAME,
                    NotificationManager.IMPORTANCE_LOW
                ).apply {
                    description = PRE_ALARM_CHANNEL_DESC
                    enableVibration(false)
                    setSound(null, null)
                    lockscreenVisibility = Notification.VISIBILITY_PUBLIC
                    setShowBadge(false)
                }
                mgr.createNotificationChannel(preCh)
            }
        } catch (_: Exception) {
            // never crash because a channel could not be created
        }
    }

    /** A stable notification id for one reminder/alarm. */
    fun notificationId(id: String): Int {
        return try {
            val h = id.hashCode() and 0x0FFFFFFF
            if (h == 0) 4201 else h
        } catch (_: Exception) {
            4201
        }
    }

    /**
     * Posts either a looping Alarm (when [isAlarm] = true) or a one-shot Reminder
     * (when [isAlarm] = false). When [muteChannelSound] = true, the silent channel is
     * used so AlarmAudioPlayer can play a custom tone without double overlapping audio.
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
        isAlarm: Boolean = (level >= 3 || id.startsWith("clock_alarm_") || id.startsWith("clk_alarm_") || id.startsWith("tmr_") || id == ReminderScheduler.TIMER_ID || id == ReminderScheduler.TEST_ID),
        muteChannelSound: Boolean = false
    ): Boolean {
        return try {
            ensureChannel(ctx)
            val app = ctx.applicationContext

            val channelId = when {
                muteChannelSound -> SILENT_CHANNEL_ID
                isAlarm -> CHANNEL_ID
                else -> REMINDER_CHANNEL_ID
            }

            // Full-screen alarm screen intent (used for alarms; regular tap opens it or app for reminders)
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
                putExtra(ReminderScheduler.EXTRA_MINUTES, snoozeDefault)
                putExtra(ReminderScheduler.EXTRA_TONE_URI, toneUri)
                putExtra(ReminderScheduler.EXTRA_TONE_SOURCE, toneSource)
            }
            val fullPi = PendingIntent.getActivity(
                app, notificationId(id), fullIntent, piFlags()
            )

            val builder = NotificationCompat.Builder(app, channelId)
                .setSmallIcon(R.drawable.ic_ring_on)
                .setContentTitle(title)
                .setContentText(bodyText(time, notes, isAlarm))
                .setStyle(NotificationCompat.BigTextStyle().bigText(bodyText(time, notes, isAlarm)))
                .setPriority(NotificationCompat.PRIORITY_MAX)
                .setCategory(if (isAlarm) NotificationCompat.CATEGORY_ALARM else NotificationCompat.CATEGORY_REMINDER)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setAutoCancel(!isAlarm)
                .setOngoing(isAlarm)
                .setWhen(System.currentTimeMillis())
                .setShowWhen(true)
                .setOnlyAlertOnce(!isAlarm)
                .setContentIntent(fullPi)

            if (isAlarm) {
                builder.setFullScreenIntent(fullPi, true)
                for (minutes in intArrayOf(5, 10, 15, 30)) {
                    builder.addAction(
                        0,
                        "Snooze $minutes min",
                        actionPendingIntent(app, ReminderScheduler.ACTION_SNOOZE, id, title, time, notes, level, minutes, toneUri, toneSource)
                    )
                }
                builder.addAction(
                    0,
                    "Dismiss",
                    actionPendingIntent(app, ReminderScheduler.ACTION_DISMISS, id, title, time, notes, level, 0, toneUri, toneSource)
                )
            } else {
                // One-shot reminder: clean single Snooze + Done actions
                builder.addAction(
                    0,
                    "Snooze ${snoozeDefault.coerceIn(5, 60)} min",
                    actionPendingIntent(app, ReminderScheduler.ACTION_SNOOZE, id, title, time, notes, level, snoozeDefault.coerceIn(5, 60), toneUri, toneSource)
                )
                builder.addAction(
                    0,
                    "Done",
                    actionPendingIntent(app, ReminderScheduler.ACTION_DISMISS, id, title, time, notes, level, 0, toneUri, toneSource)
                )
            }

            val notification = builder.build()
            if (isAlarm && !muteChannelSound) {
                // Only true alarms loop insistently until dismissed/snoozed/side-button pressed!
                notification.flags = notification.flags or Notification.FLAG_INSISTENT
            }

            val mgr = NotificationManagerCompat.from(app)
            if (!mgr.areNotificationsEnabled()) return false
            mgr.notify(notificationId(id), notification)
            true
        } catch (_: Exception) {
            false
        }
    }

    /** Removes the alarm/reminder notification (used by Dismiss / Snooze / side button). */
    fun cancel(ctx: Context, id: String) {
        try {
            val mgr = NotificationManagerCompat.from(ctx.applicationContext)
            mgr.cancel(notificationId(id))
        } catch (_e: Exception) { SafeLog.w("AlarmNotifier", _e) }
    }

    private fun preAlarmNotifId(id: String): Int = (notificationId(id) xor 0x00400000)

    /** Shows a quiet live countdown notification 20 minutes before an alarm rings (PDF Page 7). */
    fun showPreAlarm(ctx: Context, id: String, title: String, timeLabel: String, triggerAtMs: Long): Boolean {
        return try {
            ensureChannel(ctx)
            val app = ctx.applicationContext
            val openIntent = Intent(app, WebAppActivity::class.java)
                .putExtra(WebAppActivity.EXTRA_TAB, "clock")
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
            val openPi = PendingIntent.getActivity(app, preAlarmNotifId(id), openIntent, piFlags())
            val dismissIntent = Intent(app, AlarmActionReceiver::class.java).apply {
                action = ReminderScheduler.ACTION_PRE_ALARM_DISMISS
                putExtra(ReminderScheduler.EXTRA_ID, id)
                putExtra(ReminderScheduler.EXTRA_TITLE, title)
                putExtra(ReminderScheduler.EXTRA_TIME, timeLabel)
            }
            val dismissPi = PendingIntent.getBroadcast(app, ("predis_" + id).hashCode() and 0x7FFFFFFF, dismissIntent, piFlags())

            val cleanTitle = title.ifBlank { "Alarm" }
            val sub = if (timeLabel.isBlank()) "Upcoming alarm" else "बजेगा $timeLabel बजे"
            val builder = NotificationCompat.Builder(app, PRE_ALARM_CHANNEL_ID)
                .setSmallIcon(R.drawable.ic_ring_on)
                .setContentTitle("⏰ $cleanTitle")
                .setContentText(sub)
                .setSubText("Upcoming")
                .setCategory(NotificationCompat.CATEGORY_ALARM)
                .setPriority(NotificationCompat.PRIORITY_LOW)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setOngoing(true)
                .setOnlyAlertOnce(true)
                .setShowWhen(true)
                .setWhen(triggerAtMs)
                .setUsesChronometer(true)
                .setContentIntent(openPi)
                .addAction(0, "अभी बंद करें", dismissPi)

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                builder.setChronometerCountDown(true)
            }
            val mgr = NotificationManagerCompat.from(app)
            if (!mgr.areNotificationsEnabled()) return false
            mgr.notify(preAlarmNotifId(id), builder.build())
            true
        } catch (_e: Exception) {
            SafeLog.w("AlarmNotifier", _e)
            false
        }
    }

    /** Cancels the 20-minute pre-alarm live countdown notification. */
    fun cancelPreAlarm(ctx: Context, id: String) {
        try {
            NotificationManagerCompat.from(ctx.applicationContext).cancel(preAlarmNotifId(id))
        } catch (_e: Exception) { SafeLog.w("AlarmNotifier", _e) }
    }

    private fun bodyText(time: String, notes: String, isAlarm: Boolean): String {
        if (!isAlarm) {
            // Concise minimal-word reminder notification (user requirement!)
            return if (notes.isNotBlank()) notes.take(90) else if (time.isNotBlank()) time else "Reminder"
        }
        val head = if (time.isBlank()) "Alarm" else "Alarm at $time"
        return if (notes.isBlank() || notes == "Official Clock Alarm") head else "$head\n$notes"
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
        toneSource: String = "builtin"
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
        }
        val code = (action + "|" + id + "|" + minutes).hashCode() and 0x3FFFFFFF
        return PendingIntent.getBroadcast(app, code, intent, piFlags())
    }
}
