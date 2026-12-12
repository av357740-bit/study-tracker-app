package com.studytracker.app

import android.appwidget.AppWidgetManager
import android.content.Context
import android.widget.RemoteViews

/** New 7th widget: only today's reading subjects / chapters, each with a tick-box. */
class TodayTaskWidgetProvider : BaseWidgetProvider() {
    override fun onUpdate(ctx: Context, mgr: AppWidgetManager, ids: IntArray) {
        for (id in ids) {
            try {
                mgr.updateAppWidget(id, WidgetRenderer.todayTask(ctx, id))
            } catch (e: Exception) {
                // a failure in one widget must never crash the app
            }
        }
    }
}
