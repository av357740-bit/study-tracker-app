package com.studytracker.app

import org.json.JSONArray
import org.json.JSONObject
import java.util.Calendar
import java.util.Locale

/**
 * One ClassMate reminder, as read from the cached user-data object.
 *
 * Everything here is defensive: a missing, differently named or wrongly typed
 * field simply produces a sensible default (or makes the single reminder be
 * skipped) - it can never throw and never crash the app.
 */
data class ClassMateReminder(
    val id: String,
    val title: String,
    val time: String,            // "HH:mm", always valid - reminders with a bad time are skipped
    val date: String,            // "yyyy-MM-dd", or "" when the reminder has no date
    val repeat: String,          // once | daily | weekdays | custom
    val level: Int,              // 1..3 (3 = most important)
    val enabled: Boolean,
    val notes: String,
    val type: String,
    val customDays: List<Int>,    // 1 = Monday ... 7 = Sunday; empty = no day information
    val toneUri: String = "",
    val toneSource: String = "builtin",
    val repeatMode: String = "weekly",
    val cycleDays: List<Int> = emptyList(),
    val skippedDate: String = ""
)

/** The Study Alerts & Class Schedules settings that change how the alarm engine behaves. */
data class ClassMateSettings(
    val masterEnabled: Boolean = true,
    val quietEnabled: Boolean = false,
    val quietStart: String = "22:00",
    val quietEnd: String = "07:00",
    val sound: String = "default",
    val vibration: Boolean = true,
    val tone: String = "",
    val defaultSnooze: Int = 10,
    val preAlertMinutes: Int = 0
)

/**
 * Reads ClassMate out of the cached user-data object.
 *
 * Known shape:  data.classMate = { settings: {...}, reminders: [ ... ] }
 * The list may also be called "items"/"list", and the whole block may also be
 * spelled "classmate"/"classMateData" - all of those are accepted.
 */
object ClassMate {

    private val TIME_KEYS = listOf("time", "startTime", "at", "reminderTime", "alertTime", "hour")
    private val DATE_KEYS = listOf("date", "day", "startDate", "dueDate", "on", "reminderDate")
    private val TITLE_KEYS = listOf("title", "name", "label", "subject", "text", "heading")
    private val ID_KEYS = listOf("id", "reminderId", "_id", "key", "uid")
    private val REPEAT_KEYS = listOf("repeat", "repeatMode", "recurrence", "frequency", "repeatType")
    private val LEVEL_KEYS = listOf("level", "priority", "importance", "urgency")
    private val ENABLED_KEYS = listOf("enabled", "active", "isEnabled", "on", "isActive")
    private val NOTES_KEYS = listOf("notes", "note", "description", "message", "body")
    private val DAY_KEYS = listOf("days", "weekdays", "daysOfWeek", "repeatDays", "customDays", "selectedDays")

    /** The classMate block itself, or null when there is none. */
    fun block(cache: JSONObject?): JSONObject? {
        if (cache == null) return null
        return try {
            cache.optJSONObject("classMate")
                ?: cache.optJSONObject("classmate")
                ?: cache.optJSONObject("ClassMate")
                ?: cache.optJSONObject("classMateData")
        } catch (e: Exception) {
            null
        }
    }

    /** Every reminder we could read, in the order the server sent them. */
    fun reminders(cache: JSONObject?): List<ClassMateReminder> {
        val out = ArrayList<ClassMateReminder>()
        try {
            val cm = block(cache) ?: return out
            val arr = firstArray(cm, "reminders", "items", "list", "reminderList", "data")
                ?: return out
            for (i in 0 until arr.length()) {
                try {
                    val o = arr.optJSONObject(i) ?: continue
                    val r = parseReminder(o) ?: continue
                    out.add(r)
                } catch (e: Exception) {
                    // one broken reminder must never stop the others
                }
            }
        } catch (e: Exception) {
            // ignore - no reminders is a valid state
        }
        return out
    }

    /** The ClassMate settings block (all defaults when it is missing). */
    fun settings(cache: JSONObject?): ClassMateSettings {
        return try {
            val cm = block(cache)
            val s = cm?.optJSONObject("settings")
                ?: cm?.optJSONObject("config")
                ?: cache?.optJSONObject("classMateSettings")
            if (s == null) ClassMateSettings() else parseSettings(s)
        } catch (e: Exception) {
            ClassMateSettings()
        }
    }

