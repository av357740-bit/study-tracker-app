package com.studytracker.app

import android.content.Context
import android.content.Intent
import android.os.Build
import android.util.TypedValue
import android.view.View
import android.widget.RemoteViews
import android.widget.RemoteViewsService

/** Supplies the rows for every widget's scrolling list. */
class WidgetListService : RemoteViewsService() {
    override fun onGetViewFactory(intent: Intent): RemoteViewsFactory =
        Factory(applicationContext, intent.getStringExtra("kind") ?: "today")

    class Factory(private val ctx: Context, private val kind: String) : RemoteViewsFactory {
        private var items: List<RowItem> = emptyList()

        override fun onCreate() {}

        override fun onDataSetChanged() {
            // a failure while reading the data must never stop the widget drawing
            items = try {
                when (kind) {
                    "exam" -> WidgetData.examRows(ctx)
                    "recruit" -> WidgetData.recruitmentRows(ctx)
                    "other" -> WidgetData.otherRows(ctx)
                    "today" -> WidgetData.todayPlanRows(ctx)   // 3 sections in one widget
                    "todaytask" -> WidgetData.todayRows(ctx)   // only today's reading tasks
                    "progress" -> WidgetData.progressRows(ctx)
                    "day" -> WidgetData.dayRows(ctx)
                    else -> emptyList()
                }
            } catch (e: Exception) {
                emptyList()
            }
        }

        override fun getCount(): Int = items.size

        override fun getViewAt(position: Int): RemoteViews {
            val row = RemoteViews(ctx.packageName, R.layout.widget_row)
            // one bad row must never stop the rest of the widget from drawing
            try {
                val item = items.getOrNull(position) ?: return row
                val scale = WidgetData.textScale(ctx, kind) / 100f
                // the exam countdown line is drawn LARGER than the body text
                val bodySp = if (item.big) 17f else 12f
                row.setTextViewTextSize(R.id.row_text, TypedValue.COMPLEX_UNIT_SP, bodySp * scale)
                row.setTextViewTextSize(R.id.row_state, TypedValue.COMPLEX_UNIT_SP, 9f * scale)
                row.setTextViewText(R.id.row_text, item.text)

                // Today's Plan / Today's Task / Other Tasks: larger tick-box, scaled safely on API 31+
                if ((kind == "today" || kind == "todaytask" || kind == "other") &&
                    Build.VERSION.SDK_INT >= Build.VERSION_CODES.S
                ) {
                    val boxDp = (40f * scale.coerceIn(0.75f, 1.35f))
                    row.setViewLayoutWidth(R.id.row_check, boxDp, TypedValue.COMPLEX_UNIT_DIP)
                    row.setViewLayoutHeight(R.id.row_check, boxDp, TypedValue.COMPLEX_UNIT_DIP)
                }

                // The SINGLE nearest/latest item is highlighted GREEN; every other
                // row stays white. In the Day widget the nearest exam is shown as
                // two lines (TARGET + countdown), so both lines are highlighted.
                val highlighted = position == 0 || (kind == "day" && position == 1)

                when {
                    item.header -> {                          // small section heading
                        row.setViewVisibility(R.id.row_check, View.GONE)
                        row.setViewVisibility(R.id.row_state, View.GONE)
                        row.setTextViewTextSize(R.id.row_text, TypedValue.COMPLEX_UNIT_SP, 10f * scale)
                        row.setTextColor(R.id.row_text, 0xFF7DD3FC.toInt())
                    }
                    item.kind.isNotBlank() && item.done -> {   // finished - stays green
                        row.setImageViewResource(R.id.row_check, R.drawable.ic_ring_on)
                        row.setViewVisibility(R.id.row_state, View.VISIBLE)
                        row.setTextViewText(R.id.row_state, "COMPLETED")
                        row.setTextColor(R.id.row_text, 0xFF34D399.toInt())
                    }
                    item.kind.isNotBlank() -> {                // one tap completes the task
                        row.setImageViewResource(R.id.row_check, R.drawable.ic_ring_off)
                        row.setViewVisibility(R.id.row_state, View.GONE)
                        val fill = Intent()
                            .putExtra(TaskActionReceiver.EXTRA_KIND, item.kind)
                            .putExtra(TaskActionReceiver.EXTRA_ID, item.id)
                            .putExtra(TaskActionReceiver.EXTRA_CHAPTER, item.chapterId)
                        // Wire the fill-in intent to the tick-box, the text AND the
                        // whole row root, so tapping anywhere on the row completes
                        // the task in a single tap.
                        row.setOnClickFillInIntent(R.id.row_check, fill)
                        row.setOnClickFillInIntent(R.id.row_text, fill)
                        row.setOnClickFillInIntent(R.id.row_root, fill)
                    }
                    item.marker == "bullet" -> {               // info line with a bullet point
                        row.setImageViewResource(
                            R.id.row_check,
                            if (highlighted) R.drawable.ic_bullet_green else R.drawable.ic_bullet
                        )
                        row.setViewVisibility(R.id.row_state, View.GONE)
                        // ONLY the nearest item is green; every other row stays white
                        row.setTextColor(R.id.row_text, if (highlighted) 0xFF34D399.toInt() else 0xFFC8D6EC.toInt())
                    }
                    else -> {                                  // info line, no marker
                        row.setViewVisibility(R.id.row_check, View.GONE)
                        row.setViewVisibility(R.id.row_state, View.GONE)
                    }
                }
            } catch (e: Exception) {
                // return the plain row rather than crashing the widget
            }
            return row
        }

        override fun getLoadingView(): RemoteViews? = null
        override fun getViewTypeCount(): Int = 1
        override fun getItemId(position: Int): Long = position.toLong()
        // false: forces the host to rebind rows when their content changes (e.g. a
        // task flips to "completed"), so the tick appears on the FIRST tap.
        override fun hasStableIds(): Boolean = false
        override fun onDestroy() {}
    }
}
