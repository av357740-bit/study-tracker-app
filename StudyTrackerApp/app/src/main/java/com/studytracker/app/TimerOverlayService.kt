package com.studytracker.app

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.SystemClock
import android.provider.Settings
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.widget.LinearLayout
import android.widget.TextView
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat

/**
 * Android 15 compliant Live Countdown Timer Service.
 * - Posts a silent IMPORTANCE_LOW native Chronometer notification (zero wake-lock polling).
 * - Optionally displays a draggable floating overlay bubble (TYPE_APPLICATION_OVERLAY)
 *   whenever the user has granted SYSTEM_ALERT_WINDOW permission.
 * - On Android 15 (API 35), attaches the visible overlay BEFORE promoting when launched
 *   with overlay active, and gracefully falls back to notification-only if permission is absent.
 */
class TimerOverlayService : Service() {

    companion object {
        const val CHANNEL_ID = "study_tracker_live_timer_v1"
        const val NOTIF_ID = 77441
        const val ACTION_START = "com.studytracker.app.TIMER_OVERLAY_START"
        const val ACTION_PAUSE = "com.studytracker.app.TIMER_OVERLAY_PAUSE"
        const val ACTION_RESUME = "com.studytracker.app.TIMER_OVERLAY_RESUME"
        const val ACTION_STOP = "com.studytracker.app.TIMER_OVERLAY_STOP"
        const val EXTRA_LABEL = "label"
        const val EXTRA_END_MS = "end_ms"
        const val EXTRA_REMAINING_MS = "remaining_ms"
        const val EXTRA_WANT_OVERLAY = "want_overlay"

        fun canDrawOverlays(ctx: Context): Boolean {
            return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                Settings.canDrawOverlays(ctx)
            } else {
                true
            }
        }

