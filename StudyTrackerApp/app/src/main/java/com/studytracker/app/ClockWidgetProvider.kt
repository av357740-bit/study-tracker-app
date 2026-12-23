package com.studytracker.app

import android.appwidget.AppWidgetManager
import android.content.Context

/** 8th Resizable Home-Screen Widget: Live Digital Clock + Next Alarm / Reminder. */
class ClockWidgetProvider : BaseWidgetProvider() {
    override fun onUpdate(ctx: Context, mgr: AppWidgetManager, ids: IntArray) {
        for (id in ids) {
            try {
                mgr.updateAppWidget(id, WidgetRenderer.clock(ctx, id))
            } catch (_e: Exception) { SafeLog.w("ClockWidgetProvider", _e) }
        }
    }
}
