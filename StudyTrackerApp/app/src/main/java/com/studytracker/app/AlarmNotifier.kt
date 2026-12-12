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

    const val CHANNEL_ID = "classmate_reminders"
    const val CHANNEL_NAME = "ClassMate reminders"
    const val CHANNEL_DESC = "Rings for your ClassMate reminders, even when the app is closed."

    /** Creates the notification channel. Safe to call any number of times. */
    fun ensureChannel(ctx: Context) {
        try {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
            val mgr = ctx.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            if (mgr.getNotificationChannel(CHANNEL_ID) != null) return
            val channel = NotificationChannel(
                CHANNEL_ID,
                CHANNEL_NAME,
                NotificationManager.IMPORTANCE_HIGH
            )
            channel.description = CHANNEL_DESC
            channel.enableVibration(true)
            channel.vibrationPattern = longArrayOf(0, 600, 400, 600, 400, 600)
            channel.lockscreenVisibility = Notification.VISIBILITY_PUBLIC
            channel.setShowBadge(true)
            try {
                val sound = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
                    ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)
                if (sound != null) {
                    val attrs = AudioAttributes.Builder()
                        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                        .setUsage(AudioAttributes.USAGE_ALARM)
                        .build()
                    channel.setSound(sound, attrs)
                }
            } catch (e: Exception) {
                // no ringtone available - the channel keeps the system default
            }
            mgr.createNotificationChannel(channel)
        } catch (e: Exception) {
            // never crash because a channel could not be created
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

    /**
     * Shows the alarm. Returns true when the notification was posted.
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
        toneSource: String = "builtin"
    ): Boolean {
        return try {
            ensureChannel(ctx)
            val app = ctx.applicationContext

            // Where a tap on the notification goes: the full alarm screen.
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

            val builder = NotificationCompat.Builder(app, CHANNEL_ID)
                .setSmallIcon(R.drawable.ic_ring_on)
                .setContentTitle(title)
                .setContentText(bodyText(time, notes))
                .setStyle(NotificationCompat.BigTextStyle().bigText(bodyText(time, notes)))
                .setPriority(NotificationCompat.PRIORITY_MAX)
                .setCategory(NotificationCompat.CATEGORY_ALARM)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setAutoCancel(false)
                .setOngoing(true)
                .setWhen(System.currentTimeMillis())
                .setShowWhen(true)
                .setOnlyAlertOnce(false)
                .setContentIntent(fullPi)
                .setFullScreenIntent(fullPi, true)

            // Snooze choices: 5 / 10 / 15 / 30 minutes, plus Dismiss.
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

            val notification = builder.build()
            notification.flags = notification.flags or Notification.FLAG_INSISTENT

            val mgr = NotificationManagerCompat.from(app)
            if (!mgr.areNotificationsEnabled()) return false
            mgr.notify(notificationId(id), notification)
            true
        } catch (e: Exception) {
            // a notification problem must never crash the app
            false
        }
    }

    /** Removes the alarm notification (used by Dismiss / Snooze). */
    fun cancel(ctx: Context, id: String) {
        try {
            val mgr = NotificationManagerCompat.from(ctx.applicationContext)
            mgr.cancel(notificationId(id))
        } catch (e: Exception) {
        }
    }

    private fun bodyText(time: String, notes: String): String {
        val head = if (time.isBlank()) "Time to study" else "Reminder at $time"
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
