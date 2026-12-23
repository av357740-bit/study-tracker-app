package com.studytracker.app

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.os.Build
import android.os.Bundle
import android.os.SystemClock
import android.view.KeyEvent
import android.view.View
import android.view.WindowManager
import android.widget.Button
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat

/**
 * Full-screen alarm screen (appears over lock screen when an alarm rings).
 *
 * Hardware side-button support (matches default Android phone alarm behavior):
 *  - Volume Up / Volume Down side buttons -> immediately stop & dismiss the alarm!
 *  - Power side button (ACTION_SCREEN_OFF) -> immediately stop & dismiss the alarm!
 *  - Camera / Headset hook button -> immediately stop & dismiss the alarm!
 */
class AlarmActivity : AppCompatActivity() {

    private var reminderId: String = ""
    private var reminderTitle: String = "AI Study Tracker Alarm"
    private var reminderTime: String = ""
    private var reminderNotes: String = ""
    private var reminderLevel: Int = 2
    private var defaultSnooze: Int = 10
    private var reminderToneUri: String = ""
    private var reminderToneSource: String = "builtin"
    private var openedAtElapsedMs: Long = 0L
    private var screenOffRegistered: Boolean = false

    private val powerButtonReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            if (intent?.action != Intent.ACTION_SCREEN_OFF) return
            // Guard against spurious screen-off race during initial wake-up (first 700ms)
            if (SystemClock.elapsedRealtime() - openedAtElapsedMs < 700L) return
            dismiss()
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        openedAtElapsedMs = SystemClock.elapsedRealtime()
        try {
            setContentView(R.layout.activity_alarm)
        } catch (_: Exception) {
            finish()
            return
        }

        try {
            readExtras()
            showOverLockScreen()
            bindViews()
            registerPowerButtonListener()
        } catch (_: Exception) {
            // a broken intent must not crash the app - the screen still closes
        }
    }

    private fun registerPowerButtonListener() {
        if (screenOffRegistered) return
        try {
            val filter = IntentFilter(Intent.ACTION_SCREEN_OFF)
            ContextCompat.registerReceiver(this, powerButtonReceiver, filter, ContextCompat.RECEIVER_NOT_EXPORTED)
            screenOffRegistered = true
        } catch (_: Exception) {
            try {
                registerReceiver(powerButtonReceiver, IntentFilter(Intent.ACTION_SCREEN_OFF))
                screenOffRegistered = true
            } catch (_e: Exception) { SafeLog.w("AlarmActivity", _e) }
        }
    }

    override fun dispatchKeyEvent(event: KeyEvent): Boolean {
        if (event.action == KeyEvent.ACTION_DOWN) {
            when (event.keyCode) {
                KeyEvent.KEYCODE_VOLUME_UP,
                KeyEvent.KEYCODE_VOLUME_DOWN,
                KeyEvent.KEYCODE_VOLUME_MUTE,
                KeyEvent.KEYCODE_POWER,
                KeyEvent.KEYCODE_CAMERA,
                KeyEvent.KEYCODE_HEADSETHOOK -> {
                    dismiss()
                    return true
                }
            }
        }
        return super.dispatchKeyEvent(event)
    }

    private fun readExtras() {
        val i: Intent? = intent
        reminderId = i?.getStringExtra(ReminderScheduler.EXTRA_ID).orEmpty()
        reminderTitle = i?.getStringExtra(ReminderScheduler.EXTRA_TITLE).orEmpty()
            .ifBlank { "AI Study Tracker Alarm" }
        reminderTime = i?.getStringExtra(ReminderScheduler.EXTRA_TIME).orEmpty()
        reminderNotes = i?.getStringExtra(ReminderScheduler.EXTRA_NOTES).orEmpty()
        reminderLevel = try {
            i?.getIntExtra(ReminderScheduler.EXTRA_LEVEL, 2) ?: 2
        } catch (_: Exception) {
            2
        }
        defaultSnooze = try {
            val fromIntent = i?.getIntExtra(ReminderScheduler.EXTRA_MINUTES, 0) ?: 0
            if (fromIntent in 1..240) fromIntent
            else ClassMate.settings(WidgetData.study(this)).defaultSnooze
        } catch (_: Exception) {
            10
        }
        reminderToneUri = i?.getStringExtra(ReminderScheduler.EXTRA_TONE_URI).orEmpty()
        reminderToneSource = i?.getStringExtra(ReminderScheduler.EXTRA_TONE_SOURCE).orEmpty().ifBlank { "builtin" }
    }

    /** Keeps the screen on and shows over the lock screen where Android allows it. */
    private fun showOverLockScreen() {
        try {
            window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
                setShowWhenLocked(true)
                setTurnScreenOn(true)
            } else {
                @Suppress("DEPRECATION")
                window.addFlags(
                    WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or
                        WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
                )
            }
        } catch (_e: Exception) { SafeLog.w("AlarmActivity", _e) }
    }

    private fun bindViews() {
        try {
            val title = findViewById<TextView>(R.id.alarm_title)
            val time = findViewById<TextView>(R.id.alarm_time)
            val notes = findViewById<TextView>(R.id.alarm_notes)
            title.text = reminderTitle
            time.text = if (reminderTime.isBlank()) "Alarm" else reminderTime
            notes.text = reminderNotes
            notes.visibility = if (reminderNotes.isBlank()) View.GONE else View.VISIBLE
        } catch (_e: Exception) { SafeLog.w("AlarmActivity", _e) }

        try {
            findViewById<Button>(R.id.btn_snooze5).setOnClickListener { snooze(5) }
            findViewById<Button>(R.id.btn_snooze10).setOnClickListener { snooze(10) }
            findViewById<Button>(R.id.btn_snooze15).setOnClickListener { snooze(15) }
            findViewById<Button>(R.id.btn_snooze30).setOnClickListener { snooze(30) }
            findViewById<Button>(R.id.btn_alarm_dismiss).setOnClickListener { dismiss() }
        } catch (_e: Exception) { SafeLog.w("AlarmActivity", _e) }
    }

    private fun snooze(minutes: Int) {
        try { AlarmAudioPlayer.stop() } catch (_e: Exception) { SafeLog.w("AlarmActivity", _e) }
        try {
            ReminderScheduler.snooze(
                this, reminderId, reminderTitle, reminderTime, reminderNotes, reminderLevel, minutes,
                reminderToneUri, reminderToneSource
            )
        } catch (_e: Exception) { SafeLog.w("AlarmActivity", _e) }
        try {
            AlarmNotifier.cancel(this, reminderId)
        } catch (_e: Exception) { SafeLog.w("AlarmActivity", _e) }
        finish()
    }

    private fun dismiss() {
        try { AlarmAudioPlayer.stop() } catch (_e: Exception) { SafeLog.w("AlarmActivity", _e) }
        try {
            AlarmNotifier.cancel(this, reminderId)
        } catch (_e: Exception) { SafeLog.w("AlarmActivity", _e) }
        finish()
    }

    override fun onDestroy() {
        if (screenOffRegistered) {
            try { unregisterReceiver(powerButtonReceiver) } catch (_e: Exception) { SafeLog.w("AlarmActivity", _e) }
            screenOffRegistered = false
        }
        try { AlarmAudioPlayer.stop() } catch (_e: Exception) { SafeLog.w("AlarmActivity", _e) }
        super.onDestroy()
    }
}