    private fun parseSettings(s: JSONObject): ClassMateSettings {
        return try {
            ClassMateSettings(
                masterEnabled = boolOf(s, true, "enabled", "masterEnabled"),
                quietEnabled = boolOf(s, false, "quietHoursEnabled", "quietEnabled", "quietHours", "doNotDisturb"),
                quietStart = timeString(str(s, "quietHoursStart", "quietStart", "quietFrom"), "22:00"),
                quietEnd = timeString(str(s, "quietHoursEnd", "quietEnd", "quietTo"), "07:00"),
                sound = str(s, "sound", "soundMode").ifBlank { "default" },
                vibration = boolOf(s, true, "vibration", "vibrate", "vibrationEnabled"),
                tone = str(s, "tone", "ringtone"),
                defaultSnooze = intOf(s, 10, "defaultSnoozeMinutes", "snoozeMinutes", "defaultSnooze")
                    .let { if (it in 1..240) it else 10 },
                preAlertMinutes = intOf(s, 0, "preAlertMinutes", "preAlert", "preAlertMins")
                    .let { if (it in 0..240) it else 0 }
            )
        } catch (e: Exception) {
            ClassMateSettings()
        }
    }

    /** Returns null when the reminder cannot be scheduled (e.g. no usable time). */
    private fun parseReminder(o: JSONObject): ClassMateReminder? {
        return try {
            val mins = parseTimeOfDay(str(o, *TIME_KEYS.toTypedArray())) ?: return null
            val time = String.format(Locale.US, "%02d:%02d", mins / 60, mins % 60)
            val title = str(o, *TITLE_KEYS.toTypedArray()).trim()
            val id = str(o, *ID_KEYS.toTypedArray()).trim()
                .ifBlank { "cm_" + Integer.toHexString(o.toString().hashCode()) }
            val toneObj = o.optJSONObject("customTone")
            val tSrc = toneObj?.optString("source", "builtin").orEmpty().ifBlank { "builtin" }
            val tUri = if (tSrc == "builtin") {
                toneObj?.optString("id", "").orEmpty()
            } else {
                toneObj?.optString("uri", "").orEmpty()
            }
            val cycleDaysList = ArrayList<Int>()
            val cArr = o.optJSONArray("cycleDays")
            if (cArr != null) {
                for (ci in 0 until cArr.length()) {
                    val v = cArr.optInt(ci, -1)
                    if (v in 0..13 && !cycleDaysList.contains(v)) cycleDaysList.add(v)
                }
            }
            val rawRepMode = str(o, "repeatMode").lowercase(Locale.US)
            val repNorm = normalizeRepeat(str(o, *REPEAT_KEYS.toTypedArray()))
            val finalRepeatMode = if (rawRepMode == "cycle14" || repNorm == "cycle14" || cycleDaysList.isNotEmpty()) "cycle14" else "weekly"
            ClassMateReminder(
                id = id,
                title = title.ifBlank { "Study Alert" },
                time = time,
                date = normalizeDate(str(o, *DATE_KEYS.toTypedArray())),
                repeat = if (finalRepeatMode == "cycle14") "cycle14" else repNorm,
                level = intOf(o, 2, *LEVEL_KEYS.toTypedArray()).coerceIn(1, 3),
                enabled = boolOf(o, true, *ENABLED_KEYS.toTypedArray()),
                notes = str(o, *NOTES_KEYS.toTypedArray()),
                type = str(o, "type", "category", "kind"),
                customDays = dayList(o, *DAY_KEYS.toTypedArray()),
                toneUri = tUri,
                toneSource = tSrc,
                repeatMode = finalRepeatMode,
                cycleDays = cycleDaysList,
                skippedDate = normalizeDate(str(o, "skippedDate"))
            )
        } catch (e: Exception) {
            null
        }
    }

    // ------------------------------------------------------------ small helpers

