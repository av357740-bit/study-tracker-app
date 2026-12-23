package com.studytracker.app

import android.content.Context
import androidx.work.Worker
import androidx.work.WorkerParameters

/**
 * Play-Protect-safe periodic background worker (every 15 min) that refreshes study data,
 * evaluates Smart Notifications, reschedules Clock Alarms & ClassMate reminders, and keeps
 * all 8 Android home-screen widgets up to date even when AI Study Tracker is completely closed.
 */
class SmartNotifWorker(
    appContext: Context,
    params: WorkerParameters
) : Worker(appContext, params) {

    override fun doWork(): Result {
        val app = applicationContext
        try {
            SmartNotificationEngine.ensureChannels(app)
            AlarmNotifier.ensureChannel(app)
        } catch (_: Exception) {
        }
        try {
            WidgetData.refresh(app)
        } catch (_: Exception) {
        }
        try {
            SmartNotificationEngine.evaluateBackgroundAlerts(app)
        } catch (_: Exception) {
        }
        try {
            SmartNotificationEngine.scheduleClockItems(app)
            SmartNotificationEngine.scheduleSmartAlarmWindows(app)
        } catch (_: Exception) {
        }
        try {
            ReminderScheduler.reschedule(app)
        } catch (_: Exception) {
        }
        try {
            WidgetData.updateAllWidgets(app)
        } catch (_: Exception) {
        }
        return Result.success()
    }
}
