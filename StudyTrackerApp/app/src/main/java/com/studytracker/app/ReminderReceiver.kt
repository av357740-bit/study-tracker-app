package com.studytracker.app

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.PowerManager

/**
 * Fires when a Study Tracker Alarm, Clock Reminder, Study Timer, or ClassMate Study Alert goes off
 * (with the app closed, screen OFF, over the lock screen where allowed).
 *
 * Acquires a brief PARTIAL_WAKE_LOCK so CPU does not drop back into Doze before audio/notification fires.
 * Enforces strict One-Shot audio for ALL Reminders & Study Alerts (loop = false, max 12s).
 */
class ReminderReceiver : BroadcastReceiver() {

    override fun onReceive(ctx: Context, intent: Intent?) {
        val app = ctx.applicationContext
        var wakeLock: PowerManager.WakeLock? = null
        try {
            try {
                val pm = app.getSystemService(Context.POWER_SERVICE) as? PowerManager
                wakeLock = pm?.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "StudyTracker:AlarmWakeLock")?.apply {
                    setReferenceCounted(false)
                    acquire(20_000L)
                }
            } catch (_: Exception) {
            }

            val action = intent?.action
            if (action == SmartNotificationEngine.ACTION_PRE_ALARM) {
                val preId = intent.getStringExtra(ReminderScheduler.EXTRA_ID).orEmpty()
                val preTitle = intent.getStringExtra(ReminderScheduler.EXTRA_TITLE).orEmpty().ifBlank { "Upcoming Alarm" }
                val preTime = intent.getStringExtra(ReminderScheduler.EXTRA_TIME).orEmpty()
                val triggerMs = intent.getLongExtra("pre_alarm_trigger_ms", 0L)
                if (preId.isNotBlank() && triggerMs > System.currentTimeMillis() + 5_000L) {
                    AlarmNotifier.showPreAlarm(app, preId, preTitle, triggerMs, preTime)
                }
                return
            }
            if (action != null && action != ReminderScheduler.ACTION_FIRE) return

            val id = intent?.getStringExtra(ReminderScheduler.EXTRA_ID).orEmpty()
                .ifBlank { ReminderScheduler.TEST_ID }
            val title = intent?.getStringExtra(ReminderScheduler.EXTRA_TITLE).orEmpty()
                .ifBlank { "ClassMate reminder" }
            val time = intent?.getStringExtra(ReminderScheduler.EXTRA_TIME).orEmpty()
            val notes = intent?.getStringExtra(ReminderScheduler.EXTRA_NOTES).orEmpty()
            val level = try {
                intent?.getIntExtra(ReminderScheduler.EXTRA_LEVEL, 2) ?: 2
            } catch (_: Exception) {
                2
            }
            val toneUri = intent?.getStringExtra(ReminderScheduler.EXTRA_TONE_URI).orEmpty()
            val toneSource = intent?.getStringExtra(ReminderScheduler.EXTRA_TONE_SOURCE).orEmpty()
            val isTest = id == ReminderScheduler.TEST_ID
            val isTimer = id == ReminderScheduler.TIMER_ID || id.startsWith("tmr_")
            val isClockAlarm = id.startsWith("clk_alm_") || id.startsWith("clock_alm_")
            val isClockRemExtra = intent?.getBooleanExtra(ReminderScheduler.EXTRA_IS_CLOCK_REMINDER, false) ?: false
            val isClockReminder = isClockRemExtra || id.startsWith("clk_rem_") || id.startsWith("clock_rem_")
            val isOfficialClock = id.startsWith("clock_") || id.startsWith("clk_") || isTimer
            // Strict One-Shot rule: ALL Clock Reminders and Study Alerts (non-alarm, non-timer, non-test) are reminders!
            val isReminderExtra = intent?.getBooleanExtra(ReminderScheduler.EXTRA_IS_REMINDER, false) ?: false
            val isReminder = isReminderExtra || isClockReminder || (!isTest && !isTimer && !isClockAlarm && !isOfficialClock)

            val cmSettings = try {
                ClassMate.settings(WidgetData.study(app))
            } catch (_: Exception) {
                ClassMateSettings()
            }
            val extraSnoozeMin = try {
                intent?.getIntExtra(ReminderScheduler.EXTRA_SNOOZE_MIN, 0) ?: 0
            } catch (_: Exception) {
                0
            }
            val snoozeDefault = if (isReminder) 15 else if (extraSnoozeMin in 1..240) extraSnoozeMin else cmSettings.defaultSnooze

            // v2.19.0: Respect Study Alerts & Class Schedules Top Master Toggle strictly on Android!
            if (!isTest && !isOfficialClock && !cmSettings.masterEnabled) {
                try { ReminderScheduler.reschedule(app) } catch (_: Exception) {}
                return
            }

            // Dismiss any silent 20-minute countdown banner once the alarm starts ringing
            try { AlarmNotifier.cancelPreAlarm(app, id) } catch (_: Exception) {}

            val snoozeEnabled = try {
                intent?.getBooleanExtra(ReminderScheduler.EXTRA_SNOOZE_ENABLED, true) ?: true
            } catch (_: Exception) {
                true
            }
            val snoozeCount = try {
                (intent?.getIntExtra(ReminderScheduler.EXTRA_SNOOZE_COUNT, 3) ?: 3).coerceIn(0, 10)
            } catch (_: Exception) {
                3
            }

            // 1. Show Alarm (3 buttons: Dismiss/Snooze/Open) or One-Shot Reminder (3 buttons: Mark Complete/Snooze 15m/Dismiss)
            try {
                AlarmNotifier.show(
                    app, id, title, time, notes, level, snoozeDefault, toneUri, toneSource,
                    snoozeEnabled && snoozeCount > 0, snoozeCount,
                    isReminder = isReminder,
                    isClockReminder = isClockReminder
                )
            } catch (_: Exception) {
            }
            // 2. Audio: ONLY Official Alarms, Study Timers, & Test alarm loop.
            //    ALL Reminders & Study Alerts play STRICT ONE-SHOT (loop = false, max 12s) even with custom tone/urgent priority!
            try {
                if (isReminder) {
                    if (toneUri.isNotBlank()) {
                        AlarmAudioPlayer.play(app, toneUri, toneSource, loop = false, maxDurationMs = 12_000L)
                    }
                } else {
                    AlarmAudioPlayer.play(app, toneUri, toneSource, loop = true, maxDurationMs = 5 * 60 * 1000L)
                }
            } catch (_: Exception) {
            }

            // 3. Repeating reminders & official clock alarms: put the next occurrence back on the queue.
            try {
                val isSnooze = intent?.hasExtra(ReminderScheduler.EXTRA_MINUTES) == true
                if (!isTest && !isSnooze) {
                    ReminderScheduler.reschedule(app)
                    SmartNotificationEngine.scheduleClockItems(app)
                }
            } catch (_: Exception) {
            }
        } catch (_: Exception) {
            // absolutely nothing here may crash the app
        } finally {
            try {
                if (wakeLock?.isHeld == true) wakeLock.release()
            } catch (_: Exception) {
            }
        }
    }
}
