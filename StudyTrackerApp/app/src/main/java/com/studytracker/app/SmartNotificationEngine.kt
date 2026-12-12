package com.studytracker.app

import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import org.json.JSONArray
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Locale

/**
 * Native Smart Android Notification Engine + Clock Alarm Scheduler.
 *
 * Delivers all 6 confirmed smart notifications automatically even when the app is closed:
 *  1. Exam Countdown & Exam Day alerts
 *  2. Form Last Date urgent alerts
 *  3. New Govt / Private Job added alerts
 *  4. Evening pending subject / task completion nudge
 *  5. AI / MCP model connected & sync alerts
 *  6. Daily morning study plan & study streak reminder
 *
 * Enforces Quiet Hours (default 22:00 - 06:00), daily anti-spam cap, and per-event dedupe.
 * Also schedules official Clock Alarms & Clock Reminders with per-item custom ringtones.
 */
object SmartNotificationEngine {

    private const val PREFS = "st_clock_notify_prefs"
    private const val KEY_SYNC_JSON = "sync_payload_json"
    private const val KEY_TIMER_TONE = "cm_timer_tone_json"
    private const val KEY_LOG_DATE = "log_date"
    private const val KEY_LOG_COUNT = "log_count"
    private const val KEY_LOG_KEYS = "log_keys"
    private const val KEY_KNOWN_JOBS = "known_job_ids"
    private const val KEY_CLOCK_IDS = "scheduled_clock_ids"

    const val CH_EXAMS = "st_smart_exams"
    const val CH_FORMS = "st_smart_forms"
    const val CH_JOBS = "st_smart_jobs"
    const val CH_STUDY = "st_smart_study"
    const val CH_AI = "st_smart_ai"

    const val ACTION_SMART_TICK = "com.studytracker.app.ACTION_SMART_NOTIF_TICK"

    private fun prefs(ctx: Context) = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    fun ensureChannels(ctx: Context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
        try {
            val nm = ctx.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager ?: return
            val defs = listOf(
                Triple(CH_EXAMS, "Exam Countdown & Exam Day", NotificationManager.IMPORTANCE_HIGH),
                Triple(CH_FORMS, "Form Last Date Urgent Alerts", NotificationManager.IMPORTANCE_HIGH),
                Triple(CH_JOBS, "New Govt & Private Job Alerts", NotificationManager.IMPORTANCE_DEFAULT),
                Triple(CH_STUDY, "Daily Study Plan, Streak & Pending Nudge", NotificationManager.IMPORTANCE_DEFAULT),
                Triple(CH_AI, "AI / MCP Model Sync Alerts", NotificationManager.IMPORTANCE_LOW)
            )
            for ((id, name, imp) in defs) {
                if (nm.getNotificationChannel(id) == null) {
                    val ch = NotificationChannel(id, name, imp).apply {
                        enableVibration(imp >= NotificationManager.IMPORTANCE_DEFAULT)
                        lockscreenVisibility = android.app.Notification.VISIBILITY_PUBLIC
                    }
                    nm.createNotificationChannel(ch)
                }
            }
        } catch (_: Exception) {
        }
    }

    fun saveSyncedPayload(ctx: Context, json: String) {
        try {
            val obj = JSONObject(json)
            prefs(ctx).edit().putString(KEY_SYNC_JSON, obj.toString()).apply()
            scheduleClockItems(ctx)
            WidgetData.updateAllWidgets(ctx)
        } catch (_: Exception) {
        }
    }

    fun saveTimerTone(ctx: Context, toneJson: String) {
        try {
            JSONObject(toneJson)
            prefs(ctx).edit().putString(KEY_TIMER_TONE, toneJson).apply()
        } catch (_: Exception) {
        }
    }

