package com.studytracker.app

import android.animation.AnimatorSet
import android.animation.ObjectAnimator
import android.animation.ValueAnimator
import android.annotation.SuppressLint
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.os.Build
import android.os.Bundle
import android.os.SystemClock
import android.view.KeyEvent
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.view.animation.AccelerateDecelerateInterpolator
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import kotlin.math.abs

/**
 * Full-screen alarm ringing screen matching reference PDF (Pages 2, 3, 5, 6):
 *  - Soft pulsing/blinking halo ring around center circular alarm handle
 *  - Swipe LEFT  -> Snooze (shows Zzz highlight)
 *  - Swipe RIGHT -> Dismiss / Stop Alarm (shows alarm-off highlight)
 *  - Hardware side buttons (Volume Up/Down/Mute, Power, Camera, Headset) -> immediately dismiss!
 */
class AlarmActivity : AppCompatActivity() {

    private var reminderId: String = ""
    private var reminderTitle: String = "Alarm"
    private var reminderTime: String = ""
    private var reminderNotes: String = ""
    private var reminderLevel: Int = 2
    private var defaultSnooze: Int = 10
    private var reminderToneUri: String = ""
    private var reminderToneSource: String = "builtin"
    private var openedAtElapsedMs: Long = 0L
    private var screenOffRegistered: Boolean = false
    private var pulseAnim: AnimatorSet? = null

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
        } catch (_e: Exception) {
            SafeLog.w("AlarmActivity", _e)
            finish()
            return
        }

        try {
            readExtras()
            showOverLockScreen()
            bindViews()
            startPulseAnimation()
            registerPowerButtonListener()
        } catch (_e: Exception) {
            SafeLog.w("AlarmActivity", _e)
        }
    }

    private fun registerPowerButtonListener() {
        if (screenOffRegistered) return
        try {
            val filter = IntentFilter(Intent.ACTION_SCREEN_OFF)
            ContextCompat.registerReceiver(this, powerButtonReceiver, filter, ContextCompat.RECEIVER_NOT_EXPORTED)
            screenOffRegistered = true
        } catch (_e: Exception) {
            SafeLog.w("AlarmActivity", _e)
            try {
                registerReceiver(powerButtonReceiver, IntentFilter(Intent.ACTION_SCREEN_OFF))
                screenOffRegistered = true
            } catch (_e2: Exception) {
                SafeLog.w("AlarmActivity", _e2)
            }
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
            .ifBlank { "Alarm" }
        reminderTime = i?.getStringExtra(ReminderScheduler.EXTRA_TIME).orEmpty()
        reminderNotes = i?.getStringExtra(ReminderScheduler.EXTRA_NOTES).orEmpty()
        reminderLevel = try {
            i?.getIntExtra(ReminderScheduler.EXTRA_LEVEL, 2) ?: 2
        } catch (_e: Exception) {
            SafeLog.w("AlarmActivity", _e)
            2
        }
        defaultSnooze = try {
            val fromIntent = i?.getIntExtra(ReminderScheduler.EXTRA_MINUTES, 0) ?: 0
            if (fromIntent in 1..240) fromIntent
            else ClassMate.settings(WidgetData.study(this)).defaultSnooze
        } catch (_e: Exception) {
            SafeLog.w("AlarmActivity", _e)
            10
        }
        reminderToneUri = i?.getStringExtra(ReminderScheduler.EXTRA_TONE_URI).orEmpty()
        reminderToneSource = i?.getStringExtra(ReminderScheduler.EXTRA_TONE_SOURCE).orEmpty().ifBlank { "builtin" }
    }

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

    private fun startPulseAnimation() {
        try {
            val outer = findViewById<View>(R.id.alarm_pulse_ring) ?: return
            val inner = findViewById<View>(R.id.alarm_pulse_ring_inner) ?: return

            val outerSx = ObjectAnimator.ofFloat(outer, View.SCALE_X, 0.72f, 1.18f).apply {
                duration = 1400L; repeatCount = ValueAnimator.INFINITE; repeatMode = ValueAnimator.RESTART
            }
            val outerSy = ObjectAnimator.ofFloat(outer, View.SCALE_Y, 0.72f, 1.18f).apply {
                duration = 1400L; repeatCount = ValueAnimator.INFINITE; repeatMode = ValueAnimator.RESTART
            }
            val outerA = ObjectAnimator.ofFloat(outer, View.ALPHA, 0.65f, 0.0f).apply {
                duration = 1400L; repeatCount = ValueAnimator.INFINITE; repeatMode = ValueAnimator.RESTART
            }
            val innerSx = ObjectAnimator.ofFloat(inner, View.SCALE_X, 0.85f, 1.12f).apply {
                duration = 1400L; repeatCount = ValueAnimator.INFINITE; repeatMode = ValueAnimator.REVERSE
            }
            val innerSy = ObjectAnimator.ofFloat(inner, View.SCALE_Y, 0.85f, 1.12f).apply {
                duration = 1400L; repeatCount = ValueAnimator.INFINITE; repeatMode = ValueAnimator.REVERSE
            }
            val innerA = ObjectAnimator.ofFloat(inner, View.ALPHA, 0.45f, 0.15f).apply {
                duration = 1400L; repeatCount = ValueAnimator.INFINITE; repeatMode = ValueAnimator.REVERSE
            }

            pulseAnim = AnimatorSet().apply {
                interpolator = AccelerateDecelerateInterpolator()
                playTogether(outerSx, outerSy, outerA, innerSx, innerSy, innerA)
                start()
            }
        } catch (_e: Exception) { SafeLog.w("AlarmActivity", _e) }
    }

    @SuppressLint("ClickableViewAccessibility")
    private fun bindViews() {
        try {
            val title = findViewById<TextView>(R.id.alarm_title)
            val notes = findViewById<TextView>(R.id.alarm_notes)
            val timeView = findViewById<TextView>(R.id.alarm_time)
            title.text = reminderTitle
            timeView.text = reminderTime
            if (reminderNotes.isNotBlank() && reminderNotes != "Official Clock Alarm") {
                notes.text = reminderNotes
                notes.visibility = View.VISIBLE
            } else {
                notes.visibility = View.GONE
            }
        } catch (_e: Exception) { SafeLog.w("AlarmActivity", _e) }

        try {
            val track = findViewById<FrameLayout>(R.id.alarm_swipe_track)
            val knob = findViewById<FrameLayout>(R.id.alarm_drag_knob)
            val knobIcon = findViewById<ImageView>(R.id.alarm_drag_icon)
            val pulseOuter = findViewById<View>(R.id.alarm_pulse_ring)
            val pulseInner = findViewById<View>(R.id.alarm_pulse_ring_inner)
            val targetSnooze = findViewById<ImageView>(R.id.alarm_target_snooze)
            val targetDismiss = findViewById<ImageView>(R.id.alarm_target_dismiss)
            val hint = findViewById<TextView>(R.id.alarm_swipe_hint)

            val defaultHint = "← स्नूज़ (${defaultSnooze}m)   •   बंद करें →"
            hint.text = defaultHint

            // Direct tap on side targets also works as convenient accessibility fallback
            targetSnooze.setOnClickListener { snooze(defaultSnooze) }
            targetDismiss.setOnClickListener { dismiss() }

            var startRawX = 0f
            var maxDrag = 220f

            knob.setOnTouchListener { v, event ->
                val trackW = track.width.toFloat().coerceAtLeast(240f)
                maxDrag = (trackW / 2f) - (knob.width.toFloat() * 0.85f)
                val threshold = maxDrag * 0.68f

                when (event.actionMasked) {
                    MotionEvent.ACTION_DOWN -> {
                        startRawX = event.rawX
                        pulseOuter.alpha = 0.15f
                        pulseInner.alpha = 0.15f
                        true
                    }
                    MotionEvent.ACTION_MOVE -> {
                        val dx = (event.rawX - startRawX).coerceIn(-maxDrag, maxDrag)
                        v.translationX = dx
                        val ratio = abs(dx) / maxDrag.coerceAtLeast(1f)
                        if (dx < -18f) {
                            targetSnooze.scaleX = 1f + ratio * 0.35f
                            targetSnooze.scaleY = 1f + ratio * 0.35f
                            targetSnooze.alpha = 1f
                            targetDismiss.alpha = (1f - ratio * 0.6f).coerceAtLeast(0.35f)
                            hint.text = if (dx <= -threshold) "छोड़ दें — ${defaultSnooze} मिनट स्नूज़" else "Swipe left to snooze"
                            knobIcon.setImageResource(R.drawable.ic_snooze_zzz)
                            knobIcon.setColorFilter(0xFF1E293B.toInt())
                        } else if (dx > 18f) {
                            targetDismiss.scaleX = 1f + ratio * 0.35f
                            targetDismiss.scaleY = 1f + ratio * 0.35f
                            targetDismiss.alpha = 1f
                            targetSnooze.alpha = (1f - ratio * 0.6f).coerceAtLeast(0.35f)
                            hint.text = if (dx >= threshold) "छोड़ दें — अलार्म बंद करें" else "Swipe right to dismiss"
                            knobIcon.setImageResource(R.drawable.ic_alarm_off)
                            knobIcon.setColorFilter(0xFF1E293B.toInt())
                        } else {
                            knobIcon.setImageResource(R.drawable.ic_alarm_dark)
                            knobIcon.clearColorFilter()
                            hint.text = defaultHint
                        }
                        true
                    }
                    MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
                        val dx = v.translationX
                        if (dx <= -threshold) {
                            snooze(defaultSnooze)
                        } else if (dx >= threshold) {
                            dismiss()
                        } else {
                            v.animate().translationX(0f).setDuration(180L).start()
                            targetSnooze.animate().scaleX(1f).scaleY(1f).alpha(1f).setDuration(180L).start()
                            targetDismiss.animate().scaleX(1f).scaleY(1f).alpha(1f).setDuration(180L).start()
                            knobIcon.setImageResource(R.drawable.ic_alarm_dark)
                            knobIcon.clearColorFilter()
                            hint.text = defaultHint
                        }
                        true
                    }
                    else -> false
                }
            }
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
            AlarmNotifier.cancelPreAlarm(this, reminderId)
        } catch (_e: Exception) { SafeLog.w("AlarmActivity", _e) }
        finish()
    }

    private fun dismiss() {
        try { AlarmAudioPlayer.stop() } catch (_e: Exception) { SafeLog.w("AlarmActivity", _e) }
        try {
            AlarmNotifier.cancel(this, reminderId)
            AlarmNotifier.cancelPreAlarm(this, reminderId)
        } catch (_e: Exception) { SafeLog.w("AlarmActivity", _e) }
        finish()
    }

    override fun onDestroy() {
        try { pulseAnim?.cancel() } catch (_e: Exception) { SafeLog.w("AlarmActivity", _e) }
        pulseAnim = null
        if (screenOffRegistered) {
            try { unregisterReceiver(powerButtonReceiver) } catch (_e: Exception) { SafeLog.w("AlarmActivity", _e) }
            screenOffRegistered = false
        }
        try { AlarmAudioPlayer.stop() } catch (_e: Exception) { SafeLog.w("AlarmActivity", _e) }
        super.onDestroy()
    }
}
