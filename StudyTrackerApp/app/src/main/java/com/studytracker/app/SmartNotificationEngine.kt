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
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import org.json.JSONArray
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Locale
import java.util.concurrent.TimeUnit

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
    private const val KEY_SYNC_TS = "sync_payload_ts"
    private const val KEY_TIMER_TONE = "cm_timer_tone_json"
    private const val KEY_LOG_DATE = "log_date"
    private const val KEY_LOG_COUNT = "log_count"
    private const val KEY_LOG_KEYS = "log_keys"
    private const val KEY_KNOWN_JOBS = "known_job_ids"
    private const val KEY_CLOCK_IDS = "scheduled_clock_ids"
    private const val KEY_PRE_ALARM_IDS = "scheduled_pre_alarm_ids"
    private const val KEY_LAST_AI_NOTIF_ID = "last_ai_notif_id"

    const val CH_EXAMS = "st_smart_exams_v2"
    const val CH_FORMS = "st_smart_forms_v2"
    const val CH_JOBS = "st_smart_jobs_v2"
    const val CH_STUDY = "st_smart_study_v2"
    const val CH_AI = "st_smart_ai_v2"

    const val ACTION_SMART_TICK = "com.studytracker.app.ACTION_SMART_NOTIF_TICK"
    const val ACTION_SMART_TEST = "com.studytracker.app.ACTION_SMART_NOTIF_TEST"
    const val ACTION_PRE_ALARM = "com.studytracker.app.ACTION_PRE_ALARM"
    private const val PRE_ALARM_LEAD_MS = 20L * 60L * 1000L

    private fun prefs(ctx: Context) = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    fun ensureChannels(ctx: Context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
        try {
            val nm = ctx.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager ?: return
            val defs = listOf(
                Triple(CH_EXAMS, "Exam Countdown & Exam Day", NotificationManager.IMPORTANCE_HIGH),
                Triple(CH_FORMS, "Form Last Date Urgent Alerts", NotificationManager.IMPORTANCE_HIGH),
                Triple(CH_JOBS, "New Govt & Private Job Alerts", NotificationManager.IMPORTANCE_HIGH),
                Triple(CH_STUDY, "Daily Study Plan, Streak & Pending Nudge", NotificationManager.IMPORTANCE_HIGH),
                Triple(CH_AI, "Automation Model Sync Alerts", NotificationManager.IMPORTANCE_DEFAULT)
            )
            for ((id, name, imp) in defs) {
                if (nm.getNotificationChannel(id) == null) {
                    val ch = NotificationChannel(id, name, imp).apply {
                        enableVibration(imp >= NotificationManager.IMPORTANCE_DEFAULT)
                        enableLights(imp >= NotificationManager.IMPORTANCE_HIGH)
                        setShowBadge(true)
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
            prefs(ctx).edit()
                .putString(KEY_SYNC_JSON, obj.toString())
                .putLong(KEY_SYNC_TS, System.currentTimeMillis())
                .apply()
            scheduleClockItems(ctx)
            WidgetData.updateAllWidgets(ctx)
            WidgetData.notifyListWidgetsChangedFast(ctx)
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
        val syncTs = prefs(ctx).getLong(KEY_SYNC_TS, 0L)
        val widgetTs = WidgetData.lastSync(ctx)
        val fromWidget = try { WidgetData.study(ctx)?.optJSONObject("clockData") } catch (_: Exception) { null }
        val fromWeb = try {
            val raw = prefs(ctx).getString(KEY_SYNC_JSON, null)
            if (!raw.isNullOrBlank()) JSONObject(raw).optJSONObject("clockData") else null
        } catch (_: Exception) { null }
        // Always prefer whichever snapshot is fresher so closed-app MCP/PC PWA edits schedule immediately!
        if (widgetTs >= syncTs && fromWidget != null) return fromWidget
        if (fromWeb != null) return fromWeb
        if (fromWidget != null) return fromWidget
        return JSONObject()
    }

    fun smartPrefs(ctx: Context): JSONObject {
        val syncTs = prefs(ctx).getLong(KEY_SYNC_TS, 0L)
        val widgetTs = WidgetData.lastSync(ctx)
        val fromWidget = try { WidgetData.study(ctx)?.optJSONObject("settings")?.optJSONObject("smartNotifications") } catch (_: Exception) { null }
        val fromWeb = try {
            val raw = prefs(ctx).getString(KEY_SYNC_JSON, null)
            if (!raw.isNullOrBlank()) JSONObject(raw).optJSONObject("smartNotifications") else null
        } catch (_: Exception) { null }
        if (widgetTs >= syncTs && fromWidget != null) return fromWidget
        if (fromWeb != null) return fromWeb
        if (fromWidget != null) return fromWidget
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
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setDefaults(NotificationCompat.DEFAULT_ALL)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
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

                // 1. Exam Countdown & Exam Day (supports date ranges via startYmd + rangeLabel)
                val parsedDate = WidgetData.parseExamDateRange(ex)
                if (parsedDate != null) {
                    val diff = WidgetData.daysBetween(today, parsedDate.startYmd)
                    if (diff != null && diff in setOf(0, 1, 3, 7, 15)) {
                        val rangeSuffix = if (parsedDate.isRange) " (${parsedDate.rangeLabel})" else ""
                        val t = if (diff == 0) "🎯 आज आपका Exam है: $name!" else "⏳ Exam Countdown: $name ($diff दिन बाकी)"
                        val b = if (diff == 0) {
                            "All the best! Admit card और ज़रूरी डॉक्यूमेंट्स चेक कर लें$rangeSuffix।"
                        } else {
                            "परीक्षा तारीख़ ${parsedDate.startYmd}$rangeSuffix — रिवीजन पर फोकस करें।"
                        }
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

            // 2c & 3c: Also check upcomingRecruitments & privateJobs arrays if present alongside otherTasks
            val extraJobSources = listOf(
                study.optJSONArray("upcomingRecruitments") to "Govt/Private",
                study.optJSONArray("privateJobs") to "Private Job"
            )
            for ((arrObj, defaultSectorLabel) in extraJobSources) {
                if (arrObj == null) continue
                for (i in 0 until arrObj.length()) {
                    val t = arrObj.optJSONObject(i) ?: continue
                    if (t.optBoolean("deleted", false) || t.optBoolean("isExpired", false)) continue
                    val st = t.optString("status", "Pending")
                    if (st == "Deleted" || st == "Completed") continue
                    val id = t.optString("id", "").ifBlank { t.optString("description", t.optString("name", "")) }
                    val name = t.optString("description", t.optString("name", defaultSectorLabel)).ifBlank { defaultSectorLabel }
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
            }

            // 2d: Also check selectedRecruitments for form deadline reminders (routes to Selected Recruitment tab)
            val selRecs = study.optJSONArray("selectedRecruitments")
            if (selRecs != null) {
                for (i in 0 until selRecs.length()) {
                    val r = selRecs.optJSONObject(i) ?: continue
                    if (r.optBoolean("deleted", false)) continue
                    if (r.optString("status", "").equals("Deleted", ignoreCase = true)) continue
                    val id = r.optString("id", "").ifBlank { r.optString("title", r.optString("name", "")) }
                    val name = r.optString("title", r.optString("name", "Selected Recruitment")).ifBlank { "Selected Recruitment" }
                    val formEnd = r.optString("formEndDate", "").ifBlank { r.optString("lastDate", "") }
                    if (formEnd.length >= 10) {
                        val diff = WidgetData.daysBetween(today, formEnd.substring(0, 10))
                        if (diff != null && diff in setOf(0, 1, 2, 5)) {
                            val title = if (diff == 0) "🚨 आज Selected Form की आखिरी तारीख: $name" else "📝 Selected Form Last Date: $name ($diff दिन शेष)"
                            val body = if (diff == 0) "आज ही अपना ऑनलाइन फॉर्म और फीस सबमिट करें।" else "अंतिम तिथि ${formEnd.substring(0, 10)} है।"
                            sendSmartNotification(app, "formLastDate", title, body, "selected_recruitments", "sel_form_${id}_$diff")
                        }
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

            // 6. AI / MCP Model Connected & Fresh Sync Activity (closed-app detection)
            val latestAi = study.optJSONObject("latestAiActivity")
            if (latestAi != null) {
                val aiId = latestAi.optString("id", "")
                val aiTs = latestAi.optLong("timestamp", 0L)
                val lastNotifiedAiId = prefs(app).getString(KEY_LAST_AI_NOTIF_ID, "") ?: ""
                val ageMs = System.currentTimeMillis() - aiTs
                if (aiId.isNotBlank() && aiId != lastNotifiedAiId && aiTs > 0L && ageMs in 0L..(2L * 3600L * 1000L)) {
                    val modelName = latestAi.optString("model", latestAi.optString("aiModel", "Automation")).ifBlank { "Automation" }
                    val summary = latestAi.optString("workSummary", latestAi.optString("shortName", "डेटा सिंक अपडेट पूरा हुआ।")).ifBlank { "डेटा सिंक अपडेट पूरा हुआ।" }
                    val sent = sendSmartNotification(
                        app,
                        "aiModelSync",
                        "🤖 $modelName मॉडल सिंक अपडेट",
                        summary,
                        "mcp",
                        "ai_$aiId"
                    )
                    if (sent || lastNotifiedAiId.isBlank()) {
                        prefs(app).edit().putString(KEY_LAST_AI_NOTIF_ID, aiId).apply()
                    }
                }
            }
        } catch (_: Exception) {
        }
    }

    /**
     * Schedules both Play-Protect-safe WorkManager (every 15 min) and Doze-safe
     * AlarmManager windows (90-min periodic tick + morning plan + evening nudge)
     * so notifications fire reliably even when Study Tracker is completely closed.
     */
    fun schedulePeriodicWatcher(ctx: Context) {
        val app = ctx.applicationContext
        scheduleWorkManager(app)
        scheduleSmartAlarmWindows(app)
    }

    fun scheduleWorkManager(ctx: Context) {
        try {
            val work = PeriodicWorkRequestBuilder<SmartNotifWorker>(15, TimeUnit.MINUTES).build()
            WorkManager.getInstance(ctx.applicationContext).enqueueUniquePeriodicWork(
                "st_smart_notif_worker",
                ExistingPeriodicWorkPolicy.UPDATE,
                work
            )
        } catch (_: Exception) {
        }
    }

    fun scheduleSmartAlarmWindows(ctx: Context) {
        try {
            val app = ctx.applicationContext
            val am = app.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
            val nowMs = System.currentTimeMillis()
            val sp = smartPrefs(app)

            // Window 1: +90 min Doze-safe chained evaluation tick
            scheduleDozeWindow(app, am, 7703, ACTION_SMART_TICK, nowMs + 90L * 60L * 1000L)

            // Window 2: Next Morning Study Plan alert
            val morningMin = parseMinutes(sp.optString("morningTime", "07:00"), 7 * 60)
            val mCal = Calendar.getInstance().apply {
                set(Calendar.HOUR_OF_DAY, morningMin / 60)
                set(Calendar.MINUTE, morningMin % 60)
                set(Calendar.SECOND, 5)
                set(Calendar.MILLISECOND, 0)
                if (timeInMillis <= nowMs + 10_000L) add(Calendar.DAY_OF_YEAR, 1)
            }
            scheduleDozeWindow(app, am, 7704, ACTION_SMART_TICK, mCal.timeInMillis)

            // Window 3: Next Evening Pending Subject / Task nudge
            val eveningMin = parseMinutes(sp.optString("eveningTime", "19:30"), 19 * 60 + 30)
            val eCal = Calendar.getInstance().apply {
                set(Calendar.HOUR_OF_DAY, eveningMin / 60)
                set(Calendar.MINUTE, eveningMin % 60)
                set(Calendar.SECOND, 5)
                set(Calendar.MILLISECOND, 0)
                if (timeInMillis <= nowMs + 10_000L) add(Calendar.DAY_OF_YEAR, 1)
            }
            scheduleDozeWindow(app, am, 7705, ACTION_SMART_TICK, eCal.timeInMillis)
        } catch (_: Exception) {
        }
    }

    fun scheduleTestNotification(ctx: Context, delaySeconds: Int = 10): Boolean {
        return try {
            val app = ctx.applicationContext
            ensureChannels(app)
            val am = app.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return false
            val triggerAt = System.currentTimeMillis() + delaySeconds.coerceIn(3, 120) * 1000L
            scheduleDozeWindow(app, am, 7709, ACTION_SMART_TEST, triggerAt)
            true
        } catch (_: Exception) {
            false
        }
    }

    private fun scheduleDozeWindow(
        ctx: Context,
        am: AlarmManager,
        reqCode: Int,
        actionName: String,
        triggerAtMs: Long
    ) {
        try {
            val i = Intent(ctx, SmartNotifReceiver::class.java).setAction(actionName)
            val pi = PendingIntent.getBroadcast(
                ctx,
                reqCode,
                i,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            val canExact = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) am.canScheduleExactAlarms() else true
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                if (canExact) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pi)
                else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pi)
            } else {
                am.set(AlarmManager.RTC_WAKEUP, triggerAtMs, pi)
            }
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
            // Cancel previously scheduled silent 20-min pre-alarms & clear their notifications
            val prevPreIds = p.getStringSet(KEY_PRE_ALARM_IDS, emptySet()) ?: emptySet()
            for (oldPreId in prevPreIds) {
                val cancelPrePi = buildPreAlarmPendingIntent(app, oldPreId, "", 0L, "", PendingIntent.FLAG_NO_CREATE)
                if (cancelPrePi != null) {
                    try { am.cancel(cancelPrePi); cancelPrePi.cancel() } catch (_: Exception) {}
                }
                try { AlarmNotifier.cancelPreAlarm(app, oldPreId) } catch (_: Exception) {}
            }

            val cd = clockData(app)
            val clockSettings = cd.optJSONObject("settings")
            val globalAlarmTone = clockSettings?.optJSONObject("defaultTone")
            val globalReminderTone = clockSettings?.optJSONObject("defaultReminderTone")
            val globalSnoozeMin = clockSettings?.optInt("defaultSnooze", 5) ?: 5
            val globalSnoozeCount = clockSettings?.optInt("defaultSnoozeCount", 3) ?: 3
            val scheduled = mutableSetOf<String>()
            val scheduledPreAlarms = mutableSetOf<String>()
            val nowMs = System.currentTimeMillis()

            val deletedIdsSet = mutableSetOf<String>()
            val delArr = cd.optJSONArray("deletedIds")
            if (delArr != null) {
                for (di in 0 until delArr.length()) {
                    val did = delArr.optString(di, "").trim()
                    if (did.isNotEmpty()) deletedIdsSet.add(did)
                }
            }
            val fullStudyJson = try { WidgetData.study(app) } catch (_: Exception) { null }
            val tombsObj = fullStudyJson?.optJSONObject("tombstones")

            fun isClockItemDeleted(itemId: String): Boolean {
                if (itemId.isBlank()) return true
                if (deletedIdsSet.contains(itemId)) return true
                if (tombsObj != null) {
                    val t1 = tombsObj.optJSONObject("clock_deleted:$itemId") ?: tombsObj.optJSONObject(itemId)
                    if (t1 != null && t1.optBoolean("deleted", false)) return true
                }
                return false
            }

            // Schedule Alarms via setAlarmClock (Doze-proof exact wake-up; supports 7-day, 14-day cycle, skippedDates, silent 20-min pre-alarm)
            val alarms = cd.optJSONArray("alarms") ?: JSONArray()
            for (i in 0 until alarms.length()) {
                val a = alarms.optJSONObject(i) ?: continue
                if (!a.optBoolean("enabled", false)) continue
                val id = a.optString("id", "")
                if (isClockItemDeleted(id)) continue
                val timeStr = a.optString("time", "06:00")
                val label = a.optString("label", "Study Alarm").ifBlank { "Study Alarm" }
                val triggerMs = nextAlarmMillis(a, nowMs) ?: continue
                val toneMode = a.optString("toneMode", "custom")
                val tone = if (toneMode == "global" && globalAlarmTone != null) globalAlarmTone else (a.optJSONObject("tone") ?: globalAlarmTone)
                val toneSource = tone?.optString("source", "builtin") ?: "builtin"
                val toneUri = if (toneSource == "builtin") (tone?.optString("id", "classic_bell") ?: "classic_bell") else (tone?.optString("uri", "") ?: "")
                val snoozeEnabled = a.optBoolean("snoozeEnabled", true)
                val snoozeMin = a.optInt("snoozeMinutes", globalSnoozeMin).coerceIn(1, 60)
                val snoozeCount = a.optInt("snoozeCount", globalSnoozeCount).coerceIn(1, 10)
                val pi = buildClockPendingIntent(
                    app, id, label, timeStr, "Official Clock Alarm", 3, toneUri, toneSource,
                    PendingIntent.FLAG_UPDATE_CURRENT, snoozeEnabled, snoozeMin, snoozeCount
                ) ?: continue
                scheduleExactClock(app, am, triggerMs, pi)
                scheduled.add(id)

                // Silent 20-minute pre-alarm countdown notification (no sound, no vibration)
                val preAtMs = triggerMs - PRE_ALARM_LEAD_MS
                val timeLabel12 = format12h(timeStr)
                if (preAtMs > nowMs + 5_000L) {
                    val prePi = buildPreAlarmPendingIntent(app, id, label, triggerMs, timeLabel12, PendingIntent.FLAG_UPDATE_CURRENT)
                    if (prePi != null) {
                        scheduleSilentPreAlarm(am, preAtMs, prePi)
                        scheduledPreAlarms.add(id)
                    }
                } else if (triggerMs > nowMs + 5_000L) {
                    // Already inside the 20-minute window: show silent countdown right away
                    AlarmNotifier.showPreAlarm(app, id, label, triggerMs, timeLabel12)
                    scheduledPreAlarms.add(id)
                }
            }

            // Schedule Clock Reminders (supports 7-day, 14-day cycle, skippedDates, global/custom tone)
            val reminders = cd.optJSONArray("reminders") ?: JSONArray()
            for (i in 0 until reminders.length()) {
                val r = reminders.optJSONObject(i) ?: continue
                if (!r.optBoolean("enabled", false)) continue
                val id = r.optString("id", "")
                if (isClockItemDeleted(id)) continue
                val title = r.optString("title", "Clock Reminder").ifBlank { "Clock Reminder" }
                val timeStr = r.optString("time", "18:00")
                val priority = r.optString("priority", "important")
                val notes = r.optString("notes", "")
                val triggerMs = nextReminderMillis(r, nowMs) ?: continue
                val level = if (priority == "urgent") 2 else if (priority == "important") 2 else 1
                val toneMode = r.optString("toneMode", "custom")
                val tone = if (toneMode == "global" && globalReminderTone != null) globalReminderTone else (r.optJSONObject("tone") ?: globalReminderTone)
                val toneSource = tone?.optString("source", "builtin") ?: "builtin"
                val toneUri = if (toneSource == "builtin") (tone?.optString("id", "gentle_chime") ?: "gentle_chime") else (tone?.optString("uri", "") ?: "")
                val pi = buildClockPendingIntent(
                    app, id, title, timeStr, notes, level, toneUri, toneSource,
                    PendingIntent.FLAG_UPDATE_CURRENT, true, 15, 3,
                    isReminder = true, isClockReminder = true
                ) ?: continue
                scheduleExactClock(app, am, triggerMs, pi)
                scheduled.add(id)
            }

            // Schedule active running Study Timers (e.g. started by MCP AI or PC PWA)
            val timers = cd.optJSONArray("timers") ?: JSONArray()
            val (timerToneUri, timerToneSrc) = getTimerTone(app)
            for (i in 0 until timers.length()) {
                val tm = timers.optJSONObject(i) ?: continue
                if (tm.optBoolean("deleted", false)) continue
                val st = tm.optString("status", "idle")
                val endMs = tm.optLong("endTimeMs", 0L)
                if (st != "running" || endMs <= nowMs + 3000L) continue
                val id = tm.optString("id", "")
                if (id.isBlank()) continue
                val label = tm.optString("label", "Study Timer").ifBlank { "Study Timer" }
                val durMins = tm.optInt("durationMinutes", 25)
                val endCal = Calendar.getInstance().apply { timeInMillis = endMs }
                val timeStr = String.format(Locale.US, "%02d:%02d", endCal.get(Calendar.HOUR_OF_DAY), endCal.get(Calendar.MINUTE))
                val pi = buildClockPendingIntent(
                    app,
                    "tmr_$id",
                    "⏲️ $label (${durMins}m Complete)",
                    timeStr,
                    "Study Timer finished — time for a quick review or break!",
                    3,
                    timerToneUri.ifBlank { "focus_bell" },
                    timerToneSrc.ifBlank { "builtin" },
                    PendingIntent.FLAG_UPDATE_CURRENT
                ) ?: continue
                scheduleExactClock(app, am, endMs, pi)
                scheduled.add("tmr_$id")
            }

            p.edit()
                .putStringSet(KEY_CLOCK_IDS, scheduled)
                .putStringSet(KEY_PRE_ALARM_IDS, scheduledPreAlarms)
                .apply()
        } catch (_: Exception) {
        }
    }

    private fun scheduleSilentPreAlarm(am: AlarmManager, triggerAtMs: Long, pi: PendingIntent) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                am.setAndAllowWhileIdle(AlarmManager.RTC, triggerAtMs, pi)
            } else {
                am.set(AlarmManager.RTC, triggerAtMs, pi)
            }
        } catch (_: Exception) {
            try { am.set(AlarmManager.RTC, triggerAtMs, pi) } catch (_: Exception) {}
        }
    }

    private fun buildPreAlarmPendingIntent(
        ctx: Context,
        id: String,
        title: String,
        alarmTriggerMs: Long,
        timeLabel: String,
        extraFlags: Int
    ): PendingIntent? {
        val intent = Intent(ctx, ReminderReceiver::class.java).apply {
            action = ACTION_PRE_ALARM
            putExtra(ReminderScheduler.EXTRA_ID, id)
            putExtra(ReminderScheduler.EXTRA_TITLE, title)
            putExtra(ReminderScheduler.EXTRA_TIME, timeLabel)
            putExtra("pre_alarm_trigger_ms", alarmTriggerMs)
        }
        val reqCode = ("pre_" + id).hashCode() and 0x7FFFFFFF
        val flags = extraFlags or PendingIntent.FLAG_IMMUTABLE
        return PendingIntent.getBroadcast(ctx, reqCode, intent, flags)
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
        extraFlags: Int,
        snoozeEnabled: Boolean = true,
        snoozeMinutes: Int = 5,
        snoozeCount: Int = 3,
        isReminder: Boolean = false,
        isClockReminder: Boolean = false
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
            putExtra(ReminderScheduler.EXTRA_SNOOZE_ENABLED, snoozeEnabled)
            putExtra(ReminderScheduler.EXTRA_SNOOZE_MIN, snoozeMinutes)
            putExtra(ReminderScheduler.EXTRA_SNOOZE_COUNT, snoozeCount)
            putExtra(ReminderScheduler.EXTRA_IS_REMINDER, isReminder)
            putExtra(ReminderScheduler.EXTRA_IS_CLOCK_REMINDER, isClockReminder)
        }
        val reqCode = ("clk_" + id).hashCode() and 0x7FFFFFFF
        val flags = extraFlags or PendingIntent.FLAG_IMMUTABLE
        return PendingIntent.getBroadcast(ctx, reqCode, intent, flags)
    }

    private fun skippedDatesSet(obj: JSONObject?): Set<String> {
        val out = HashSet<String>()
        val arr = obj?.optJSONArray("skippedDates") ?: return out
        for (i in 0 until arr.length()) {
            val s = arr.optString(i, "").trim()
            if (s.length >= 10) out.add(s.substring(0, 10))
        }
        return out
    }

    private fun nextAlarmMillis(a: JSONObject, nowMs: Long): Long? {
        val hhmm = a.optString("time", "06:00")
        val p = hhmm.split(":")
        if (p.size != 2) return null
        val hh = p[0].toIntOrNull() ?: return null
        val mm = p[1].toIntOrNull() ?: return null
        val skipped = skippedDatesSet(a)
        val ymdFmt = SimpleDateFormat("yyyy-MM-dd", Locale.US)

        val repeatMode = a.optString("repeatMode", "weekly").lowercase(Locale.US)
        val cycleArr = a.optJSONArray("cycleDays")
        val cycleSet = mutableSetOf<Int>()
        if (cycleArr != null) {
            for (i in 0 until cycleArr.length()) {
                val d = cycleArr.optInt(i, -1)
                if (d in 0..13) cycleSet.add(d)
            }
        }
        val isCycle14 = repeatMode == "cycle14" && cycleSet.isNotEmpty()

        val days = mutableSetOf<Int>()
        val daysArr = a.optJSONArray("days")
        if (daysArr != null) {
            for (i in 0 until daysArr.length()) {
                days.add(daysArr.optInt(i, -1))
            }
        }
        val hasRepeat = isCycle14 || days.isNotEmpty()
        var startCal: Calendar? = null
        val dateStr = a.optString("date", "").trim()
        if (dateStr.length >= 10) {
            val dp = dateStr.substring(0, 10).split("-")
            if (dp.size == 3) {
                val y = dp[0].toIntOrNull()
                val mo = dp[1].toIntOrNull()
                val da = dp[2].toIntOrNull()
                if (y != null && mo != null && da != null) {
                    val c = Calendar.getInstance().apply {
                        set(y, mo - 1, da, hh, mm, 0)
                        set(Calendar.MILLISECOND, 0)
                    }
                    if (!hasRepeat) {
                        return if (c.timeInMillis > nowMs + 5000L && !skipped.contains(ymdFmt.format(c.time))) c.timeInMillis else null
                    }
                    if (c.timeInMillis > nowMs) startCal = c
                }
            }
        }

        val horizon = if (isCycle14) 28 else 14
        val baseMs = startCal?.timeInMillis ?: nowMs
        for (add in 0..horizon) {
            val cal = Calendar.getInstance().apply {
                timeInMillis = baseMs
                add(Calendar.DAY_OF_YEAR, add)
                set(Calendar.HOUR_OF_DAY, hh)
                set(Calendar.MINUTE, mm)
                set(Calendar.SECOND, 0)
                set(Calendar.MILLISECOND, 0)
            }
            if (cal.timeInMillis <= nowMs + 5000L) continue
            if (skipped.contains(ymdFmt.format(cal.time))) continue
            if (isCycle14) {
                if (cycleSet.contains(WidgetData.cycleDayIndex(cal))) return cal.timeInMillis
            } else {
                val jsDow = cal.get(Calendar.DAY_OF_WEEK) - 1 // Sun=0..Sat=6
                if (days.isEmpty() || days.contains(jsDow)) return cal.timeInMillis
            }
        }
        return null
    }

    private fun nextReminderMillis(r: JSONObject, nowMs: Long): Long? {
        val hhmm = r.optString("time", "18:00")
        val dateStr = r.optString("date", "")
        val repeat = r.optString("repeat", "once").lowercase(Locale.US)
        val repeatMode = r.optString("repeatMode", "weekly").lowercase(Locale.US)
        val skipped = skippedDatesSet(r)
        val ymdFmt = SimpleDateFormat("yyyy-MM-dd", Locale.US)

        if (repeatMode == "cycle14" || repeat == "cycle14" || repeat == "custom") {
            return nextAlarmMillis(r, nowMs)
        }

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
                    if (cal.timeInMillis > nowMs + 5000L && !skipped.contains(ymdFmt.format(cal.time))) {
                        return cal.timeInMillis
                    }
                }
            }
        }
        return when (repeat) {
            "daily" -> {
                val dailyObj = JSONObject().put("time", hhmm).put("skippedDates", r.optJSONArray("skippedDates"))
                nextAlarmMillis(dailyObj, nowMs)
            }
            "weekly" -> {
                var guard = 0
                while ((cal.timeInMillis <= nowMs + 5000L || skipped.contains(ymdFmt.format(cal.time))) && guard < 12) {
                    cal.add(Calendar.DAY_OF_YEAR, 7)
                    guard++
                }
                cal.timeInMillis
            }
            "monthly" -> {
                var guard = 0
                while ((cal.timeInMillis <= nowMs + 5000L || skipped.contains(ymdFmt.format(cal.time))) && guard < 12) {
                    cal.add(Calendar.MONTH, 1)
                    guard++
                }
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
        val widgetDelSet = mutableSetOf<String>()
        val wDelArr = cd.optJSONArray("deletedIds")
        if (wDelArr != null) {
            for (di in 0 until wDelArr.length()) {
                val did = wDelArr.optString(di, "").trim()
                if (did.isNotEmpty()) widgetDelSet.add(did)
            }
        }
        val widgetTombsObj = try { WidgetData.study(ctx)?.optJSONObject("tombstones") } catch (_: Exception) { null }
        fun isWidgetClockDeleted(itemId: String): Boolean {
            if (itemId.isBlank()) return true
            if (widgetDelSet.contains(itemId)) return true
            if (widgetTombsObj != null) {
                val tRec = widgetTombsObj.optJSONObject("clock_deleted:$itemId") ?: widgetTombsObj.optJSONObject(itemId)
                if (tRec != null && tRec.optBoolean("deleted", false)) return true
            }
            return false
        }
        val alarms = cd.optJSONArray("alarms") ?: JSONArray()
        for (i in 0 until alarms.length()) {
            val a = alarms.optJSONObject(i) ?: continue
            if (!a.optBoolean("enabled", false)) continue
            if (isWidgetClockDeleted(a.optString("id", "").trim())) continue
            val t = a.optString("time", "")
            val ms = nextAlarmMillis(a, nowMs) ?: continue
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
            if (isWidgetClockDeleted(r.optString("id", "").trim())) continue
            val t = r.optString("time", "")
            val ms = nextReminderMillis(r, nowMs) ?: continue
            if (ms < bestMs) {
                bestMs = ms
                bestTime = format12h(t)
                bestLabel = r.optString("title", "Reminder").ifBlank { "Reminder" }
            }
        }

        val timers = cd.optJSONArray("timers") ?: JSONArray()
        for (i in 0 until timers.length()) {
            val tm = timers.optJSONObject(i) ?: continue
            if (tm.optBoolean("deleted", false)) continue
            if (tm.optString("status", "") != "running") continue
            val endMs = tm.optLong("endTimeMs", 0L)
            if (endMs > nowMs && endMs < bestMs) {
                bestMs = endMs
                val remMin = ((endMs - nowMs + 59999L) / 60000L).toInt().coerceAtLeast(1)
                bestTime = "${remMin}m left"
                bestLabel = "⏲️ " + tm.optString("label", "Study Timer").ifBlank { "Study Timer" }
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