    private fun firstArray(o: JSONObject, vararg names: String): JSONArray? {
        for (n in names) {
            try {
                val v = o.opt(n) ?: continue
                if (v is JSONArray) return v
                if (v is JSONObject) {
                    val inner = v.optJSONArray("items") ?: v.optJSONArray("reminders")
                    if (inner != null) return inner
                }
            } catch (_e: Exception) { SafeLog.w("ClassMateReminder", _e) }
        }
        return null
    }

    /** First non-blank string among [names]. Never returns "null". */
    private fun str(o: JSONObject, vararg names: String): String {
        for (n in names) {
            try {
                when (val v = o.opt(n)) {
                    null -> continue
                    is String -> if (v.isNotBlank() && v != "null") return v
                    is Number -> return trimNumber(v)
                    is Boolean -> return v.toString()
                    else -> continue
                }
            } catch (_e: Exception) { SafeLog.w("ClassMateReminder", _e) }
        }
        return ""
    }

    private fun trimNumber(v: Number): String {
        val d = v.toDouble()
        return if (d == Math.floor(d) && !d.isInfinite()) d.toLong().toString() else d.toString()
    }

    private fun boolOf(o: JSONObject, fallback: Boolean, vararg names: String): Boolean {
        for (n in names) {
            try {
                when (val v = o.opt(n)) {
                    null -> continue
                    is Boolean -> return v
                    is Number -> return v.toInt() != 0
                    is String -> {
                        val t = v.trim().lowercase(Locale.US)
                        if (t == "true" || t == "1" || t == "yes" || t == "on") return true
                        if (t == "false" || t == "0" || t == "no" || t == "off") return false
                    }
                    else -> continue
                }
            } catch (_e: Exception) { SafeLog.w("ClassMateReminder", _e) }
        }
        return fallback
    }

    private fun intOf(o: JSONObject, fallback: Int, vararg names: String): Int {
        for (n in names) {
            try {
                when (val v = o.opt(n)) {
                    null -> continue
                    is Number -> return v.toInt()
                    is String -> v.trim().toIntOrNull()?.let { return it }
                    is Boolean -> return if (v) 1 else 0
                    else -> continue
                }
            } catch (_e: Exception) { SafeLog.w("ClassMateReminder", _e) }
        }
        return fallback
    }

    /** Day list: accepts [1,3,5], ["mon","wed"], "mon,wed,fri", "1,3,5". */
    private fun dayList(o: JSONObject, vararg names: String): List<Int> {
        val out = ArrayList<Int>()
        for (n in names) {
            try {
                val v = o.opt(n) ?: continue
                if (v is JSONArray) {
                    for (i in 0 until v.length()) {
                        val d = dayNumber(v.opt(i))
                        if (d in 1..7 && !out.contains(d)) out.add(d)
                    }
                    if (out.isNotEmpty()) return out
                } else if (v is String) {
                    for (piece in v.split(",", " ", "|", ";")) {
                        val d = dayNumber(piece)
                        if (d in 1..7 && !out.contains(d)) out.add(d)
                    }
                    if (out.isNotEmpty()) return out
                } else if (v is Number) {
                    val d = v.toInt()
                    if (d in 1..7) out.add(d)
                    if (out.isNotEmpty()) return out
                }
            } catch (_e: Exception) { SafeLog.w("ClassMateReminder", _e) }
        }
        return out
    }

    private fun dayNumber(v: Any?): Int {
        return try {
            when (v) {
                null -> 0
                is Number -> v.toInt()
                is String -> {
                    val t = v.trim().lowercase(Locale.US)
                    val n = t.toIntOrNull()
                    if (n != null) n
                    else when {
                        t.startsWith("mon") -> 1
                        t.startsWith("tue") -> 2
                        t.startsWith("wed") -> 3
                        t.startsWith("thu") -> 4
                        t.startsWith("fri") -> 5
                        t.startsWith("sat") -> 6
                        t.startsWith("sun") -> 7
                        else -> 0
                    }
                }
                else -> 0
            }
        } catch (e: Exception) {
            0
        }
    }