        fun openOverlayPermissionSettings(ctx: Context) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                try {
                    val i = Intent(
                        Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                        Uri.parse("package:${ctx.packageName}")
                    ).apply { addFlags(Intent.FLAG_ACTIVITY_NEW_TASK) }
                    ctx.startActivity(i)
                } catch (_: Exception) {
                }
            }
        }

        fun startOrUpdate(
            ctx: Context,
            label: String,
            durationSec: Int,
            wantOverlay: Boolean = true
        ) {
            val safeSec = durationSec.coerceAtLeast(1)
            val endMs = System.currentTimeMillis() + safeSec * 1000L
            val i = Intent(ctx, TimerOverlayService::class.java).apply {
                action = ACTION_START
                putExtra(EXTRA_LABEL, label.ifBlank { "Study Timer" })
                putExtra(EXTRA_END_MS, endMs)
                putExtra(EXTRA_REMAINING_MS, safeSec * 1000L)
                putExtra(EXTRA_WANT_OVERLAY, wantOverlay)
            }
            try {
                ContextCompat.startForegroundService(ctx, i)
            } catch (_: Exception) {
                try { ctx.startService(i) } catch (_: Exception) {}
            }
        }

        fun stop(ctx: Context) {
            try {
                ctx.stopService(Intent(ctx, TimerOverlayService::class.java))
            } catch (_: Exception) {
            }
        }
    }

    private var windowManager: WindowManager? = null
    private var overlayView: View? = null
    private var timeTextView: TextView? = null
    private var pauseBtnView: TextView? = null
    private var labelTextView: TextView? = null
    private var endEpochMs: Long = 0L
    private var remainingMs: Long = 0L
    private var isPaused: Boolean = false
    private var timerLabel: String = "Study Timer"
    private val uiHandler = Handler(Looper.getMainLooper())
    private val ticker = object : Runnable {
        override fun run() {
            if (isPaused) return
            val left = (endEpochMs - System.currentTimeMillis()).coerceAtLeast(0L)
            remainingMs = left
            timeTextView?.text = formatDuration(left)
            if (left <= 0L) {
                stopAndTearDown()
                return
            }
            uiHandler.postDelayed(this, 500L)
        }
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        windowManager = getSystemService(WINDOW_SERVICE) as? WindowManager
        ensureChannel()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_STOP -> {
                stopAndTearDown()
                return START_NOT_STICKY
            }
            ACTION_PAUSE -> {
                if (!isPaused) {
                    remainingMs = (endEpochMs - System.currentTimeMillis()).coerceAtLeast(0L)
                    isPaused = true
                    uiHandler.removeCallbacks(ticker)
                    pauseBtnView?.text = "▶"
                    timeTextView?.text = formatDuration(remainingMs)
                    updateNotification()
                }
                return START_STICKY
            }
            ACTION_RESUME -> {
                if (isPaused && remainingMs > 0L) {
                    endEpochMs = System.currentTimeMillis() + remainingMs
                    isPaused = false
                    pauseBtnView?.text = "⏸"
                    uiHandler.removeCallbacks(ticker)
                    uiHandler.post(ticker)
                    updateNotification()
                }
                return START_STICKY
            }
            else -> {
                timerLabel = intent?.getStringExtra(EXTRA_LABEL)?.trim().orEmpty().ifBlank { "Study Timer" }
                remainingMs = intent?.getLongExtra(EXTRA_REMAINING_MS, 0L) ?: 0L
                val passedEnd = intent?.getLongExtra(EXTRA_END_MS, 0L) ?: 0L
                endEpochMs = if (passedEnd > System.currentTimeMillis()) passedEnd else System.currentTimeMillis() + remainingMs.coerceAtLeast(1000L)
                remainingMs = (endEpochMs - System.currentTimeMillis()).coerceAtLeast(1000L)
                isPaused = false
                val wantOverlay = intent?.getBooleanExtra(EXTRA_WANT_OVERLAY, true) ?: true

                if (wantOverlay && canDrawOverlays(this)) {
                    ensureOverlayAttached()
                }
                promoteForeground()
                uiHandler.removeCallbacks(ticker)
                uiHandler.post(ticker)
                return START_STICKY
            }
        }
    }

    private fun promoteForeground() {
        val notif = buildNotification()
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
                startForeground(NOTIF_ID, notif, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE)
            } else {
                startForeground(NOTIF_ID, notif)
            }
        } catch (_: Exception) {
            try {
                val nm = getSystemService(NOTIFICATION_SERVICE) as? NotificationManager
                nm?.notify(NOTIF_ID, notif)
            } catch (_: Exception) {
            }
        }
    }

    private fun updateNotification() {
        try {
            val nm = getSystemService(NOTIFICATION_SERVICE) as? NotificationManager
            nm?.notify(NOTIF_ID, buildNotification())
        } catch (_: Exception) {
        }
    }

    private fun buildNotification(): Notification {
        val openIntent = Intent(this, WebAppActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP
            putExtra("open_page", "clock")
            putExtra("open_clock_tab", "timer")
            putExtra("open_timer_fullscreen", true)
        }
        val openPi = PendingIntent.getActivity(
            this, 77442, openIntent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val toggleIntent = Intent(this, TimerOverlayService::class.java).apply {
            action = if (isPaused) ACTION_RESUME else ACTION_PAUSE
        }
        val togglePi = PendingIntent.getService(
            this, 77443, toggleIntent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val stopIntent = Intent(this, TimerOverlayService::class.java).apply { action = ACTION_STOP }
        val stopPi = PendingIntent.getService(
            this, 77444, stopIntent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val builder = NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_notif_bell)
            .setContentTitle(timerLabel)
            .setOngoing(!isPaused)
            .setOnlyAlertOnce(true)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setContentIntent(openPi)
            .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
            .addAction(0, if (isPaused) "Resume" else "Pause", togglePi)
            .addAction(0, "Stop", stopPi)
            .addAction(0, "Fullscreen", openPi)

        if (!isPaused) {
            val baseElapsed = SystemClock.elapsedRealtime() + remainingMs
            val chronometerWhen = System.currentTimeMillis() + remainingMs
            builder
                .setUsesChronometer(true)
                .setChronometerCountDown(true)
                .setWhen(chronometerWhen.coerceAtLeast(baseElapsed - SystemClock.elapsedRealtime()))
                .setContentText("Timer running · Tap for Fullscreen")
        } else {
            builder
                .setUsesChronometer(false)
                .setContentText("Paused · ${formatDuration(remainingMs)} left")
        }
        return builder.build()
    }

    private fun ensureOverlayAttached() {
        if (overlayView != null) {
            labelTextView?.text = timerLabel.take(18)
            pauseBtnView?.text = if (isPaused) "▶" else "⏸"
            timeTextView?.text = formatDuration(remainingMs)
            return
        }
        val wm = windowManager ?: return
        val density = resources.displayMetrics.density
        val padH = (12 * density).toInt()
        val padV = (8 * density).toInt()
        val bg = GradientDrawable().apply {
            setColor(Color.parseColor("#EE0F172A"))
            cornerRadius = 18f * density
            setStroke((1 * density).toInt(), Color.parseColor("#6366F1"))
        }
        val container = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            background = bg
            setPadding(padH, padV, padH, padV)
            elevation = 8f * density
        }

        val textCol = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(0, 0, (10 * density).toInt(), 0)
        }
        val lbl = TextView(this).apply {
            text = timerLabel.take(18)
            textSize = 10f
            setTextColor(Color.parseColor("#94A3B8"))
            maxLines = 1
        }
        val tv = TextView(this).apply {
            text = formatDuration(remainingMs)
            textSize = 16f
            typeface = Typeface.MONOSPACE
            setTextColor(Color.WHITE)
            fontFeatureSettings = "tnum"
        }
        textCol.addView(lbl)
        textCol.addView(tv)

        val btnPause = TextView(this).apply {
            text = if (isPaused) "▶" else "⏸"
            textSize = 15f
            setTextColor(Color.parseColor("#E0E7FF"))
            setPadding((8 * density).toInt(), (4 * density).toInt(), (8 * density).toInt(), (4 * density).toInt())
            setOnClickListener {
                val nextAction = if (isPaused) ACTION_RESUME else ACTION_PAUSE
                onStartCommand(Intent(this@TimerOverlayService, TimerOverlayService::class.java).apply { action = nextAction }, 0, 0)
            }
        }
        val btnClose = TextView(this).apply {
            text = "✕"
            textSize = 14f
            setTextColor(Color.parseColor("#FDA4AF"))
            setPadding((8 * density).toInt(), (4 * density).toInt(), (2 * density).toInt(), (4 * density).toInt())
            setOnClickListener { stopAndTearDown() }
        }

        container.addView(textCol)
        container.addView(btnPause)
        container.addView(btnClose)

        val layoutType = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
        } else {
            @Suppress("DEPRECATION")
            WindowManager.LayoutParams.TYPE_PHONE
        }
        val params = WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.WRAP_CONTENT,
            layoutType,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.TOP or Gravity.START
            x = (16 * density).toInt()
            y = (120 * density).toInt()
        }

        var initX = 0
        var initY = 0
        var downX = 0f
        var downY = 0f
        var moved = false
        textCol.setOnTouchListener { _, ev ->
            when (ev.action) {
                MotionEvent.ACTION_DOWN -> {
                    initX = params.x; initY = params.y
                    downX = ev.rawX; downY = ev.rawY
                    moved = false
                    true
                }
                MotionEvent.ACTION_MOVE -> {
                    val dx = (ev.rawX - downX).toInt()
                    val dy = (ev.rawY - downY).toInt()
                    if (kotlin.math.abs(dx) > 8 || kotlin.math.abs(dy) > 8) moved = true
                    params.x = initX + dx
                    params.y = initY + dy
                    try { wm.updateViewLayout(container, params) } catch (_: Exception) {}
                    true
                }
                MotionEvent.ACTION_UP -> {
                    if (!moved) {
                        val open = Intent(this, WebAppActivity::class.java).apply {
                            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP
                            putExtra("open_page", "clock")
                            putExtra("open_clock_tab", "timer")
                            putExtra("open_timer_fullscreen", true)
                        }
                        try { startActivity(open) } catch (_: Exception) {}
                    }
                    true
                }
                else -> false
            }
        }

        try {
            wm.addView(container, params)
            overlayView = container
            timeTextView = tv
            pauseBtnView = btnPause
            labelTextView = lbl
        } catch (_: Exception) {
        }
    }

    private fun stopAndTearDown() {
        uiHandler.removeCallbacks(ticker)
        removeOverlay()
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                stopForeground(STOP_FOREGROUND_REMOVE)
            } else {
                @Suppress("DEPRECATION")
                stopForeground(true)
            }
        } catch (_: Exception) {
        }
        stopSelf()
    }

    private fun removeOverlay() {
        val v = overlayView ?: return
        overlayView = null
        timeTextView = null
        pauseBtnView = null
        labelTextView = null
        try { windowManager?.removeView(v) } catch (_: Exception) {}
    }

    override fun onDestroy() {
        uiHandler.removeCallbacks(ticker)
        removeOverlay()
        super.onDestroy()
    }

    private fun ensureChannel() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
        try {
            val nm = getSystemService(NOTIFICATION_SERVICE) as? NotificationManager ?: return
            if (nm.getNotificationChannel(CHANNEL_ID) == null) {
                val ch = NotificationChannel(
                    CHANNEL_ID,
                    "Live Study Timer",
                    NotificationManager.IMPORTANCE_LOW
                ).apply {
                    description = "Ongoing countdown chronometer notification for running timers"
                    setShowBadge(false)
                    lockscreenVisibility = Notification.VISIBILITY_PUBLIC
                }
                nm.createNotificationChannel(ch)
            }
        } catch (_: Exception) {
        }
    }

    private fun formatDuration(ms: Long): String {
        val totalSec = ((ms + 999L) / 1000L).coerceAtLeast(0L)
        val h = totalSec / 3600L
        val m = (totalSec % 3600L) / 60L
        val s = totalSec % 60L
        return if (h > 0L) String.format("%d:%02d:%02d", h, m, s) else String.format("%02d:%02d", m, s)
    }
}
