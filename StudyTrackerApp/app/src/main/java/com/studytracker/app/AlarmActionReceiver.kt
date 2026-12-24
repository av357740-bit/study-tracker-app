package com.studytracker.app

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** Handles the Snooze (5/10/15/30 min) and Dismiss buttons on the alarm. */
class AlarmActionReceiver : BroadcastReceiver() {

    override fun onReceive(ctx: Context, intent: Intent?) {
        try {
            val app = ctx.applicationContext
            val action = intent?.action.orEmpty()
            val id = intent?.getStringExtra(ReminderScheduler.EXTRA_ID).orEmpty()
            if (id.isBlank()) return

            val title = intent?.getStringExtra(ReminderScheduler.EXTRA_TITLE).orEmpty()
                .ifBlank { "ClassMate reminder" }
            val time = intent?.getStringExtra(ReminderScheduler.EXTRA_TIME).orEmpty()
            val notes = intent?.getStringExtra(ReminderScheduler.EXTRA_NOTES).orEmpty()
            val level = try {
                intent?.getIntExtra(ReminderScheduler.EXTRA_LEVEL, 2) ?: 2
            } catch (e: Exception) {
                2
            }
            val minutes = try {
                intent?.getIntExtra(ReminderScheduler.EXTRA_MINUTES, 10) ?: 10
            } catch (e: Exception) {
                10
            }
            val toneUri = intent?.getStringExtra(ReminderScheduler.EXTRA_TONE_URI).orEmpty()
            val toneSource = intent?.getStringExtra(ReminderScheduler.EXTRA_TONE_SOURCE).orEmpty().ifBlank { "builtin" }

            // the ringing notification and custom ringtone stop in both cases
            try {
                AlarmAudioPlayer.stop()
            } catch (_e: Exception) { SafeLog.w("AlarmActionReceiver", _e) }
            try {
                AlarmNotifier.cancel(app, id)
                AlarmNotifier.cancelPreAlarm(app, id)
            } catch (_e: Exception) { SafeLog.w("AlarmActionReceiver", _e) }

            if (action == ReminderScheduler.ACTION_PRE_ALARM_DISMISS) {
                try {
                    val am = app.getSystemService(Context.ALARM_SERVICE) as android.app.AlarmManager
                    val cancelIntent = Intent(app, ReminderReceiver::class.java).setAction(ReminderScheduler.ACTION_FIRE)
                    val reqCode = ("clk_" + id).hashCode() and 0x7FFFFFFF
                    val flags = android.app.PendingIntent.FLAG_NO_CREATE or
                        if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.M) android.app.PendingIntent.FLAG_IMMUTABLE else 0
                    val pi = android.app.PendingIntent.getBroadcast(app, reqCode, cancelIntent, flags)
                    if (pi != null) {
                        am.cancel(pi)
                        pi.cancel()
                    }
                } catch (_e: Exception) { SafeLog.w("AlarmActionReceiver", _e) }
                return
            }

            if (action == ReminderScheduler.ACTION_SNOOZE) {
                try {
                    ReminderScheduler.snooze(app, id, title, time, notes, level, minutes, toneUri, toneSource)
                } catch (_e: Exception) { SafeLog.w("AlarmActionReceiver", _e) }
            }
        } catch (e: Exception) {
            // never crash the app
        }
    }
}