    /**
     * "HH:mm" (also "H:mm", "HH:mm:ss", "9:30 PM", "9 pm", "21") -> minutes after
     * midnight. Returns null when the text is not a usable time.
     */
    fun parseTimeOfDay(raw: String): Int? {
        return try {
            var t = raw.trim().lowercase(Locale.US)
            if (t.isEmpty()) return null
            var pm = false
            var am = false
            if (t.contains("pm") || t.contains("p.m")) pm = true
            if (t.contains("am") || t.contains("a.m")) am = true
            t = t.replace("a.m", "").replace("p.m", "")
                .replace("am", "").replace("pm", "")
                .replace(" ", "")
                .trim()
            if (t.isEmpty()) return null
            var h: Int
            var m: Int
            if (t.contains(":")) {
                val parts = t.split(":")
                if (parts.size < 2) return null
                h = parts[0].trim().toIntOrNull() ?: return null
                val minuteText = parts[1].trim().take(2)
                m = minuteText.toIntOrNull() ?: 0
            } else {
                val digits = t.filter { it.isDigit() }
                if (digits.isEmpty()) return null
                if (digits.length <= 2) {
                    h = digits.toIntOrNull() ?: return null
                    m = 0
                } else {
                    h = digits.substring(0, digits.length - 2).toIntOrNull() ?: return null
                    m = digits.substring(digits.length - 2).toIntOrNull() ?: 0
                }
            }
            if (pm && h < 12) h += 12
            if (am && h == 12) h = 0
            if (h < 0 || h > 23 || m < 0 || m > 59) return null
            h * 60 + m
        } catch (e: Exception) {
            null
        }
    }

    /** A usable "HH:mm" string, or [fallback]. */
    fun timeString(raw: String, fallback: String): String {
        val mins = parseTimeOfDay(raw) ?: return fallback
        return String.format(Locale.US, "%02d:%02d", mins / 60, mins % 60)
    }

    /** "yyyy-MM-dd" (also accepts "yyyy-MM-ddTHH:mm...", "dd/MM/yyyy"), else "". */
    fun normalizeDate(raw: String): String {
        val s = raw.trim()
        if (s.isEmpty() || s == "null") return ""
        return try {
            val iso = Regex("(\\d{4})-(\\d{1,2})-(\\d{1,2})").find(s)
            if (iso != null) {
                val y = iso.groupValues[1]
                val mo = iso.groupValues[2].padStart(2, '0')
                val d = iso.groupValues[3].padStart(2, '0')
                return "$y-$mo-$d"
            }
            val dmy = Regex("(\\d{1,2})/(\\d{1,2})/(\\d{4})").find(s)
            if (dmy != null) {
                val d = dmy.groupValues[1].padStart(2, '0')
                val mo = dmy.groupValues[2].padStart(2, '0')
                val y = dmy.groupValues[3]
                return "$y-$mo-$d"
            }
            ""
        } catch (e: Exception) {
            ""
        }
    }

    /** once | daily | weekdays | custom | cycle14 */
    fun normalizeRepeat(raw: String): String {
        val t = raw.trim().lowercase(Locale.US)
        return when {
            t.isEmpty() -> "once"
            t.contains("cycle14") || t.contains("14") -> "cycle14"
            t.contains("weekday") || t.contains("workday") || t.contains("mon-fri") -> "weekdays"
            t.contains("daily") || t.contains("everyday") || t.contains("every day") -> "daily"
            t.contains("custom") || t.contains("weekly") || t.contains("select") ||
                t.contains("specific") || t.contains("multi") -> "custom"
            t.contains("once") || t.contains("one") || t.contains("single") ||
                t.contains("none") || t.contains("no repeat") -> "once"
            else -> "once"
        }
    }

    /** Calendar.DAY_OF_WEEK (1 = Sunday) -> ISO day (1 = Monday ... 7 = Sunday). */
    fun isoDay(dayOfWeek: Int): Int = ((dayOfWeek + 5) % 7) + 1

    /** A Calendar from "yyyy-MM-dd" at 00:00, or null. */
    fun dateCalendar(ymd: String): Calendar? {
        if (ymd.length != 10) return null
        return try {
            val y = ymd.substring(0, 4).toInt()
            val m = ymd.substring(5, 7).toInt()
            val d = ymd.substring(8, 10).toInt()
            val c = Calendar.getInstance()
            c.set(y, m - 1, d, 0, 0, 0)
            c.set(Calendar.MILLISECOND, 0)
            c
        } catch (e: Exception) {
            null
        }
    }
}
