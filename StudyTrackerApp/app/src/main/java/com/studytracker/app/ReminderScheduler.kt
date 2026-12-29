package com.studytracker.app

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale

/**
 * The native ClassMate alarm engine.
 *
 * A website can never fire an alarm while the app is closed, so every enabled
 * ClassMate reminder is mirrored into an exact AlarmManager alarm here. When the
 * alarm fires, [ReminderReceiver] shows a full-screen, high-priority notification
 * and the repeating reminder is scheduled again.
 *
 * Everything is wrapped in try/catch: a broken reminder, a denied permission or a
 * missing AlarmManager must never crash the app.
 */
object ReminderScheduler {

    const val ACTION_FIRE = "com.studytracker.app.ACTION_REMINDER_FIRE"
    const val ACTION_SNOOZE = "com.studytracker.app.ACTION_REMINDER_SNOOZE"
    const val ACTION_DISMISS = "com.studytracker.app.ACTION_REMINDER_DISMISS"
    const val ACTION_MARK_COMPLETE = "com.studytracker.app.ACTION_REMINDER_MARK_COMPLETE"

    const val EXTRA_ID = "cm_id"
    const val EXTRA_TITLE = "cm_title"
    const val EXTRA_TIME = "cm_time"
    const val EXTRA_NOTES = "cm_notes"
    const val EXTRA_LEVEL = "cm_level"
    const val EXTRA_REPEAT = "cm_repeat"
    const val EXTRA_DATE = "cm_date"
    const val EXTRA_DAYS = "cm_days"
    const val EXTRA_MINUTES = "cm_snooze_minutes"
    const val EXTRA_SNOOZE_ENABLED = "cm_snooze_enabled"
    const val EXTRA_SNOOZE_COUNT = "cm_snooze_count"
    const val EXTRA_SNOOZE_MIN = "cm_snooze_min"
    const val EXTRA_TEST = "cm_test"
    const val EXTRA_TONE_URI = "cm_tone_uri"
    const val EXTRA_TONE_SOURCE = "cm_tone_source"
    const val EXTRA_IS_REMINDER = "cm_is_reminder"
    const val EXTRA_IS_CLOCK_REMINDER = "cm_is_clock_reminder"

    /** Id used by the "ring a test alarm now" bridge call. */
    const val TEST_ID = "__classmate_test__"
    /** Id used by the ClassMate Pomodoro / Custom Study Timer native alarm. */
    const val TIMER_ID = "__classmate_study_timer__"

    private const val PREFS = "st_alarm_prefs"
    private const val KEY_IDS = "scheduled_ids"
    private const val KEY_INEXACT = "exact_blocked"
    private const val KEY_LAST_COUNT = "last_count"
    private const val KEY_LAST_NEXT = "last_next"

    /** Hard cap, so a huge reminder list can never exhaust the system's alarm slots. */
    private const val MAX_ALARMS = 60

    private fun prefs(ctx: Context) =
        ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    // --------------------------------------------------------------- scheduling

    /**
     * Cancels every alarm this app scheduled and schedules all enabled reminders
     * again from the cached user data. Called on boot, after a reminder change,
     * after each alarm fires and after the app refreshes its data.
     */
    @Synchronized
    fun reschedule(ctx: Context) {
        try {
            val app = ctx.applicationContext
            cancelAll(app)
            val cache = WidgetData.study(app)
            val reminders = ClassMate.reminders(cache)
            val settings = ClassMate.settings(cache)
            // v2.19.0: Top Master Switch OFF -> cancel & do not schedule any Study Alerts!
            if (!settings.masterEnabled) {
                prefs(app).edit()
                    .putStringSet(KEY_IDS, emptySet<String>())
                    .putInt(KEY_LAST_COUNT, 0)
                    .putString(KEY_LAST_NEXT, "")
                    .apply()
                return
            }
            val ids = HashSet<String>()
            var count = 0
            var nextAt = Long.MAX_VALUE
            var nextLabel = ""
            for (r in reminders) {
                try {
                    if (!r.enabled) continue
                    if (count >= MAX_ALARMS) break
                    val trigger = nextTrigger(r, settings) ?: continue
                    val at = trigger.timeInMillis
                    if (at <= System.currentTimeMillis()) continue
                    if (!setReminderAlarm(app, r, at)) continue
                    ids.add(r.id)
                    count++
                    if (at < nextAt) {
                        nextAt = at
                        nextLabel = label(trigger)
                    }
                } catch (e: Exception) {
                    // one bad reminder must never stop the rest
                }
            }
            prefs(app).edit()
                .putStringSet(KEY_IDS, ids)
                .putInt(KEY_LAST_COUNT, count)
                .putString(KEY_LAST_NEXT, nextLabel)
                .apply()
        } catch (e: Exception) {
            // a failure here must never crash the app
        }
    }

