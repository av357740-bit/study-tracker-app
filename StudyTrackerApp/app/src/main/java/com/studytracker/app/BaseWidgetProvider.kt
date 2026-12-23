package com.studytracker.app

import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.content.Intent
import android.os.Bundle

/**
 * Shared base class for every widget.
 *
 * The platform calls onUpdate() every updatePeriodMillis (30 min) and whenever a
 * widget is added / resized. onAppWidgetOptionsChanged() catches live home-screen
 * resize gestures and immediately redraws the widget to fit its new dimensions.
 */
abstract class BaseWidgetProvider : AppWidgetProvider() {

    override fun onAppWidgetOptionsChanged(
        ctx: Context,
        mgr: AppWidgetManager,
        appWidgetId: Int,
        newOptions: Bundle
    ) {
        super.onAppWidgetOptionsChanged(ctx, mgr, appWidgetId, newOptions)
        try {
            val minW = newOptions.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 0)
            val minH = newOptions.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 0)
            WidgetData.saveWidgetSize(ctx, appWidgetId, minW, minH)
            onUpdate(ctx, mgr, intArrayOf(appWidgetId))
            try {
                mgr.notifyAppWidgetViewDataChanged(intArrayOf(appWidgetId), R.id.w_list)
            } catch (_e: Exception) { SafeLog.w("BaseWidgetProvider", _e) }
        } catch (_e: Exception) { SafeLog.w("BaseWidgetProvider", _e) }
    }

    override fun onDeleted(ctx: Context, appWidgetIds: IntArray) {
        super.onDeleted(ctx, appWidgetIds)
        for (id in appWidgetIds) {
            try {
                WidgetData.removeWidgetSize(ctx, id)
            } catch (_e: Exception) { SafeLog.w("BaseWidgetProvider", _e) }
        }
    }

    override fun onReceive(ctx: Context, intent: Intent?) {
        super.onReceive(ctx, intent)   // this dispatches to onUpdate(...)
        if (intent?.action == AppWidgetManager.ACTION_APPWIDGET_UPDATE) {
            val now = System.currentTimeMillis()
            if (now - lastBroadcastRefreshMs < 4000L) return
            lastBroadcastRefreshMs = now
            val pending = goAsync()
            Thread {
                try {
                    WidgetData.refreshAndUpdate(ctx.applicationContext, showSpinner = false)
                } catch (e: Exception) {
                    // ignore - the widgets simply keep their last good state
                } finally {
                    pending.finish()
                }
            }.start()
        }
    }

    companion object {
        @Volatile
        private var lastBroadcastRefreshMs: Long = 0L
    }
}
