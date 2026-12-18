package com.fery.switchquickly

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews
import com.fery.switchquickly.session.R

/** Widget layar utama: ringkasan kuota Switch Quickly. */
class QuotaWidgetProvider : AppWidgetProvider() {
    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
        for (id in ids) updateOne(context, manager, id)
    }

    override fun onEnabled(context: Context) {
        refreshAll(context)
    }

    override fun onAppWidgetOptionsChanged(
        context: Context, manager: AppWidgetManager, id: Int,
        newOptions: android.os.Bundle?,
    ) {
        updateOne(context, manager, id)
    }

    companion object {
        const val PREFS = "quota_widget"
        const val KEY_TEXT = "text"
        const val KEY_UPDATED_AT = "updated_at"
        private const val STALE_AFTER_MS = 6L * 60L * 60L * 1000L

        fun updateOne(context: Context, manager: AppWidgetManager, id: Int) {
            val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            val text = prefs.getString(KEY_TEXT, "") ?: ""
            val updatedAt = prefs.getLong(KEY_UPDATED_AT, 0L)
            val stale = updatedAt <= 0L ||
                System.currentTimeMillis() - updatedAt > STALE_AFTER_MS
            val body = when {
                text.isBlank() -> "Buka aplikasi untuk memuat kuota"
                stale -> "$text\nData lama — buka aplikasi untuk memperbarui"
                else -> {
                    val time = java.text.SimpleDateFormat("HH:mm", java.util.Locale.getDefault())
                        .format(java.util.Date(updatedAt))
                    "$text\nDiperbarui $time"
                }
            }
            val views = RemoteViews(context.packageName, R.layout.quota_widget)
            views.setTextViewText(R.id.quota_widget_title, "Switch Quickly 🌙")
            views.setTextViewText(
                R.id.quota_widget_body,
                body
            )
            val launch = context.packageManager.getLaunchIntentForPackage(context.packageName)
            if (launch != null) {
                val pending = PendingIntent.getActivity(
                    context, 0, launch,
                    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
                )
                views.setOnClickPendingIntent(R.id.quota_widget_root, pending)
            }
            manager.updateAppWidget(id, views)
        }

        fun refreshAll(context: Context) {
            val manager = AppWidgetManager.getInstance(context)
            val ids = manager.getAppWidgetIds(
                ComponentName(context, QuotaWidgetProvider::class.java)
            )
            for (id in ids) updateOne(context, manager, id)
        }
    }
}