    /** Schedules the alarm for one reminder. Returns true when an alarm was set. */
    private fun setReminderAlarm(ctx: Context, r: ClassMateReminder, at: Long): Boolean {
        return try {
            val intent = Intent(ctx, ReminderReceiver::class.java).apply {
                action = ACTION_FIRE
                putExtra(EXTRA_ID, r.id)
                putExtra(EXTRA_TITLE, r.title)
                putExtra(EXTRA_TIME, r.time)
                putExtra(EXTRA_NOTES, r.notes)
                putExtra(EXTRA_LEVEL, r.level)
                putExtra(EXTRA_REPEAT, r.repeat)
                putExtra(EXTRA_DATE, r.date)
                putExtra(EXTRA_DAYS, r.customDays.joinToString(","))
                putExtra(EXTRA_TONE_URI, r.toneUri)
                putExtra(EXTRA_TONE_SOURCE, r.toneSource)
                putExtra(EXTRA_IS_REMINDER, true)
                putExtra(EXTRA_IS_CLOCK_REMINDER, false)
            }
            val pi = pendingIntent(ctx, intent, requestCode(r.id), true) ?: return false
            // Use Doze-proof setAlarmClock for Study Alerts too so screen-off never delays them
            setAlarmRaw(ctx, at, pi, useAlarmClock = (r.level >= 2))
        } catch (e: Exception) {
            false
        }
    }

    /** Snoozes: one extra Doze-proof one-shot alarm, [minutes] from now. */
    fun snooze(
        ctx: Context,
        id: String,
        title: String,
        time: String,
        notes: String,
        level: Int,
        minutes: Int,
        toneUri: String = "",
        toneSource: String = "builtin",
        snoozeEnabled: Boolean = true,
        snoozeCount: Int = 3,
        isReminder: Boolean = false,
        isClockReminder: Boolean = false
    ) {
        try {
            val app = ctx.applicationContext
            val mins = if (minutes in 1..240) minutes else 10
            val at = System.currentTimeMillis() + mins * 60_000L
            val intent = Intent(app, ReminderReceiver::class.java).apply {
                action = ACTION_FIRE
                putExtra(EXTRA_ID, id)
                putExtra(EXTRA_TITLE, title)
                putExtra(EXTRA_TIME, time)
                putExtra(EXTRA_NOTES, notes)
                putExtra(EXTRA_LEVEL, level)
                putExtra(EXTRA_MINUTES, mins)
                putExtra(EXTRA_SNOOZE_MIN, mins)
                putExtra(EXTRA_SNOOZE_ENABLED, snoozeEnabled && snoozeCount > 0)
                putExtra(EXTRA_SNOOZE_COUNT, snoozeCount.coerceAtLeast(0))
                putExtra(EXTRA_TONE_URI, toneUri)
                putExtra(EXTRA_TONE_SOURCE, toneSource)
                putExtra(EXTRA_IS_REMINDER, isReminder)
                putExtra(EXTRA_IS_CLOCK_REMINDER, isClockReminder)
            }
            val pi = pendingIntent(app, intent, requestCode(id + "_snooze_" + mins), true) ?: return
            // Always use Doze-proof setAlarmClock for snoozed alarms/reminders so they fire on time with screen OFF
            setAlarmRaw(app, at, pi, useAlarmClock = true)
        } catch (e: Exception) {
            // ignore
        }
    }

