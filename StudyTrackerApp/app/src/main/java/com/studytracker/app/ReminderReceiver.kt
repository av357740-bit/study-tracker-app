package com.studytracker.app

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/**
 * Fires when a ClassMate alarm goes off (with the app closed, over the lock
 * screen where the platform allows it).
 *
 * It shows the alarm notification and then schedules the repeating reminder
 * again. Everything is wrapped in try/catch - a failure here must never crash
 * the app.
 */
class ReminderReceiver : BroadcastReceiver() {

    override fun onReceive(ctx: Context, intent: Intent?) {
        try {
            val app = ctx.applicationContext
            val action = intent?.action
            if (action != null && action != ReminderScheduler.ACTION_FIRE) return

            val id = intent?.getStringExtra(ReminderScheduler.EXTRA_ID).orEmpty()
                .ifBlank { ReminderScheduler.TEST_ID }
            val title = intent?.getStringExtra(ReminderScheduler.EXTRA_TITLE).orEmpty()
                .ifBlank { "ClassMate reminder" }
            val time = intent?.getStringExtra(ReminderScheduler.EXTRA_TIME).orEmpty()
            val notes = intent?.getStringExtra(ReminderScheduler.EXTRA_NOTES).orEmpty()
            val level = try {
                intent?.getIntExtra(ReminderScheduler.EXTRA_LEVEL, 2) ?: 2
            } catch (e: Exception) {
                2
            }
            val toneUri = intent?.getStringExtra(ReminderScheduler.EXTRA_TONE_URI).orEmpty()
            val toneSource = intent?.getStringExtra(ReminderScheduler.EXTRA_TONE_SOURCE).orEmpty()
            val cmSettings = try {
                ClassMate.settings(WidgetData.study(app))
            } catch (e: Exception) {
                ClassMateSettings()
            }
            val snoozeDefault = cmSettings.defaultSnooze
            val isTest = id == ReminderScheduler.TEST_ID
            val isOfficialClock = id.startsWith("clock_") || id.startsWith("clk_") || id == ReminderScheduler.TIMER_ID

            // v2.19.0: Respect Study Alerts & Class Schedules Top Master Toggle strictly on Android!
            // If Master Switch is OFF, suppress any queued Study Alert broadcast (Official Clock & Test alarms still ring).
            if (!isTest && !isOfficialClock && !cmSettings.masterEnabled) {
                try { ReminderScheduler.reschedule(app) } catch (_: Exception) {}
                return
            }

            // 1. ring: full-screen, high-priority notification with actions + custom per-item audio
            try {
                AlarmNotifier.show(app, id, title, time, notes, level, snoozeDefault, toneUri, toneSource)
            } catch (e: Exception) {
            }
            try {
                if (toneUri.isNotBlank() || level >= 3) {
                    AlarmAudioPlayer.play(app, toneUri, toneSource, loop = level >= 3)
                }
            } catch (_: Exception) {
            }

            // 2. repeating reminders & official clock alarms: put the next occurrence back on the queue.
            try {
                val isTest = id == ReminderScheduler.TEST_ID
                val isSnooze = intent?.hasExtra(ReminderScheduler.EXTRA_MINUTES) == true
                if (!isTest && !isSnooze) {
                    ReminderScheduler.reschedule(app)
                    SmartNotificationEngine.scheduleClockItems(app)
                }
            } catch (e: Exception) {
            }
        } catch (e: Exception) {
            // absolutely nothing here may crash the app
        }
    }
}
