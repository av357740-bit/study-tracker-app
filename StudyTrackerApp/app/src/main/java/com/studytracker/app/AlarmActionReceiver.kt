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
            } catch (_: Exception) {
            }
            try {
                AlarmNotifier.cancel(app, id)
                AlarmNotifier.cancelPreAlarm(app, id)
            } catch (e: Exception) {
            }

            if (action == ReminderScheduler.ACTION_SNOOZE) {
                try {
                    val snoozeEnabled = intent?.getBooleanExtra(ReminderScheduler.EXTRA_SNOOZE_ENABLED, true) ?: true
                    val snoozeCount = (intent?.getIntExtra(ReminderScheduler.EXTRA_SNOOZE_COUNT, 3) ?: 3).coerceIn(0, 10)
                    if (snoozeEnabled && snoozeCount > 0) {
                        val nextCount = (snoozeCount - 1).coerceAtLeast(0)
                        ReminderScheduler.snooze(
                            app, id, title, time, notes, level, minutes, toneUri, toneSource,
                            snoozeEnabled = nextCount > 0, snoozeCount = nextCount
                        )
                    }
                } catch (e: Exception) {
                }
            }
        } catch (e: Exception) {
            // never crash the app
        }
    }
}
