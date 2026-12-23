package com.studytracker.app

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** Background periodic receiver that refreshes study data and triggers Smart Notifications. */
class SmartNotifReceiver : BroadcastReceiver() {

    override fun onReceive(ctx: Context, intent: Intent?) {
        val pending = goAsync()
        Thread {
            try {
                val app = ctx.applicationContext
                SmartNotificationEngine.ensureChannels(app)
                if (intent?.action == SmartNotificationEngine.ACTION_SMART_TEST) {
                    SmartNotificationEngine.sendSmartNotification(
                        app,
                        "morningPlan",
                        "🔔 AI Study Tracker Background Test Passed!",
                        "बधाई! आपका ऐप बंद होने पर भी Smart Notifications सही काम कर रही हैं।",
                        "clock",
                        "test_${System.currentTimeMillis() / 1000}",
                        bypassLimits = true
                    )
                } else {
                    WidgetData.refresh(app)
                    SmartNotificationEngine.evaluateBackgroundAlerts(app)
                    SmartNotificationEngine.scheduleClockItems(app)
                    SmartNotificationEngine.scheduleSmartAlarmWindows(app)
                    ReminderScheduler.reschedule(app)
                    WidgetData.updateAllWidgets(app)
                }
            } catch (_e: Exception) { SafeLog.w("SmartNotifReceiver", _e) } finally {
                pending.finish()
            }
        }.start()
    }
}
