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

            // the ringing notification goes away in both cases
            try {
                AlarmNotifier.cancel(app, id)
            } catch (e: Exception) {
            }

            if (action == ReminderScheduler.ACTION_SNOOZE) {
                try {
                    ReminderScheduler.snooze(app, id, title, time, notes, level, minutes)
                } catch (e: Exception) {
                }
            }
        } catch (e: Exception) {
            // never crash the app
        }
    }
}
