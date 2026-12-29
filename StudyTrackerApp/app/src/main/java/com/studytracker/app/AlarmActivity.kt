package com.studytracker.app

import android.animation.AnimatorSet
import android.animation.ObjectAnimator
import android.animation.ValueAnimator
import android.annotation.SuppressLint
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.view.animation.AccelerateDecelerateInterpolator
import android.widget.Button
import android.widget.FrameLayout
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * Dark calm OneUI/PDF-style full-screen alarm screen over the lock screen.
 *
 * - Large live clock (TextClock) + formatted date + exact alarm label.
 * - Pulsing center circular handle: swipe left to Snooze (Zzz), right to Dismiss.
 * - Accessible tap buttons on both sides for effortless one-hand use.
 * - Cancels the silent 20-minute pre-alarm countdown on Snooze or Dismiss.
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
    private var snoozeEnabled: Boolean = true
    private var snoozeCount: Int = 3
    private var reminderToneUri: String = ""
    private var reminderToneSource: String = "builtin"
    private var isReminder: Boolean = false
    private var isClockReminder: Boolean = false
    private var pulseAnim: AnimatorSet? = null
    private var actionTaken: Boolean = false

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
            startPulseAnimation()
        } catch (_: Exception) {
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
        } catch (_: Exception) {
            2
        }
        snoozeEnabled = try {
            i?.getBooleanExtra(ReminderScheduler.EXTRA_SNOOZE_ENABLED, true) ?: true
        } catch (_: Exception) {
            true
        }
        snoozeCount = try {
            (i?.getIntExtra(ReminderScheduler.EXTRA_SNOOZE_COUNT, 3) ?: 3).coerceIn(0, 10)
        } catch (_: Exception) {
            3
        }
        snoozeEnabled = snoozeEnabled && snoozeCount > 0
        defaultSnooze = try {
            val fromAlarm = i?.getIntExtra(ReminderScheduler.EXTRA_SNOOZE_MIN, 0) ?: 0
            val fromIntent = i?.getIntExtra(ReminderScheduler.EXTRA_MINUTES, 0) ?: 0
            when {
                fromAlarm in 1..240 -> fromAlarm
                fromIntent in 1..240 -> fromIntent
                else -> ClassMate.settings(WidgetData.study(this)).defaultSnooze
            }
        } catch (_: Exception) {
            10
        }
        reminderToneUri = i?.getStringExtra(ReminderScheduler.EXTRA_TONE_URI).orEmpty()
        reminderToneSource = i?.getStringExtra(ReminderScheduler.EXTRA_TONE_SOURCE).orEmpty().ifBlank { "builtin" }
        isReminder = i?.getBooleanExtra(ReminderScheduler.EXTRA_IS_REMINDER, false) ?: false
        isClockReminder = i?.getBooleanExtra(ReminderScheduler.EXTRA_IS_CLOCK_REMINDER, false) ?: false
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
        } catch (_: Exception) {
        }
    }

    @SuppressLint("ClickableViewAccessibility")
    private fun bindViews() {
        try {
            val dateView = findViewById<TextView>(R.id.alarm_date)
            val title = findViewById<TextView>(R.id.alarm_title)
            val time = findViewById<TextView>(R.id.alarm_time)
            val notes = findViewById<TextView>(R.id.alarm_notes)
            val dateFmt = SimpleDateFormat("EEE, d MMM yyyy", Locale.getDefault())
            dateView.text = dateFmt.format(Date())
            title.text = reminderTitle
            val kindLabel = if (isReminder) "Reminder" else "Alarm"
            time.text = if (reminderTime.isBlank()) getString(R.string.alarm_ringing) else "$kindLabel · $reminderTime"
            notes.text = reminderNotes
            notes.visibility = if (reminderNotes.isBlank()) View.GONE else View.VISIBLE
        } catch (_: Exception) {
        }

        try {
            val btnSnooze = findViewById<Button>(R.id.btn_alarm_snooze_tap)
            val btnDismiss = findViewById<Button>(R.id.btn_alarm_dismiss)
            if (snoozeEnabled && snoozeCount > 0) {
                btnSnooze.text = "← Zzz ${defaultSnooze}m (${snoozeCount}x)"
                btnSnooze.visibility = View.VISIBLE
                btnSnooze.setOnClickListener { snooze(defaultSnooze) }
            } else {
                btnSnooze.visibility = View.INVISIBLE
            }
            btnDismiss.setOnClickListener { dismiss() }
        } catch (_: Exception) {
        }

        try {
            val handle = findViewById<FrameLayout>(R.id.alarm_drag_handle)
            val pulseRing = findViewById<View>(R.id.alarm_pulse_ring)
            val thresholdPx = 115f * resources.displayMetrics.density
            val maxDragPx = 150f * resources.displayMetrics.density
            var startRawX = 0f

            handle.setOnTouchListener { v, ev ->
                if (actionTaken) return@setOnTouchListener true
                when (ev.actionMasked) {
                    MotionEvent.ACTION_DOWN -> {
                        startRawX = ev.rawX
                        v.animate().scaleX(1.06f).scaleY(1.06f).setDuration(90).start()
                        true
                    }
                    MotionEvent.ACTION_MOVE -> {
                        val rawDx = ev.rawX - startRawX
                        val minDx = if (snoozeEnabled) -maxDragPx else 0f
                        val clamped = rawDx.coerceIn(minDx, maxDragPx)
                        v.translationX = clamped
                        pulseRing.translationX = clamped * 0.45f
                        true
                    }
                    MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
                        val dx = ev.rawX - startRawX
                        if (dx >= thresholdPx) {
                            dismiss()
                        } else if (snoozeEnabled && dx <= -thresholdPx) {
                            snooze(defaultSnooze)
                        } else {
                            v.animate().translationX(0f).scaleX(1f).scaleY(1f).setDuration(180).start()
                            pulseRing.animate().translationX(0f).setDuration(180).start()
                        }
                        true
                    }
                    else -> false
                }
            }
        } catch (_: Exception) {
        }
    }

    private fun startPulseAnimation() {
        try {
            val ring = findViewById<View>(R.id.alarm_pulse_ring)
            val sx = ObjectAnimator.ofFloat(ring, View.SCALE_X, 0.92f, 1.24f).apply {
                repeatCount = ValueAnimator.INFINITE
                repeatMode = ValueAnimator.REVERSE
            }
            val sy = ObjectAnimator.ofFloat(ring, View.SCALE_Y, 0.92f, 1.24f).apply {
                repeatCount = ValueAnimator.INFINITE
                repeatMode = ValueAnimator.REVERSE
            }
            val al = ObjectAnimator.ofFloat(ring, View.ALPHA, 0.85f, 0.25f).apply {
                repeatCount = ValueAnimator.INFINITE
                repeatMode = ValueAnimator.REVERSE
            }
            pulseAnim = AnimatorSet().apply {
                duration = 1200L
                interpolator = AccelerateDecelerateInterpolator()
                playTogether(sx, sy, al)
                start()
            }
        } catch (_: Exception) {
        }
    }

    private fun snooze(minutes: Int) {
        if (actionTaken) return
        val nextCount = (snoozeCount - 1).coerceAtLeast(0)
        actionTaken = true
        try { AlarmAudioPlayer.stop() } catch (_: Exception) {}
        try {
            ReminderScheduler.snooze(
                this, reminderId, reminderTitle, reminderTime, reminderNotes, reminderLevel, minutes,
                reminderToneUri, reminderToneSource, nextCount > 0, nextCount,
                isReminder = isReminder, isClockReminder = isClockReminder
            )
        } catch (_: Exception) {
        }
        try {
            AlarmNotifier.cancel(this, reminderId)
            AlarmNotifier.cancelPreAlarm(this, reminderId)
        } catch (_: Exception) {
        }
        finish()
    }

    private fun dismiss() {
        if (actionTaken) return
        actionTaken = true
        try { AlarmAudioPlayer.stop() } catch (_: Exception) {}
        try {
            AlarmNotifier.cancel(this, reminderId)
            AlarmNotifier.cancelPreAlarm(this, reminderId)
        } catch (_: Exception) {
        }
        finish()
    }

    override fun onDestroy() {
        try { pulseAnim?.cancel() } catch (_: Exception) {}
        try { AlarmAudioPlayer.stop() } catch (_: Exception) {}
        super.onDestroy()
    }
}
