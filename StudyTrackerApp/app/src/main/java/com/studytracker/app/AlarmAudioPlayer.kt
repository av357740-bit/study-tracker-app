package com.studytracker.app

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioManager
import android.media.MediaPlayer
import android.media.RingtoneManager
import android.net.Uri
import android.os.Handler
import android.os.Looper

/**
 * Dedicated per-item ringtone player for AI Study Tracker Clock Alarms, Clock Reminders,
 * ClassMate Reminders, and Study Timers.
 *
 * Supports:
 *  - Own MP3 / audio file picked via SAF (content:// URI with persistable read permission)
 *  - Android Phone system ringtone picked via RingtoneManager
 *  - Built-in curated tones mapped safely to system alarm/notification/ringtone streams
 */
object AlarmAudioPlayer {

    private var player: MediaPlayer? = null
    private val mainHandler = Handler(Looper.getMainLooper())
    private var autoStopRunnable: Runnable? = null

    @Synchronized
    fun play(
        ctx: Context,
        toneUri: String?,
        toneSource: String?,
        loop: Boolean,
        maxDurationMs: Long = if (loop) 5 * 60 * 1000L else 12_000L
    ) {
        stop()
        val app = ctx.applicationContext
        val resolvedUri = resolveUri(app, toneUri, toneSource)
        try {
            val mp = MediaPlayer()
            val usage = if (loop) AudioAttributes.USAGE_ALARM else AudioAttributes.USAGE_NOTIFICATION_RINGTONE
            val attrs = AudioAttributes.Builder()
                .setUsage(usage)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .build()
            mp.setAudioAttributes(attrs)
            if (resolvedUri != null) {
                mp.setDataSource(app, resolvedUri)
            } else {
                val fallback = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
                    ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)
                if (fallback != null) mp.setDataSource(app, fallback)
            }
            mp.isLooping = loop
            mp.setOnErrorListener { _, _, _ ->
                stop()
                true
            }
            mp.setOnCompletionListener {
                if (!loop) stop()
            }
            mp.prepare()
            mp.start()
            player = mp

            val stopJob = Runnable { stop() }
            autoStopRunnable = stopJob
            mainHandler.postDelayed(stopJob, maxDurationMs)
        } catch (_: Exception) {
            // Fallback to default Android alarm URI if custom URI is unavailable/revoked
            try {
                val fallback = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
                    ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE)
                if (fallback != null) {
                    val mp = MediaPlayer()
                    mp.setAudioAttributes(
                        AudioAttributes.Builder()
                            .setUsage(if (loop) AudioAttributes.USAGE_ALARM else AudioAttributes.USAGE_NOTIFICATION)
                            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                            .build()
                    )
                    mp.setDataSource(app, fallback)
                    mp.isLooping = loop
                    mp.prepare()
                    mp.start()
                    player = mp
                    val stopJob = Runnable { stop() }
                    autoStopRunnable = stopJob
                    mainHandler.postDelayed(stopJob, maxDurationMs)
                }
            } catch (_: Exception) {
                stop()
            }
        }
    }

    private fun resolveUri(ctx: Context, toneUri: String?, toneSource: String?): Uri? {
        val raw = toneUri?.trim().orEmpty()
        val src = toneSource?.trim().orEmpty()
        if ((src == "android_mp3" || src == "android_ringtone") && raw.isNotEmpty()) {
            return try {
                Uri.parse(raw)
            } catch (_: Exception) {
                null
            }
        }
        return when (raw) {
            "gentle_chime", "calm_flute" ->
                RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)
                    ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
            "soft_sunrise", "focus_bell" ->
                RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE)
                    ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
            else ->
                RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
                    ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE)
                    ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)
        }
    }

    @Synchronized
    fun stop() {
        autoStopRunnable?.let { mainHandler.removeCallbacks(it) }
        autoStopRunnable = null
        val p = player
        player = null
        if (p != null) {
            try {
                if (p.isPlaying) p.stop()
            } catch (_e: Exception) { SafeLog.w("AlarmAudioPlayer", _e) }
            try {
                p.release()
            } catch (_e: Exception) { SafeLog.w("AlarmAudioPlayer", _e) }
        }
    }
}
