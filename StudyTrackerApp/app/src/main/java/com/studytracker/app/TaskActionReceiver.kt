package com.studytracker.app

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.widget.Toast

/** Handles the tick-box on a widget row: marks the task complete, then refreshes. */
class TaskActionReceiver : BroadcastReceiver() {

    companion object {
        const val ACTION_TICK = "com.studytracker.app.ACTION_TICK"
        const val EXTRA_KIND = "kind"
        const val EXTRA_ID = "id"
        const val EXTRA_CHAPTER = "chapterId"
    }

    override fun onReceive(ctx: Context, intent: Intent?) {
        if (intent?.action != ACTION_TICK) return
        val kind = intent.getStringExtra(EXTRA_KIND) ?: return
        val id = intent.getStringExtra(EXTRA_ID) ?: return
        val chapter = intent.getStringExtra(EXTRA_CHAPTER) ?: ""

        // 1. INSTANT (optimistic): flip the task in the local cache and redraw the
        //    widgets right now - no network, no spinner, no waiting. The row shows
        //    completed on the very first tap. Everything here is wrapped so a
        //    failure can never crash the app or block the tick.
        try {
            val changed = WidgetData.markCompleteLocal(ctx, kind, id, chapter)
            if (changed) WidgetData.updateAllWidgets(ctx)
        } catch (e: Exception) {
            // ignore - the background push below still runs
        }

        // 2. BACKGROUND: send the change to the server, then refresh quietly.
        //    The spinning refresh icon is deliberately NOT shown for a tick.
        val pending = goAsync()
        Thread {
            try {
                val ok = WidgetData.markComplete(ctx, kind, id, chapter)
                WidgetData.refresh(ctx)          // pull the confirmed copy
                WidgetData.updateAllWidgets(ctx)
                if (!ok) {
                    android.os.Handler(ctx.mainLooper).post {
                        Toast.makeText(
                            ctx,
                            "Could not reach the server - it will sync on the next refresh",
                            Toast.LENGTH_SHORT
                        ).show()
                    }
                }
            } catch (e: Exception) {
                // ignore - the widget keeps the optimistic (ticked) state
            } finally {
                pending.finish()
            }
        }.start()
    }
}
