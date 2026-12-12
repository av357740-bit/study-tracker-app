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
                WidgetData.refresh(app)
                SmartNotificationEngine.evaluateBackgroundAlerts(app)
                SmartNotificationEngine.scheduleClockItems(app)
                ReminderScheduler.reschedule(app)
                WidgetData.updateAllWidgets(app)
            } catch (_: Exception) {
            } finally {
                pending.finish()
            }
        }.start()
    }
}