    fun getTimerTone(ctx: Context): Pair<String, String> {
        return try {
            val raw = prefs(ctx).getString(KEY_TIMER_TONE, "") ?: ""
            if (raw.isBlank()) return "" to "builtin"
            val o = JSONObject(raw)
            val src = o.optString("source", "builtin")
            val uri = if (src == "builtin") o.optString("id", "classic_bell") else o.optString("uri", "")
            uri to src
        } catch (_: Exception) {
            "" to "builtin"
        }
    }

    fun clockData(ctx: Context): JSONObject {
        try {
            val raw = prefs(ctx).getString(KEY_SYNC_JSON, null)
            if (!raw.isNullOrBlank()) {
                val root = JSONObject(raw)
                root.optJSONObject("clockData")?.let { return it }
            }
        } catch (_: Exception) {
        }
        try {
            WidgetData.study(ctx)?.optJSONObject("clockData")?.let { return it }
        } catch (_: Exception) {
        }
        return JSONObject()
    }

    fun smartPrefs(ctx: Context): JSONObject {
        try {
            val raw = prefs(ctx).getString(KEY_SYNC_JSON, null)
            if (!raw.isNullOrBlank()) {
                val root = JSONObject(raw)
                root.optJSONObject("smartNotifications")?.let { return it }
            }
        } catch (_: Exception) {
        }
        try {
            WidgetData.study(ctx)?.optJSONObject("settings")?.optJSONObject("smartNotifications")?.let { return it }
        } catch (_: Exception) {
        }
        return JSONObject()
    }