    /**
     * The JS bridge's "ring a test alarm now": schedules a real alarm ten seconds
     * from now, through exactly the same path a normal reminder uses, so the user
     * can close the app and watch it ring.
     */
    fun testAlarm(ctx: Context): Boolean {
        return try {
            val app = ctx.applicationContext
            val at = System.currentTimeMillis() + 10_000L
            val intent = Intent(app, ReminderReceiver::class.java).apply {
                action = ACTION_FIRE
                putExtra(EXTRA_ID, TEST_ID)
                putExtra(EXTRA_TITLE, "ClassMate test alarm")
                putExtra(EXTRA_TIME, label(Calendar.getInstance().apply { timeInMillis = at }))
                putExtra(EXTRA_NOTES, "This is a test. If you can see this, alarms work.")
                putExtra(EXTRA_LEVEL, 3)
                putExtra(EXTRA_TEST, true)
            }
            val pi = pendingIntent(app, intent, requestCode(TEST_ID), true) ?: return false
            setAlarmRaw(app, at, pi, useAlarmClock = true)
        } catch (e: Exception) {
            false
        }
    }

    /**
     * Schedules a real native Android alarm for the ClassMate Pomodoro / Custom Study Timer
     * so it rings reliably even if the screen locks or the user switches apps.
     */
    fun scheduleStudyTimer(ctx: Context, seconds: Int, title: String, notes: String): Boolean {
        return try {
            val app = ctx.applicationContext
            cancelStudyTimer(app)
            if (seconds < 1) return false
            val clamped = seconds.coerceIn(1, 24 * 3600)
            val at = System.currentTimeMillis() + clamped * 1000L
            val safeTitle = title.trim().ifBlank { "ClassMate Study Timer" }
            val safeNotes = notes.trim().ifBlank { "Your study timer session is complete!" }
            val (timerToneUri, timerToneSrc) = SmartNotificationEngine.getTimerTone(app)
            val intent = Intent(app, ReminderReceiver::class.java).apply {
                action = ACTION_FIRE
                putExtra(EXTRA_ID, TIMER_ID)
                putExtra(EXTRA_TITLE, safeTitle)
                putExtra(EXTRA_TIME, label(Calendar.getInstance().apply { timeInMillis = at }))
                putExtra(EXTRA_NOTES, safeNotes)
                putExtra(EXTRA_LEVEL, 3)
                putExtra(EXTRA_TEST, true)
                putExtra(EXTRA_TONE_URI, timerToneUri)
                putExtra(EXTRA_TONE_SOURCE, timerToneSrc)
            }
            val pi = pendingIntent(app, intent, requestCode(TIMER_ID), true) ?: return false
            setAlarmRaw(app, at, pi, useAlarmClock = true)
        } catch (e: Exception) {
            false
        }
    }

    /** Cancels any pending ClassMate Study Timer native alarm. */
    fun cancelStudyTimer(ctx: Context): Boolean {
        return try {
            val app = ctx.applicationContext
            val am = app.getSystemService(Context.ALARM_SERVICE) as? AlarmManager
            val intent = Intent(app, ReminderReceiver::class.java).setAction(ACTION_FIRE)
            val pi = pendingIntent(app, intent, requestCode(TIMER_ID), false)
            if (pi != null) {
                am?.cancel(pi)
                pi.cancel()
            }
            true
        } catch (e: Exception) {
            false
        }
    }

