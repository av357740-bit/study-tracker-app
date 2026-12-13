package com.studytracker.app

import android.content.Context
import androidx.work.Worker
import androidx.work.WorkerParameters

/**
 * Play-Protect-safe background worker (every 15 min) that refreshes study data,
 * evaluates Smart Notifications and reschedules clock items even when the app is closed.
 */
class SmartNotifWorker(ctx: Context, params: WorkerParameters) : Worker(ctx, params) {

    override fun doWork(): Result {
        return try {
            val app = applicationContext
            SmartNotificationEngine.ensureChannels(app)
            WidgetData.refresh(app)
            SmartNotificationEngine.evaluateBackgroundAlerts(app)
            SmartNotificationEngine.scheduleClockItems(app)
            ReminderScheduler.reschedule(app)
            WidgetData.updateAllWidgets(app)
            Result.success()
        } catch (_: Exception) {
            Result.success()
        }
    }
}