    private fun todayStr(): String = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Calendar.getInstance().time)

    fun isQuietHoursNow(ctx: Context): Boolean {
        val sp = smartPrefs(ctx)
        if (!sp.optBoolean("quietHoursEnabled", true)) return false
        val start = parseMinutes(sp.optString("quietStart", "22:00"), 22 * 60)
        val end = parseMinutes(sp.optString("quietEnd", "06:00"), 6 * 60)
        val now = Calendar.getInstance()
        val cur = now.get(Calendar.HOUR_OF_DAY) * 60 + now.get(Calendar.MINUTE)
        return if (start > end) (cur >= start || cur < end) else (cur in start until end)
    }

    private fun parseMinutes(hhmm: String, fallback: Int): Int {
        val parts = hhmm.split(":")
        if (parts.size != 2) return fallback
        val h = parts[0].toIntOrNull() ?: return fallback
        val m = parts[1].toIntOrNull() ?: return fallback
        return h * 60 + m
    }

    fun sendSmartNotification(
        ctx: Context,
        category: String,
        title: String,
        body: String,
        tab: String = "home",
        dedupeKey: String = "",
        bypassLimits: Boolean = false
    ): Boolean {
        return try {
            val app = ctx.applicationContext
            ensureChannels(app)
            val nmc = NotificationManagerCompat.from(app)
            if (!nmc.areNotificationsEnabled()) return false

            val sp = smartPrefs(app)
            if (!bypassLimits) {
                if (!sp.optBoolean("enabled", true)) return false
                val cats = sp.optJSONObject("categories")
                if (cats != null && !cats.optBoolean(category, true)) return false
                if (isQuietHoursNow(app)) return false
                if (!consumeQuota(app, dedupeKey, sp.optInt("dailyCap", 6))) return false
            }

            val channelId = when (category) {
                "examCountdown" -> CH_EXAMS
                "formLastDate" -> CH_FORMS
                "newJobAdded" -> CH_JOBS
                "aiModelSync" -> CH_AI
                else -> CH_STUDY
            }

            val openIntent = Intent(app, WebAppActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
                putExtra(WebAppActivity.EXTRA_TAB, tab)
            }
            val notifId = (category + "_" + dedupeKey + "_" + title).hashCode() and 0x7FFFFFFF
            val pi = PendingIntent.getActivity(
                app,
                notifId,
                openIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )

            val builder = NotificationCompat.Builder(app, channelId)
                .setSmallIcon(R.drawable.ic_ring_on)
                .setContentTitle(title)
                .setContentText(body)
                .setStyle(NotificationCompat.BigTextStyle().bigText(body))
                .setAutoCancel(true)
                .setPriority(
                    if (category == "examCountdown" || category == "formLastDate") NotificationCompat.PRIORITY_HIGH
                    else NotificationCompat.PRIORITY_DEFAULT
                )
                .setContentIntent(pi)

            nmc.notify(notifId, builder.build())
            true
        } catch (_: Exception) {
            false
        }
    }

    private fun consumeQuota(ctx: Context, dedupeKey: String, dailyCap: Int): Boolean {
        val p = prefs(ctx)
        val today = todayStr()
        val storedDate = p.getString(KEY_LOG_DATE, "") ?: ""
        var count = if (storedDate == today) p.getInt(KEY_LOG_COUNT, 0) else 0
        val keys = if (storedDate == today) (p.getStringSet(KEY_LOG_KEYS, emptySet()) ?: emptySet()).toMutableSet() else mutableSetOf()
        if (count >= dailyCap.coerceIn(1, 20)) return false
        if (dedupeKey.isNotBlank() && keys.contains(dedupeKey)) return false
        count += 1
        if (dedupeKey.isNotBlank()) keys.add(dedupeKey)
        p.edit()
            .putString(KEY_LOG_DATE, today)
            .putInt(KEY_LOG_COUNT, count)
            .putStringSet(KEY_LOG_KEYS, keys)
            .apply()
        return true
    }

    /** Evaluates all background smart notification triggers from cached study data. */
    fun evaluateBackgroundAlerts(ctx: Context) {
        try {
            val app = ctx.applicationContext
            val sp = smartPrefs(app)
            if (!sp.optBoolean("enabled", true) || isQuietHoursNow(app)) return
            val study = WidgetData.study(app) ?: return
            val today = todayStr()
            val now = Calendar.getInstance()
            val curMin = now.get(Calendar.HOUR_OF_DAY) * 60 + now.get(Calendar.MINUTE)

            // 1 & 2 & 3: Exams, Form Last Dates, and New Govt/Private Jobs
            val exams = study.optJSONArray("exams") ?: JSONArray()
            val knownIds = (prefs(app).getStringSet(KEY_KNOWN_JOBS, null) ?: emptySet()).toMutableSet()
            val isFirstSeed = knownIds.isEmpty()
            val newlyDetected = ArrayList<String>()

            for (i in 0 until exams.length()) {
                val ex = exams.optJSONObject(i) ?: continue
                if (ex.optBoolean("deleted", false)) continue
                val id = ex.optString("id", "").ifBlank { ex.optString("name", "") }
                val name = ex.optString("name", "Exam").ifBlank { "Exam" }

                if (id.isNotBlank()) {
                    if (!knownIds.contains(id)) {
                        knownIds.add(id)
                        if (!isFirstSeed) newlyDetected.add(name)
                    }
                }

                // 1. Exam Countdown & Exam Day
                val exDate = ex.optString("examDate", "")
                if (exDate.length >= 10) {
                    val diff = WidgetData.daysBetween(today, exDate.substring(0, 10))
                    if (diff != null && diff in setOf(0, 1, 3, 7, 15)) {
                        val t = if (diff == 0) "🎯 आज आपका Exam है: $name!" else "⏳ Exam Countdown: $name ($diff दिन बाकी)"
                        val b = if (diff == 0) "All the best! Admit card और ज़रूरी डॉक्यूमेंट्स चेक कर लें।" else "परीक्षा तारीख़ ${exDate.substring(0, 10)} — रिवीजन पर फोकस करें।"
                        sendSmartNotification(app, "examCountdown", t, b, "exams", "exam_${id}_$diff")
                    }
                }

                // 2. Form Last Date Urgent (exams)
                val lastDate = ex.optString("lastDate", "")
                if (lastDate.length >= 10) {
                    val diff = WidgetData.daysBetween(today, lastDate.substring(0, 10))
                    if (diff != null && diff in setOf(0, 1, 2, 5)) {
                        val t = if (diff == 0) "🚨 आज Form भरने का आखिरी दिन: $name" else "📝 Form Last Date: $name ($diff दिन शेष)"
                        val b = if (diff == 0) "देर न करें — आज ही अपना फॉर्म और फीस सबमिट करें।" else "अंतिम तिथि ${lastDate.substring(0, 10)} है।"
                        sendSmartNotification(app, "formLastDate", t, b, "exams", "form_${id}_$diff")
                    }
                }
            }

            // 2b & 3b: Also check Upcoming Govt/Private Recruitments stored in otherTasks (isExamForm=true)
            val otherTasks = study.optJSONArray("otherTasks") ?: JSONArray()
            for (i in 0 until otherTasks.length()) {
                val t = otherTasks.optJSONObject(i) ?: continue
                if (!t.optBoolean("isExamForm", false)) continue
                if (t.optBoolean("deleted", false) || t.optBoolean("isExpired", false)) continue
                val st = t.optString("status", "Pending")
                if (st == "Deleted" || st == "Completed") continue
                val id = t.optString("id", "").ifBlank { t.optString("description", "") }
                val name = t.optString("description", t.optString("name", "Recruitment")).ifBlank { "Recruitment" }

                if (id.isNotBlank()) {
                    val key = "rec_$id"
                    if (!knownIds.contains(key)) {
                        knownIds.add(key)
                        if (!isFirstSeed) newlyDetected.add(name)
                    }
                }

                val formEnd = t.optString("formEndDate", "").ifBlank { t.optString("lastDate", "") }
                if (formEnd.length >= 10) {
                    val diff = WidgetData.daysBetween(today, formEnd.substring(0, 10))
                    if (diff != null && diff in setOf(0, 1, 2, 5)) {
                        val title = if (diff == 0) "🚨 आज Form भरने का आखिरी दिन: $name" else "📝 Form Last Date: $name ($diff दिन शेष)"
                        val body = if (diff == 0) "देर न करें — आज ही अपना ऑनलाइन फॉर्म और फीस सबमिट करें।" else "अंतिम तिथि ${formEnd.substring(0, 10)} है।"
                        sendSmartNotification(app, "formLastDate", title, body, "exams", "form_rec_${id}_$diff")
                    }
                }
            }

            if (knownIds.isNotEmpty()) {
                prefs(app).edit().putStringSet(KEY_KNOWN_JOBS, knownIds).apply()
            }
            if (newlyDetected.isNotEmpty()) {
                val summary = if (newlyDetected.size == 1) newlyDetected[0] else "${newlyDetected[0]} + ${newlyDetected.size - 1} और"
                sendSmartNotification(
                    app,
                    "newJobAdded",
                    "📢 नई Govt/Private भर्ती जुड़ी: $summary",
                    "Career टैब में योग्यता, अंतिम तिथि और आवेदन लिंक देखें।",
                    "exams",
                    "jobs_${today}_${newlyDetected.size}"
                )
            }

            // 4. Morning Study Plan & Streak (after morningTime)
            val morningMin = parseMinutes(sp.optString("morningTime", "07:00"), 7 * 60)
            if (curMin in morningMin..(morningMin + 180)) {
                val todayTasks = WidgetData.todayTaskCount(app)
                val streak = study.optJSONObject("stats")?.optInt("streak", 0) ?: 0
                val streakTxt = if (streak > 0) " • 🔥 $streak दिन की स्ट्रीक!" else ""
                sendSmartNotification(
                    app,
                    "morningPlan",
                    "☀️ सुप्रभात! आज का Study Plan तैयार है",
                    "आज आपके $todayTasks टास्क निर्धारित हैं$streakTxt — पढ़ाई शुरू करें!",
                    "home",
                    "morning_$today"
                )
            }

            // 5. Evening Pending Subject / Task Nudge (after eveningTime)
            val eveningMin = parseMinutes(sp.optString("eveningTime", "19:30"), 19 * 60 + 30)
            if (curMin in eveningMin..(eveningMin + 120)) {
                val rows = WidgetData.todayRows(app)
                val pending = rows.count { !it.done && !it.header }
                if (pending > 0) {
                    sendSmartNotification(
                        app,
                        "eveningPending",
                        "📚 आज के $pending विषय/टास्क अभी बाकी हैं",
                        "सोने से पहले आज का टारगेट पूरा करें ताकि स्ट्रीक बनी रहे।",
                        "home",
                        "evening_$today"
                    )
                }
            }
        } catch (_: Exception) {
        }
    }

    /** Schedules periodic lightweight background check (every 2 hours) for Smart Notifications. */
    fun schedulePeriodicWatcher(ctx: Context) {
        try {
            val app = ctx.applicationContext
            val am = app.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
            val i = Intent(app, SmartNotifReceiver::class.java).setAction(ACTION_SMART_TICK)
            val pi = PendingIntent.getBroadcast(
                app,
                7701,
                i,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            val firstTrigger = System.currentTimeMillis() + 15 * 60 * 1000L
            am.setInexactRepeating(AlarmManager.RTC_WAKEUP, firstTrigger, AlarmManager.INTERVAL_HOUR * 2, pi)
        } catch (_: Exception) {
        }
    }

    /** Schedules all enabled Official Clock Alarms & Clock Reminders with per-item ringtones. */
    fun scheduleClockItems(ctx: Context) {
        try {
            val app = ctx.applicationContext
            val am = app.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
            val p = prefs(app)

            // Cancel previously scheduled clock alarms/reminders
            val prevIds = p.getStringSet(KEY_CLOCK_IDS, emptySet()) ?: emptySet()
            for (oldId in prevIds) {
                val cancelPi = buildClockPendingIntent(app, oldId, "", "", "", 3, "", "builtin", PendingIntent.FLAG_NO_CREATE)
                if (cancelPi != null) {
                    try { am.cancel(cancelPi); cancelPi.cancel() } catch (_: Exception) {}
                }
            }

            val cd = clockData(app)
            val scheduled = mutableSetOf<String>()
            val nowMs = System.currentTimeMillis()

            // Schedule Alarms via setAlarmClock (Doze-proof exact wake-up)
            val alarms = cd.optJSONArray("alarms") ?: JSONArray()
            for (i in 0 until alarms.length()) {
                val a = alarms.optJSONObject(i) ?: continue
                if (!a.optBoolean("enabled", false)) continue
                val id = a.optString("id", "").ifBlank { continue }
                val timeStr = a.optString("time", "06:00")
                val label = a.optString("label", "Study Alarm").ifBlank { "Study Alarm" }
                val daysArr = a.optJSONArray("days")
                val triggerMs = nextAlarmMillis(timeStr, daysArr, nowMs) ?: continue
                val tone = a.optJSONObject("tone")
                val toneSource = tone?.optString("source", "builtin") ?: "builtin"
                val toneUri = if (toneSource == "builtin") (tone?.optString("id", "classic_bell") ?: "classic_bell") else (tone?.optString("uri", "") ?: "")
                val pi = buildClockPendingIntent(app, id, label, timeStr, "Official Clock Alarm", 3, toneUri, toneSource, PendingIntent.FLAG_UPDATE_CURRENT) ?: continue
                scheduleExactClock(app, am, triggerMs, pi)
                scheduled.add(id)
            }

            // Schedule Clock Reminders
            val reminders = cd.optJSONArray("reminders") ?: JSONArray()
            for (i in 0 until reminders.length()) {
                val r = reminders.optJSONObject(i) ?: continue
                if (!r.optBoolean("enabled", false)) continue
                val id = r.optString("id", "").ifBlank { continue }
                val title = r.optString("title", "Clock Reminder").ifBlank { "Clock Reminder" }
                val timeStr = r.optString("time", "18:00")
                val dateStr = r.optString("date", "")
                val repeat = r.optString("repeat", "once")
                val priority = r.optString("priority", "important")
                val notes = r.optString("notes", "")
                val triggerMs = nextReminderMillis(dateStr, timeStr, repeat, nowMs) ?: continue
                val level = if (priority == "urgent") 3 else if (priority == "important") 2 else 1
                val tone = r.optJSONObject("tone")
                val toneSource = tone?.optString("source", "builtin") ?: "builtin"
                val toneUri = if (toneSource == "builtin") (tone?.optString("id", "gentle_chime") ?: "gentle_chime") else (tone?.optString("uri", "") ?: "")
                val pi = buildClockPendingIntent(app, id, title, timeStr, notes, level, toneUri, toneSource, PendingIntent.FLAG_UPDATE_CURRENT) ?: continue
                scheduleExactClock(app, am, triggerMs, pi)
                scheduled.add(id)
            }

            p.edit().putStringSet(KEY_CLOCK_IDS, scheduled).apply()
        } catch (_: Exception) {
        }
    }

    private fun scheduleExactClock(ctx: Context, am: AlarmManager, triggerMs: Long, pi: PendingIntent) {
        try {
            val canExact = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) am.canScheduleExactAlarms() else true
            if (canExact) {
                val showIntent = Intent(ctx, WebAppActivity::class.java).putExtra(WebAppActivity.EXTRA_TAB, "clock")
                val showPi = PendingIntent.getActivity(ctx, 7702, showIntent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
                am.setAlarmClock(AlarmManager.AlarmClockInfo(triggerMs, showPi), pi)
            } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerMs, pi)
            } else {
                am.set(AlarmManager.RTC_WAKEUP, triggerMs, pi)
            }
        } catch (_: Exception) {
            try { am.set(AlarmManager.RTC_WAKEUP, triggerMs, pi) } catch (_: Exception) {}
        }
    }

    private fun buildClockPendingIntent(
        ctx: Context,
        id: String,
        title: String,
        time: String,
        notes: String,
        level: Int,
        toneUri: String,
        toneSource: String,
        extraFlags: Int
    ): PendingIntent? {
        val intent = Intent(ctx, ReminderReceiver::class.java).apply {
            action = ReminderScheduler.ACTION_FIRE
            putExtra(ReminderScheduler.EXTRA_ID, id)
            putExtra(ReminderScheduler.EXTRA_TITLE, title)
            putExtra(ReminderScheduler.EXTRA_TIME, time)
            putExtra(ReminderScheduler.EXTRA_NOTES, notes)
            putExtra(ReminderScheduler.EXTRA_LEVEL, level)
            putExtra(ReminderScheduler.EXTRA_TONE_URI, toneUri)
            putExtra(ReminderScheduler.EXTRA_TONE_SOURCE, toneSource)
        }
        val reqCode = ("clk_" + id).hashCode() and 0x7FFFFFFF
        val flags = extraFlags or PendingIntent.FLAG_IMMUTABLE
        return PendingIntent.getBroadcast(ctx, reqCode, intent, flags)
    }

    private fun nextAlarmMillis(hhmm: String, daysArr: JSONArray?, nowMs: Long): Long? {
        val p = hhmm.split(":")
        if (p.size != 2) return null
        val hh = p[0].toIntOrNull() ?: return null
        val mm = p[1].toIntOrNull() ?: return null
        val days = mutableSetOf<Int>()
        if (daysArr != null) {
            for (i in 0 until daysArr.length()) {
                days.add(daysArr.optInt(i, -1))
            }
        }
        for (add in 0..7) {
            val cal = Calendar.getInstance().apply {
                timeInMillis = nowMs
                add(Calendar.DAY_OF_YEAR, add)
                set(Calendar.HOUR_OF_DAY, hh)
                set(Calendar.MINUTE, mm)
                set(Calendar.SECOND, 0)
                set(Calendar.MILLISECOND, 0)
            }
            if (cal.timeInMillis <= nowMs + 5000L) continue
            val jsDow = cal.get(Calendar.DAY_OF_WEEK) - 1 // Sun=0..Sat=6
            if (days.isEmpty() || days.contains(jsDow)) return cal.timeInMillis
        }
        return null
    }

    private fun nextReminderMillis(dateStr: String, hhmm: String, repeat: String, nowMs: Long): Long? {
        val tp = hhmm.split(":")
        if (tp.size != 2) return null
        val hh = tp[0].toIntOrNull() ?: return null
        val mm = tp[1].toIntOrNull() ?: return null
        val cal = Calendar.getInstance()
        if (dateStr.length >= 10) {
            val dp = dateStr.substring(0, 10).split("-")
            if (dp.size == 3) {
                val y = dp[0].toIntOrNull()
                val mo = dp[1].toIntOrNull()
                val da = dp[2].toIntOrNull()
                if (y != null && mo != null && da != null) {
                    cal.set(y, mo - 1, da, hh, mm, 0)
                    cal.set(Calendar.MILLISECOND, 0)
                    if (cal.timeInMillis > nowMs + 5000L) return cal.timeInMillis
                }
            }
        }
        return when (repeat) {
            "daily" -> nextAlarmMillis(hhmm, null, nowMs)
            "weekly" -> {
                while (cal.timeInMillis <= nowMs + 5000L) cal.add(Calendar.DAY_OF_YEAR, 7)
                cal.timeInMillis
            }
            "monthly" -> {
                while (cal.timeInMillis <= nowMs + 5000L) cal.add(Calendar.MONTH, 1)
                cal.timeInMillis
            }
            else -> null
        }
    }

    /** Returns formatted summary of the next upcoming Clock Alarm or Reminder for ClockWidgetProvider. */
    fun nextClockWidgetSummary(ctx: Context): Pair<String, String> {
        val nowMs = System.currentTimeMillis()
        var bestMs = Long.MAX_VALUE
        var bestTime = ""
        var bestLabel = ""

        val cd = clockData(ctx)
        val alarms = cd.optJSONArray("alarms") ?: JSONArray()
        for (i in 0 until alarms.length()) {
            val a = alarms.optJSONObject(i) ?: continue
            if (!a.optBoolean("enabled", false)) continue
            val t = a.optString("time", "")
            val ms = nextAlarmMillis(t, a.optJSONArray("days"), nowMs) ?: continue
            if (ms < bestMs) {
                bestMs = ms
                bestTime = format12h(t)
                bestLabel = a.optString("label", "Alarm").ifBlank { "Alarm" }
            }
        }

        val reminders = cd.optJSONArray("reminders") ?: JSONArray()
        for (i in 0 until reminders.length()) {
            val r = reminders.optJSONObject(i) ?: continue
            if (!r.optBoolean("enabled", false)) continue
            val t = r.optString("time", "")
            val ms = nextReminderMillis(r.optString("date", ""), t, r.optString("repeat", "once"), nowMs) ?: continue
            if (ms < bestMs) {
                bestMs = ms
                bestTime = format12h(t)
                bestLabel = r.optString("title", "Reminder").ifBlank { "Reminder" }
            }
        }

        if (bestMs == Long.MAX_VALUE) {
            return "No active alarm" to "Tap to add alarm or reminder"
        }
        return "Next: $bestTime" to bestLabel
    }

    private fun format12h(hhmm: String): String {
        val p = hhmm.split(":")
        if (p.size != 2) return hhmm
        val h = p[0].toIntOrNull() ?: return hhmm
        val m = p[1].toIntOrNull() ?: return hhmm
        val ap = if (h >= 12) "PM" else "AM"
        val h12 = if (h % 12 == 0) 12 else h % 12
        return String.format(Locale.US, "%02d:%02d %s", h12, m, ap)
    }
}
