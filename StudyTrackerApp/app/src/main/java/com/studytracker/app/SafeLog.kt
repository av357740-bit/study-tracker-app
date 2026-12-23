package com.studytracker.app

import android.util.Log
import java.util.concurrent.ConcurrentHashMap

/**
 * Wave 7: Lightweight, throttled logger for formerly-empty Kotlin catch blocks.
 * Prevents silent bugs without ever flooding logcat or slowing down the UI.
 */
object SafeLog {
    private val lastLoggedAt = ConcurrentHashMap<String, Long>()
    private const val THROTTLE_MS = 30_000L

    fun w(tag: String, err: Throwable) {
        try {
            val now = System.currentTimeMillis()
            val prev = lastLoggedAt[tag] ?: 0L
            if (now - prev < THROTTLE_MS) return
            lastLoggedAt[tag] = now
            Log.w("AIStudyTracker/$tag", err.message ?: err.javaClass.simpleName)
        } catch (_: Throwable) {
            // Never let diagnostic logging crash the app
        }
    }
}
