package com.studytracker.app

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/**
 * Fires when a AI Study Tracker Reminder, Official Clock Alarm, or Study Timer goes off.
 *
 * Behavior:
 *  - Official Clock Alarms, Study Timers, and Level-3 alarms -> ring like a real alarm
 *    (looping sound, full-screen over lock screen, stopped by Dismiss / Snooze / side button).
 *  - Reminders (Level 1-2, clock reminders, Study Alerts) -> single crisp ONE-TIME chime
 *    with auto-dismiss notification (never loops forever, never plays double audio!).
 */
class ReminderReceiver : BroadcastReceiver() {

    override fun onReceive(ctx: Context, intent: Intent?) {
        try {
            val app = ctx.applicationContext
            val action = intent?.action
            if (action == ReminderScheduler.ACTION_PRE_ALARM) {
                val id = intent.getStringExtra(ReminderScheduler.EXTRA_ID).orEmpty()
                if (id.isBlank()) return
                val title = intent.getStringExtra(ReminderScheduler.EXTRA_TITLE).orEmpty().ifBlank { "Alarm" }
                val time = intent.getStringExtra(ReminderScheduler.EXTRA_TIME).orEmpty()
                val triggerMs = intent.getLongExtra(ReminderScheduler.EXTRA_TRIGGER_MS, 0L)
                if (triggerMs > System.currentTimeMillis() + 5000L) {
                    AlarmNotifier.showPreAlarm(app, id, title, time, triggerMs)
                }
                return
            }
            if (action != null && action != ReminderScheduler.ACTION_FIRE) return

            val id = intent?.getStringExtra(ReminderScheduler.EXTRA_ID).orEmpty()
                .ifBlank { ReminderScheduler.TEST_ID }
            try { AlarmNotifier.cancelPreAlarm(app, id) } catch (_e: Exception) { SafeLog.w("ReminderReceiver", _e) }
            val title = intent?.getStringExtra(ReminderScheduler.EXTRA_TITLE).orEmpty()
                .ifBlank { "AI Study Tracker Reminder" }
            val time = intent?.getStringExtra(ReminderScheduler.EXTRA_TIME).orEmpty()
            val notes = intent?.getStringExtra(ReminderScheduler.EXTRA_NOTES).orEmpty()
            val level = try {
                intent?.getIntExtra(ReminderScheduler.EXTRA_LEVEL, 2) ?: 2
            } catch (_: Exception) {
                2
            }
            val toneUri = intent?.getStringExtra(ReminderScheduler.EXTRA_TONE_URI).orEmpty()
            val toneSource = intent?.getStringExtra(ReminderScheduler.EXTRA_TONE_SOURCE).orEmpty()
            val cmSettings = try {
                ClassMate.settings(WidgetData.study(app))
            } catch (_: Exception) {
                ClassMateSettings()
            }
            val snoozeDefault = cmSettings.defaultSnooze
            val isTest = id == ReminderScheduler.TEST_ID
            val isTimer = id == ReminderScheduler.TIMER_ID || id.startsWith("tmr_")
            val isOfficialClock = id.startsWith("clock_") || id.startsWith("clk_") || isTimer

            // Respect Study Alerts & Class Schedules Master Toggle strictly —
            // never silence Official Clock Alarms, Clock Reminders, Study Timers, or Test Alarms!
            if (!isTest && !isOfficialClock && !cmSettings.masterEnabled) {
                try { ReminderScheduler.reschedule(app) } catch (_e: Exception) { SafeLog.w("ReminderReceiver", _e) }
                return
            }

            // Strictly separate real Alarms (looping) from Reminders (one-shot chime only!)
            val isAlarm = isTest || isTimer || id.startsWith("clock_alarm_") || id.startsWith("clk_alarm_") || level >= 3
            val hasCustomTone = toneUri.isNotBlank() && (toneSource == "android_mp3" || toneSource == "android_ringtone" || toneUri != "default")

            // 1. Show notification (mute channel sound when AlarmAudioPlayer handles audio to avoid double overlap!)
            val useCustomPlayer = hasCustomTone || isAlarm
            try {
                AlarmNotifier.show(
                    ctx = app,
                    id = id,
                    title = title,
                    time = time,
                    notes = notes,
                    level = level,
                    snoozeDefault = snoozeDefault,
                    toneUri = toneUri,
                    toneSource = toneSource,
                    isAlarm = isAlarm,
                    muteChannelSound = useCustomPlayer
                )
            } catch (_e: Exception) { SafeLog.w("ReminderReceiver", _e) }

            // 2. Audio playback: Alarms loop until stopped; Reminders play ONLY ONCE (max 10s)!
            if (useCustomPlayer) {
                try {
                    AlarmAudioPlayer.play(
                        ctx = app,
                        toneUri = toneUri,
                        toneSource = toneSource,
                        loop = isAlarm,
                        maxDurationMs = if (isAlarm) 5 * 60 * 1000L else 10_000L
                    )
                } catch (_e: Exception) { SafeLog.w("ReminderReceiver", _e) }
            }

            // 3. Repeating reminders & official clock alarms: schedule the next occurrence right away!
            try {
                val isSnooze = intent?.hasExtra(ReminderScheduler.EXTRA_MINUTES) == true
                if (!isTest && !isSnooze) {
                    ReminderScheduler.reschedule(app)
                    SmartNotificationEngine.scheduleClockItems(app)
                }
            } catch (_e: Exception) { SafeLog.w("ReminderReceiver", _e) }
        } catch (_: Exception) {
            // never crash on broadcast receive
        }
    }
}
