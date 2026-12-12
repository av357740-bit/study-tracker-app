package com.studytracker.app

import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.widget.RemoteViews

class ExamWidgetProvider : BaseWidgetProvider() {
    override fun onUpdate(ctx: Context, mgr: AppWidgetManager, ids: IntArray) {
        for (id in ids) {
            try {
                mgr.updateAppWidget(id, WidgetRenderer.exam(ctx, id))
            } catch (e: Exception) {
                // a failure in one widget must never crash the app
            }
        }
    }
}
