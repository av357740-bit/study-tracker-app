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
            val snoozeDefault = try {
                ClassMate.settings(WidgetData.study(app)).defaultSnooze
            } catch (e: Exception) {
                10
            }

            // 1. ring: full-screen, high-priority notification with actions
            try {
                AlarmNotifier.show(app, id, title, time, notes, level, snoozeDefault)
            } catch (e: Exception) {
            }

            // 2. repeating reminders: put the next occurrence back on the alarm
            //    queue. The test alarm and snoozes are one-off, so they are skipped.
            try {
                val isTest = id == ReminderScheduler.TEST_ID
                val isSnooze = intent?.hasExtra(ReminderScheduler.EXTRA_MINUTES) == true
                if (!isTest && !isSnooze) {
                    ReminderScheduler.reschedule(app)
                }
            } catch (e: Exception) {
            }
        } catch (e: Exception) {
            // absolutely nothing here may crash the app
        }
    }
}