    /** Sets the alarm, using Doze-proof setAlarmClock for urgent/Level-3 alarms when permitted. */
    private fun setAlarmRaw(
        ctx: Context,
        at: Long,
        pi: PendingIntent,
        useAlarmClock: Boolean = false
    ): Boolean {
        return try {
            val am = ctx.getSystemService(Context.ALARM_SERVICE) as AlarmManager
            if (canExact(ctx)) {
                if (useAlarmClock && Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                    val showIntent = Intent(ctx, WebAppActivity::class.java)
                        .putExtra(WebAppActivity.EXTRA_TAB, "clock")
                    val showPi = PendingIntent.getActivity(
                        ctx,
                        7708,
                        showIntent,
                        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
                    )
                    am.setAlarmClock(AlarmManager.AlarmClockInfo(at, showPi), pi)
                } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi)
                } else {
                    am.setExact(AlarmManager.RTC_WAKEUP, at, pi)
                }
            } else {
                // Exact alarms are not permitted by the user: fall back to an
                // inexact alarm and remember it, so the app can say so honestly.
                prefs(ctx).edit().putBoolean(KEY_INEXACT, true).apply()
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi)
                } else {
                    am.set(AlarmManager.RTC_WAKEUP, at, pi)
                }
            }
            true
        } catch (e: Exception) {
            // last resort: a plain inexact alarm, still better than nothing
            try {
                val am = ctx.getSystemService(Context.ALARM_SERVICE) as AlarmManager
                am.set(AlarmManager.RTC_WAKEUP, at, pi)
                prefs(ctx).edit().putBoolean(KEY_INEXACT, true).apply()
                true
            } catch (e2: Exception) {
                false
            }
        }
    }

    /** True when the system lets this app set exact alarms. */
    fun canExact(ctx: Context): Boolean {
        return try {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) {
                true
            } else {
                val am = ctx.getSystemService(Context.ALARM_SERVICE) as AlarmManager
                am.canScheduleExactAlarms()
            }
        } catch (e: Exception) {
            true   // let setAlarmRaw try; it falls back on its own
        }
    }

    /** True when we had to fall back to inexact alarms at least once. */
    fun inexactFallbackUsed(ctx: Context): Boolean {
        return try {
            prefs(ctx).getBoolean(KEY_INEXACT, false)
        } catch (e: Exception) {
            false
        }
    }

    fun scheduledCount(ctx: Context): Int {
        return try {
            prefs(ctx).getInt(KEY_LAST_COUNT, 0)
        } catch (e: Exception) {
            0
        }
    }

    fun nextLabel(ctx: Context): String {
        return try {
            prefs(ctx).getString(KEY_LAST_NEXT, "").orEmpty()
        } catch (e: Exception) {
            ""
        }
    }

    private fun cancelAll(ctx: Context) {
        try {
            val ids = prefs(ctx).getStringSet(KEY_IDS, emptySet()) ?: emptySet()
            val am = ctx.getSystemService(Context.ALARM_SERVICE) as? AlarmManager
            for (id in ids) {
                try {
                    val intent = Intent(ctx, ReminderReceiver::class.java).setAction(ACTION_FIRE)
                    val pi = pendingIntent(ctx, intent, requestCode(id), false)
                    if (pi != null) {
                        am?.cancel(pi)
                        pi.cancel()
                    }
                } catch (e: Exception) {
                }
            }
            prefs(ctx).edit().putStringSet(KEY_IDS, emptySet<String>()).apply()
        } catch (e: Exception) {
        }
    }

    /**
     * v2.18.27: Full ClassMate native alarm wipe on Reset App — cancels all scheduled
     * reminders + test alarm, clears alarm prefs, and clears active ClassMate notifications.
     */
    @Synchronized
    fun clearForReset(ctx: Context) {
        try {
            val app = ctx.applicationContext
            cancelAll(app)
            cancelStudyTimer(app)
            try {
                val am = app.getSystemService(Context.ALARM_SERVICE) as? AlarmManager
                val testIntent = Intent(app, ReminderReceiver::class.java).setAction(ACTION_FIRE)
                val testPi = pendingIntent(app, testIntent, requestCode(TEST_ID), false)
                if (testPi != null) {
                    am?.cancel(testPi)
                    testPi.cancel()
                }
            } catch (_: Exception) {
            }
            prefs(app).edit()
                .putStringSet(KEY_IDS, emptySet<String>())
                .putInt(KEY_LAST_COUNT, 0)
                .putString(KEY_LAST_NEXT, "")
                .putBoolean(KEY_INEXACT, false)
                .apply()
            try {
                val nm = app.getSystemService(Context.NOTIFICATION_SERVICE) as? android.app.NotificationManager
                nm?.cancelAll()
            } catch (_: Exception) {
            }
        } catch (_: Exception) {
        }
    }

    // ---------------------------------------------------------------- next time

    /**
     * The next moment this reminder should ring, or null when it never will
     * (e.g. a one-off reminder whose date has already passed).
     *
     * Repeat modes: once / daily / weekdays (Mon-Fri) / custom (day list; when a
     * custom reminder carries no day list it is treated as daily).
     */
    fun nextTrigger(
        r: ClassMateReminder,
        s: ClassMateSettings,
        now: Calendar = Calendar.getInstance()
    ): Calendar? {
        return try {
            val mins = ClassMate.parseTimeOfDay(r.time) ?: return null
            val hour = mins / 60
            val minute = mins % 60
            val startDate = ClassMate.dateCalendar(r.date)

            // "once" with a date: exactly that date and time, or nothing.
            if (r.repeat == "once" && startDate != null) {
                val c = startDate.clone() as Calendar
                c.set(Calendar.HOUR_OF_DAY, hour)
                c.set(Calendar.MINUTE, minute)
                c.set(Calendar.SECOND, 0)
                c.set(Calendar.MILLISECOND, 0)
                if (!c.after(now)) return null
                return deferPastQuiet(c, s)
            }

            var base = now
            if (startDate != null && startDate.after(now)) base = startDate

            val horizon = if (r.repeatMode == "cycle14" || r.repeat == "cycle14") 29 else 15
            val ymdFmt = SimpleDateFormat("yyyy-MM-dd", Locale.US)
            for (i in 0 until horizon) {
                val c = base.clone() as Calendar
                c.add(Calendar.DAY_OF_YEAR, i)
                c.set(Calendar.HOUR_OF_DAY, hour)
                c.set(Calendar.MINUTE, minute)
                c.set(Calendar.SECOND, 0)
                c.set(Calendar.MILLISECOND, 0)
                if (!c.after(now)) continue
                if (r.skippedDate.isNotBlank() && ymdFmt.format(c.time) == r.skippedDate) continue
                if (!matchesDay(r, c)) continue
                return deferPastQuiet(c, s)
            }
            null
        } catch (e: Exception) {
            null
        }
    }

    private fun matchesDay(r: ClassMateReminder, c: Calendar): Boolean {
        return try {
            if (r.repeatMode == "cycle14" || r.repeat == "cycle14") {
                return if (r.cycleDays.isEmpty()) true else r.cycleDays.contains(WidgetData.cycleDayIndex(c))
            }
            when (r.repeat) {
                "daily" -> true
                "weekdays" -> {
                    val d = c.get(Calendar.DAY_OF_WEEK)
                    d != Calendar.SATURDAY && d != Calendar.SUNDAY
                }
                "custom" -> {
                    if (r.customDays.isEmpty()) true
                    else r.customDays.contains(ClassMate.isoDay(c.get(Calendar.DAY_OF_WEEK)))
                }
                else -> true
            }
        } catch (e: Exception) {
            true
        }
    }

    // ------------------------------------------------------------- quiet hours

    private fun minutesOfDay(c: Calendar): Int =
        c.get(Calendar.HOUR_OF_DAY) * 60 + c.get(Calendar.MINUTE)

    private fun inQuiet(minutes: Int, start: Int, end: Int): Boolean {
        if (start == end) return false
        return if (start < end) minutes >= start && minutes < end
        else minutes >= start || minutes < end
    }

    /**
     * Quiet hours are respected: a reminder that would ring inside the quiet
     * window is deferred to the END of that window instead of being dropped.
     */
    fun deferPastQuiet(c: Calendar, s: ClassMateSettings): Calendar {
        return try {
            if (!s.quietEnabled) return c
            val qs = ClassMate.parseTimeOfDay(s.quietStart) ?: return c
            val qe = ClassMate.parseTimeOfDay(s.quietEnd) ?: return c
            if (qs == qe) return c
            var out = c.clone() as Calendar
            var guard = 0
            while (inQuiet(minutesOfDay(out), qs, qe) && guard < 4) {
                guard++
                val end = out.clone() as Calendar
                val wasMorningPart = qe <= qs && minutesOfDay(out) < qe
                end.set(Calendar.HOUR_OF_DAY, qe / 60)
                end.set(Calendar.MINUTE, qe % 60)
                end.set(Calendar.SECOND, 0)
                end.set(Calendar.MILLISECOND, 0)
                // a window that wraps midnight ends on the NEXT day
                if (qe <= qs && !wasMorningPart) end.add(Calendar.DAY_OF_YEAR, 1)
                out = end
            }
            out
        } catch (e: Exception) {
            c
        }
    }

    /** True when the given moment sits inside the quiet window. */
    fun isQuietNow(s: ClassMateSettings, c: Calendar = Calendar.getInstance()): Boolean {
        return try {
            if (!s.quietEnabled) return false
            val qs = ClassMate.parseTimeOfDay(s.quietStart) ?: return false
            val qe = ClassMate.parseTimeOfDay(s.quietEnd) ?: return false
            inQuiet(minutesOfDay(c), qs, qe)
        } catch (e: Exception) {
            false
        }
    }

    // ------------------------------------------------------------------ helpers

    private fun requestCode(key: String): Int {
        return try {
            (key.hashCode() and 0x3FFFFFFF)
        } catch (e: Exception) {
            4242
        }
    }

    /**
     * A broadcast PendingIntent for [intent]. When [create] is false an existing
     * one is looked up (used when cancelling), never created.
     */
    private fun pendingIntent(
        ctx: Context,
        intent: Intent,
        code: Int,
        create: Boolean
    ): PendingIntent? {
        return try {
            var flags = if (create) PendingIntent.FLAG_UPDATE_CURRENT else PendingIntent.FLAG_NO_CREATE
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                flags = flags or PendingIntent.FLAG_IMMUTABLE
            }
            PendingIntent.getBroadcast(ctx, code, intent, flags)
        } catch (e: Exception) {
            null
        }
    }

    /** "Today 21:00" / "Fri 30 Oct, 07:30" style label for the settings screen. */
    fun label(c: Calendar): String {
        return try {
            val fmt = SimpleDateFormat("EEE d MMM, HH:mm", Locale.US)
            fmt.format(Date(c.timeInMillis))
        } catch (e: Exception) {
            ""
        }
    }

    /** Status for the JS bridge (and the settings screen), as a JSON string. */
    fun statusJson(ctx: Context): String {
        return try {
            val s = ClassMate.settings(WidgetData.study(ctx))
            val o = JSONObject()
            o.put("scheduled", scheduledCount(ctx))
            o.put("next", nextLabel(ctx))
            val exactOk = canExact(ctx)
            val notifOk = AlarmGuidance.notificationsEnabled(ctx)
            o.put("exact", exactOk)
            o.put("exactAlarmAllowed", exactOk)
            o.put("inexactFallbackUsed", inexactFallbackUsed(ctx))
            o.put("notifications", notifOk)
            o.put("notificationsAllowed", notifOk)
            o.put("batteryUnrestricted", AlarmGuidance.batteryUnrestricted(ctx))
            o.put("quietHoursEnabled", s.quietEnabled)
            o.put("quietHoursStart", s.quietStart)
            o.put("quietHoursEnd", s.quietEnd)
            o.put("quietNow", isQuietNow(s))
            o.put("reminders", ClassMate.reminders(WidgetData.study(ctx)).size)
            o.toString()
        } catch (e: Exception) {
            "{}"
        }
    }
}
