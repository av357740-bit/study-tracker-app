package com.studytracker.app

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** Handles Dismiss, Snooze, and Mark Complete buttons on Alarms, Reminders, and Study Alerts. */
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
            } catch (_: Exception) {
                2
            }
            val minutes = try {
                intent?.getIntExtra(ReminderScheduler.EXTRA_MINUTES, 10) ?: 10
            } catch (_: Exception) {
                10
            }
            val toneUri = intent?.getStringExtra(ReminderScheduler.EXTRA_TONE_URI).orEmpty()
            val toneSource = intent?.getStringExtra(ReminderScheduler.EXTRA_TONE_SOURCE).orEmpty().ifBlank { "builtin" }
            val isReminder = intent?.getBooleanExtra(ReminderScheduler.EXTRA_IS_REMINDER, false) ?: false
            val isClockReminder = intent?.getBooleanExtra(ReminderScheduler.EXTRA_IS_CLOCK_REMINDER, false) ?: false

            // Stop ringing audio & dismiss notification immediately
            try {
                AlarmAudioPlayer.stop()
            } catch (_: Exception) {
            }
            try {
                AlarmNotifier.cancel(app, id)
                AlarmNotifier.cancelPreAlarm(app, id)
            } catch (_: Exception) {
            }

            if (action == ReminderScheduler.ACTION_MARK_COMPLETE) {
                try {
                    WidgetData.markReminderOrAlertCompleteLocal(app, id, isClockReminder)
                } catch (_: Exception) {
                }
                val pending = goAsync()
                Thread {
                    try {
                        WidgetData.syncPendingAlertCompletions(app)
                    } catch (_: Exception) {
                    } finally {
                        pending.finish()
                    }
                }.start()
            } else if (action == ReminderScheduler.ACTION_SNOOZE) {
                try {
                    val snoozeEnabled = intent?.getBooleanExtra(ReminderScheduler.EXTRA_SNOOZE_ENABLED, true) ?: true
                    val snoozeCount = (intent?.getIntExtra(ReminderScheduler.EXTRA_SNOOZE_COUNT, 3) ?: 3).coerceIn(0, 10)
                    if (snoozeEnabled && snoozeCount > 0) {
                        val nextCount = (snoozeCount - 1).coerceAtLeast(0)
                        ReminderScheduler.snooze(
                            app, id, title, time, notes, level, minutes, toneUri, toneSource,
                            snoozeEnabled = nextCount > 0, snoozeCount = nextCount,
                            isReminder = isReminder, isClockReminder = isClockReminder
                        )
                    }
                } catch (_: Exception) {
                }
            }
        } catch (_: Exception) {
            // never crash the app
        }
    }
}
