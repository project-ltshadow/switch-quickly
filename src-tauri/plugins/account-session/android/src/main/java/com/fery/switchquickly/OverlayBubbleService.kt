package com.fery.switchquickly

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.provider.Settings
import android.util.TypedValue
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import org.json.JSONArray
import kotlin.math.abs

/** Bubble melayang sistem: tampil di atas aplikasi lain (SYSTEM_ALERT_WINDOW).
 *  Idle 3 detik -> menyusut setengah tersembunyi di tepi layar.
 *  Tap tab tepi / swipe masuk -> membesar lagi. Tap bubble -> panel
 *  (ganti akun, status VPN, kuota). Long-press -> panel yang sama. */
class OverlayBubbleService : Service() {
    private lateinit var wm: WindowManager
    private var bubble: TextView? = null
    private var panel: View? = null
    private lateinit var params: WindowManager.LayoutParams
    private val handler = Handler(Looper.getMainLooper())
    private var edgeRight = true
    private var tucked = false
    private var sizePx = 168
    private val tuckRunnable = Runnable { tuck() }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        wm = getSystemService(WINDOW_SERVICE) as WindowManager
        startForegroundWithNotification()
        if (!Settings.canDrawOverlays(this) ||
            prefs().getBoolean(KEY_USER_DISABLED, false)
        ) {
            // Izin dicabut / dimatikan pengguna: berhenti dan jangan hidup
            // lagi dari payload sinkron berikutnya.
            prefs().edit()
                .putBoolean(KEY_USER_DISABLED, true)
                .putBoolean(KEY_RUNNING, false)
                .apply()
            stopSelf()
            return
        }
        if (!showBubble()) return
        armTuck()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action == ACTION_STOP) {
            prefs().edit().putBoolean(KEY_USER_DISABLED, true).apply()
            stopSelf()
            return START_NOT_STICKY
        }
        if (!Settings.canDrawOverlays(this) ||
            prefs().getBoolean(KEY_USER_DISABLED, false)
        ) {
            prefs().edit()
                .putBoolean(KEY_USER_DISABLED, true)
                .putBoolean(KEY_RUNNING, false)
                .apply()
            stopSelf()
            return START_NOT_STICKY
        }
        // Update konfigurasi (akun/VPN/kuota/ukuran) dari aplikasi.
        bubble?.let { tv ->
            applyBubbleStyle(tv)
            // Ukuran baru diterapkan tanpa restart service.
            params.width = sizePx
            params.height = sizePx
            params.x = params.x.coerceIn(-sizePx / 2, screenWidth() - sizePx / 2)
            params.y = params.y.coerceIn(0, (screenHeight() - sizePx).coerceAtLeast(0))
            if (tucked) params.x = if (edgeRight) screenWidth() - sizePx / 2 else -sizePx / 2
            if (!runCatching { wm.updateViewLayout(tv, params) }.isSuccess) {
                onOverlayPermissionLost()
                return START_NOT_STICKY
            }
        }
        if (panel != null) { closePanel(); openPanel() }
        armTuck()
        return START_STICKY
    }

    /** Izin overlay dicabut di tengah jalan: mati permanen, bukan retry senyap. */
    private fun onOverlayPermissionLost() {
        prefs().edit()
            .putBoolean(KEY_USER_DISABLED, true)
            .putBoolean(KEY_RUNNING, false)
            .apply()
        stopSelf()
    }

    override fun onDestroy() {
        handler.removeCallbacks(tuckRunnable)
        closePanel()
        bubble?.let { runCatching { wm.removeView(it) } }
        bubble = null
        prefs().edit().putBoolean(KEY_RUNNING, false).apply()
        super.onDestroy()
    }

    private fun prefs() = getSharedPreferences(PREFS, Context.MODE_PRIVATE)
    private fun dp(v: Int): Int = TypedValue.applyDimension(
        TypedValue.COMPLEX_UNIT_DIP, v.toFloat(), resources.displayMetrics).toInt()

    private fun startForegroundWithNotification() {
        val channelId = "overlay_bubble"
        if (Build.VERSION.SDK_INT >= 26) {
            val nm = getSystemService(NotificationManager::class.java)
            nm?.createNotificationChannel(NotificationChannel(
                channelId, "Bubble melayang Switch Quickly", NotificationManager.IMPORTANCE_LOW))
        }
        val launch = packageManager.getLaunchIntentForPackage(packageName)
        val pi = PendingIntent.getActivity(this, 0, launch,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        @Suppress("DEPRECATION")
        val builder = if (Build.VERSION.SDK_INT >= 26) Notification.Builder(this, channelId)
            else Notification.Builder(this)
        val notif: Notification = builder
            .setContentTitle("Switch Quickly — bubble aktif")
            .setContentText("Ketuk untuk membuka aplikasi")
            .setSmallIcon(android.R.drawable.ic_dialog_info)
            .setContentIntent(pi)
            .setOngoing(true)
            .build()
        if (Build.VERSION.SDK_INT >= 34) {
            startForeground(NOTIF_ID, notif, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE)
        } else {
            startForeground(NOTIF_ID, notif)
        }
        prefs().edit().putBoolean(KEY_RUNNING, true).apply()
    }

    // Hanya jaringan default aplikasi ini (split-tunnel pengecualian tidak dihitung).
    private fun vpnActive(): Boolean = NativeSecurityPrefs.isVpnActiveForApp(this)

    private fun applyBubbleStyle(tv: TextView) {
        val p = prefs()
        sizePx = dp(p.getInt(KEY_SIZE_DP, 56).coerceIn(44, 72))
        val opacity = p.getFloat(KEY_OPACITY, 1f).coerceIn(0.4f, 1f)
        tv.alpha = if (tucked) opacity * 0.75f else opacity
        tv.text = if (tucked) (if (edgeRight) "‹" else "›") else "S"
        tv.setTextColor(Color.WHITE)
        tv.textSize = if (tucked) 20f else 22f
        tv.gravity = Gravity.CENTER
        val bg = GradientDrawable().apply {
            shape = GradientDrawable.OVAL
            setColor(Color.parseColor("#F97316"))
            // Ring hijau = VPN aktif, merah = VPN mati.
            setStroke(dp(3), if (vpnActive()) Color.parseColor("#22C55E") else Color.parseColor("#EF4444"))
        }
        tv.background = bg
        tv.elevation = dp(6).toFloat()
    }

    private fun showBubble(): Boolean {
        val tv = TextView(this)
        applyBubbleStyle(tv)
        params = WindowManager.LayoutParams(
            sizePx, sizePx,
            if (Build.VERSION.SDK_INT >= 26) WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
            else 2002, // TYPE_PHONE (API < 26)
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.TOP or Gravity.START
            x = screenWidth() - sizePx
            y = dp(220)
        }
        var downX = 0f; var downY = 0f; var startX = 0; var startY = 0
        var moved = false; var longPressed = false
        val longRunnable = Runnable {
            if (!moved) { longPressed = true; untuck(); openPanel() }
        }
        tv.setOnTouchListener { _, ev ->
            when (ev.action) {
                MotionEvent.ACTION_DOWN -> {
                    downX = ev.rawX; downY = ev.rawY
                    startX = params.x; startY = params.y
                    moved = false; longPressed = false
                    handler.removeCallbacks(tuckRunnable)
                    handler.postDelayed(longRunnable, 550)
                    true
                }
                MotionEvent.ACTION_MOVE -> {
                    val dx = ev.rawX - downX; val dy = ev.rawY - downY
                    if (abs(dx) > dp(6) || abs(dy) > dp(6)) {
                        moved = true
                        handler.removeCallbacks(longRunnable)
                        if (tucked) untuck()
                        params.x = (startX + dx).toInt()
                        params.y = (startY + dy).toInt().coerceIn(0, screenHeight() - sizePx)
                        runCatching { wm.updateViewLayout(tv, params) }
                    }
                    true
                }
                MotionEvent.ACTION_UP -> {
                    handler.removeCallbacks(longRunnable)
                    if (!moved && !longPressed) {
                        if (tucked) { untuck() } else if (panel == null) openPanel() else closePanel()
                    } else if (moved) {
                        snapToEdge()
                    }
                    armTuck()
                    true
                }
                MotionEvent.ACTION_CANCEL -> {
                    // Sentuhan dibatalkan sistem: bukan tap, jangan buka panel.
                    handler.removeCallbacks(longRunnable)
                    moved = false
                    longPressed = false
                    armTuck()
                    true
                }
                else -> false
            }
        }
        bubble = tv
        if (!runCatching { wm.addView(tv, params) }.isSuccess) {
            bubble = null
            onOverlayPermissionLost()
            return false
        }
        return true
    }

    private fun screenWidth(): Int = resources.displayMetrics.widthPixels
    private fun screenHeight(): Int = resources.displayMetrics.heightPixels

    private fun snapToEdge() {
        edgeRight = params.x + sizePx / 2 >= screenWidth() / 2
        params.x = if (edgeRight) screenWidth() - sizePx else 0
        bubble?.let { runCatching { wm.updateViewLayout(it, params) } }
    }

    private fun armTuck() {
        handler.removeCallbacks(tuckRunnable)
        handler.postDelayed(tuckRunnable, 3000)
    }

    /** Sembunyi ke pinggir: setengah bubble keluar layar, jadi tab kecil. */
    private fun tuck() {
        if (panel != null) return
        tucked = true
        params.x = if (edgeRight) screenWidth() - sizePx / 2 else -sizePx / 2
        bubble?.let { applyBubbleStyle(it); runCatching { wm.updateViewLayout(it, params) } }
    }

    private fun untuck() {
        tucked = false
        params.x = if (edgeRight) screenWidth() - sizePx else 0
        bubble?.let { applyBubbleStyle(it); runCatching { wm.updateViewLayout(it, params) } }
        armTuck()
    }

    private fun openApp(action: String) {
        prefs().edit().putString(KEY_PENDING, action).apply()
        val launch = packageManager.getLaunchIntentForPackage(packageName)?.apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
            putExtra(EXTRA_OVERLAY_ACTION, action)
        }
        if (launch != null) startActivity(launch)
        closePanel()
        armTuck()
    }

    private fun openPanel() {
        if (panel != null) return
        handler.removeCallbacks(tuckRunnable)
        val p = prefs()
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(14), dp(12), dp(14), dp(12))
            background = GradientDrawable().apply {
                cornerRadius = dp(18).toFloat()
                setColor(Color.parseColor("#1C1F2C"))
                setStroke(dp(1), Color.parseColor("#F97316"))
            }
        }
        fun label(text: String, bold: Boolean = false, color: Int = Color.WHITE): TextView =
            TextView(this).apply {
                this.text = text; setTextColor(color); textSize = if (bold) 16f else 13f
                if (bold) setTypeface(typeface, android.graphics.Typeface.BOLD)
                setPadding(0, dp(3), 0, dp(3))
            }
        fun actionBtn(text: String, act: () -> Unit): Button = Button(this).apply {
            this.text = text; isAllCaps = false; textSize = 13f
            setOnClickListener { act() }
        }
        root.addView(label("Switch Quickly", bold = true))
        val vpnText = p.getString(KEY_VPN_TEXT, "") ?: ""
        root.addView(label(
            if (vpnActive()) "VPN: terhubung ●" else "VPN: tidak terhubung ○",
            color = if (vpnActive()) Color.parseColor("#22C55E") else Color.parseColor("#EF4444")))
        if (vpnText.isNotBlank()) root.addView(label(vpnText, color = Color.LTGRAY))
        val quotaText = p.getString(KEY_QUOTA_TEXT, "") ?: ""
        if (quotaText.isNotBlank()) root.addView(label("Kuota: $quotaText", color = Color.LTGRAY))
        root.addView(label("Ganti akun:", bold = true))
        try {
            val arr = JSONArray(p.getString(KEY_ACCOUNTS, "[]") ?: "[]")
            if (arr.length() == 0) root.addView(label("Buka aplikasi dulu untuk memuat akun", color = Color.LTGRAY))
            for (i in 0 until arr.length()) {
                val o = arr.getJSONObject(i)
                val name = o.optString("name", "Akun")
                val sub = o.optString("sub", "")
                val key = o.optString("key", "")
                root.addView(actionBtn(if (sub.isBlank()) name else "$name · $sub") {
                    openApp("switch:$key")
                })
            }
        } catch (_: Throwable) {
            root.addView(label("Daftar akun tidak terbaca", color = Color.LTGRAY))
        }
        root.addView(actionBtn("Status VPN") { openApp("vpn") })
        root.addView(actionBtn("Ringkasan kuota") { openApp("quota") })
        root.addView(actionBtn("Buka aplikasi") { openApp("open") })
        root.addView(actionBtn("Tutup panel") { closePanel(); armTuck() })
        root.addView(actionBtn("Matikan bubble") {
            // Permanen: payload sinkron berikutnya tidak menghidupkan lagi;
            // nyalakan kembali hanya dari pengaturan aplikasi.
            prefs().edit()
                .putBoolean(KEY_USER_DISABLED, true)
                .putBoolean(KEY_RUNNING, false)
                .putString(KEY_PENDING, "overlay-disabled")
                .apply()
            stopSelf()
        })

        val scroll = ScrollView(this).apply { addView(root) }
        // Panel (12 akun) tidak melebihi layar: batasi tinggi, isi bisa scroll.
        val maxPanelHeight = (screenHeight() * 0.72f).toInt().coerceAtLeast(dp(220))
        scroll.measure(
            View.MeasureSpec.makeMeasureSpec(dp(260), View.MeasureSpec.EXACTLY),
            View.MeasureSpec.makeMeasureSpec(maxPanelHeight, View.MeasureSpec.AT_MOST),
        )
        val panelHeight = scroll.measuredHeight.coerceIn(dp(120), maxPanelHeight)
        val panelParams = WindowManager.LayoutParams(
            dp(260), panelHeight,
            if (Build.VERSION.SDK_INT >= 26) WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
            else 2002, // TYPE_PHONE (API < 26)
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.TOP or Gravity.START
            x = if (edgeRight) screenWidth() - dp(260) - sizePx - dp(8) else sizePx + dp(8)
            y = params.y.coerceIn(0, (screenHeight() - panelHeight).coerceAtLeast(0))
        }
        panel = scroll
        if (!runCatching { wm.addView(scroll, panelParams) }.isSuccess) {
            panel = null
            onOverlayPermissionLost()
        }
    }

    private fun closePanel() {
        panel?.let { runCatching { wm.removeView(it) } }
        panel = null
    }

    companion object {
        const val PREFS = "overlay_bubble"
        const val KEY_RUNNING = "running"
        const val KEY_USER_DISABLED = "user_disabled"
        const val KEY_ACCOUNTS = "accounts_json"
        const val KEY_VPN_TEXT = "vpn_text"
        const val KEY_QUOTA_TEXT = "quota_text"
        const val KEY_OPACITY = "opacity"
        const val KEY_SIZE_DP = "size_dp"
        const val KEY_PENDING = "pending_action"
        const val ACTION_STOP = "com.fery.switchquickly.OVERLAY_STOP"
        const val EXTRA_OVERLAY_ACTION = "overlay_action"
        private const val NOTIF_ID = 7301
    }
}
