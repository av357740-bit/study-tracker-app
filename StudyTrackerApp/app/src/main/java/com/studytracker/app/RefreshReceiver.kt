package com.studytracker.app

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** Handles the small refresh icon on every widget. */
class RefreshReceiver : BroadcastReceiver() {
    companion object { const val ACTION_REFRESH = "com.studytracker.app.ACTION_REFRESH" }

    override fun onReceive(ctx: Context, intent: Intent?) {
        if (intent?.action != ACTION_REFRESH) return
        val pending = goAsync()
        Thread {
            try {
                // shows the in-flight icon, fetches fresh data, redraws every
                // widget, then shows the "N min ago" text again
                WidgetData.refreshAndUpdate(ctx.applicationContext, showSpinner = true)
            } catch (e: Exception) {
                WidgetData.setRefreshing(ctx, false)
                WidgetData.updateAllWidgets(ctx)
            } finally {
                pending.finish()
            }
        }.start()
    }
}
