package com.studytracker.app

import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.view.View
import android.view.WindowManager
import android.widget.Button
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity

/**
 * The full-screen alarm screen. It is opened by the notification's full-screen
 * intent (and by a tap on the notification), so the reminder is visible even when
 * the app is closed and the phone is locked - where the platform allows it.
 *
 * Snooze (5 / 10 / 15 / 30 minutes) and Dismiss are on the screen, and the same
 * two choices are on the notification itself.
 *
 * It is NOT a launcher entry: the app still shows exactly one icon.
 */
class AlarmActivity : AppCompatActivity() {

    private var reminderId: String = ""
    private var reminderTitle: String = "ClassMate reminder"
    private var reminderTime: String = ""
    private var reminderNotes: String = ""
    private var reminderLevel: Int = 2
    private var defaultSnooze: Int = 10
    private var reminderToneUri: String = ""
    private var reminderToneSource: String = "builtin"

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        try {
            setContentView(R.layout.activity_alarm)
        } catch (e: Exception) {
            finish()
            return
        }

        try {
            readExtras()
            showOverLockScreen()
            bindViews()
        } catch (e: Exception) {
            // a broken intent must not crash the app - the screen still closes
        }
    }

    private fun readExtras() {
        val i: Intent? = intent
        reminderId = i?.getStringExtra(ReminderScheduler.EXTRA_ID).orEmpty()
        reminderTitle = i?.getStringExtra(ReminderScheduler.EXTRA_TITLE).orEmpty()
            .ifBlank { "ClassMate reminder" }
        reminderTime = i?.getStringExtra(ReminderScheduler.EXTRA_TIME).orEmpty()
        reminderNotes = i?.getStringExtra(ReminderScheduler.EXTRA_NOTES).orEmpty()
        reminderLevel = try {
            i?.getIntExtra(ReminderScheduler.EXTRA_LEVEL, 2) ?: 2
        } catch (e: Exception) {
            2
        }
        defaultSnooze = try {
            val fromIntent = i?.getIntExtra(ReminderScheduler.EXTRA_MINUTES, 0) ?: 0
            if (fromIntent in 1..240) fromIntent
            else ClassMate.settings(WidgetData.study(this)).defaultSnooze
        } catch (e: Exception) {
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
        } catch (e: Exception) {
        }
    }

    private fun bindViews() {
        try {
            val title = findViewById<TextView>(R.id.alarm_title)
            val time = findViewById<TextView>(R.id.alarm_time)
            val notes = findViewById<TextView>(R.id.alarm_notes)
            title.text = reminderTitle
            time.text = if (reminderTime.isBlank()) "Reminder" else reminderTime
            notes.text = reminderNotes
            notes.visibility = if (reminderNotes.isBlank()) View.GONE else View.VISIBLE
        } catch (e: Exception) {
        }

        try {
            findViewById<Button>(R.id.btn_snooze5).setOnClickListener { snooze(5) }
            findViewById<Button>(R.id.btn_snooze10).setOnClickListener { snooze(10) }
            findViewById<Button>(R.id.btn_snooze15).setOnClickListener { snooze(15) }
            findViewById<Button>(R.id.btn_snooze30).setOnClickListener { snooze(30) }
            findViewById<Button>(R.id.btn_alarm_dismiss).setOnClickListener { dismiss() }
        } catch (e: Exception) {
        }
    }

    private fun snooze(minutes: Int) {
        try { AlarmAudioPlayer.stop() } catch (_: Exception) {}
        try {
            ReminderScheduler.snooze(
                this, reminderId, reminderTitle, reminderTime, reminderNotes, reminderLevel, minutes,
                reminderToneUri, reminderToneSource
            )
        } catch (e: Exception) {
        }
        try {
            AlarmNotifier.cancel(this, reminderId)
        } catch (e: Exception) {
        }
        finish()
    }

    private fun dismiss() {
        try { AlarmAudioPlayer.stop() } catch (_: Exception) {}
        try {
            AlarmNotifier.cancel(this, reminderId)
        } catch (e: Exception) {
        }
        finish()
    }

    override fun onDestroy() {
        try { AlarmAudioPlayer.stop() } catch (_: Exception) {}
        super.onDestroy()
    }
}
