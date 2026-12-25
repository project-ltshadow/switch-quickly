package com.fery.switchquickly

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Color
import android.graphics.drawable.BitmapDrawable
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
import android.widget.ImageView
import android.widget.GridLayout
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
        if (prefs().getBoolean(KEY_FORCE_STOPPED, false)) {
            // Bangkit dari START_STICKY sesudah Paksa berhenti: mati lagi.
            // Flag dibersihkan overlayBubbleStart saat aplikasi dibuka lagi,
            // jadi bubble kembali normal tanpa mematikan fitur permanen.
            prefs().edit().putBoolean(KEY_RUNNING, false).commit()
            stopSelf()
            return
        }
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
            prefs().edit()
                .putBoolean(KEY_USER_DISABLED, true)
                .putBoolean(KEY_RUNNING, false)
                .commit()
            stopSelf()
            return START_NOT_STICKY
        }
        if (prefs().getBoolean(KEY_FORCE_STOPPED, false)) {
            prefs().edit().putBoolean(KEY_RUNNING, false).commit()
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
        prefs().edit().putBoolean(KEY_RUNNING, false).commit()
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
        tv.setTextColor(Color.WHITE)
        tv.textSize = if (tucked) 20f else 22f
        tv.gravity = Gravity.CENTER
        tv.elevation = dp(6).toFloat()
        // Foto akun aktif yang sudah ter-decode TIDAK direset ke inisial
        // hanya karena style diterapkan ulang (tuck/untuck/sinkron payload):
        // dulu applyBubbleStyle mereset lalu loadActiveAvatar return karena
        // URL sama, foto hilang sampai akun/URL berubah.
        val avatarUrl = if (tucked) "" else activeAccountJson()?.optString("avatar", "") ?: ""
        val cached = avatarBitmap
        if (!tucked && avatarUrl.isNotBlank() && avatarUrl == avatarUrlLoaded && cached != null) {
            tv.text = ""
            tv.background = avatarCircleDrawable(cached)
            return
        }
        tv.text = if (tucked) (if (edgeRight) "‹" else "›") else activeInitial()
        val bg = GradientDrawable().apply {
            shape = GradientDrawable.OVAL
            setColor(Color.parseColor("#F97316"))
            // Ring hijau = VPN aktif, merah = VPN mati.
            setStroke(dp(3), if (vpnActive()) Color.parseColor("#22C55E") else Color.parseColor("#EF4444"))
        }
        tv.background = bg
        if (!tucked) loadActiveAvatar(tv)
    }

    private fun avatarCircleDrawable(bmp: Bitmap): android.graphics.drawable.Drawable {
        val ring = GradientDrawable().apply {
            shape = GradientDrawable.OVAL
            setColor(Color.TRANSPARENT)
            setStroke(dp(3), if (vpnActive()) Color.parseColor("#22C55E") else Color.parseColor("#EF4444"))
        }
        return android.graphics.drawable.LayerDrawable(arrayOf(
            BitmapDrawable(resources, circleBitmap(bmp)), ring))
    }

    private fun activeAccountJson(): org.json.JSONObject? {
        return try {
            val arr = JSONArray(prefs().getString(KEY_ACCOUNTS, "[]") ?: "[]")
            var first: org.json.JSONObject? = null
            for (i in 0 until arr.length()) {
                val o = arr.getJSONObject(i)
                if (first == null) first = o
                if (o.optBoolean("active")) return o
            }
            first
        } catch (_: Throwable) { null }
    }

    private fun activeInitial(): String =
        activeAccountJson()?.optString("initial", "S")?.takeIf { it.isNotBlank() } ?: "S"

    @Volatile private var avatarUrlLoaded: String = ""
    @Volatile private var avatarLoadingUrl: String = ""
    @Volatile private var avatarBitmap: Bitmap? = null
    /** Foto profil asli akun aktif jadi wajah bubble; gagal = inisial.
     *  Decode gagal tidak dikunci permanen: URL yang sama dicoba lagi pada
     *  applyBubbleStyle berikutnya. */
    private fun loadActiveAvatar(tv: TextView) {
        val url = activeAccountJson()?.optString("avatar", "") ?: ""
        if (url.isBlank()) {
            avatarUrlLoaded = ""
            avatarBitmap = null
            return
        }
        val cached = avatarBitmap
        if (url == avatarUrlLoaded && cached != null) {
            tv.text = ""
            tv.background = avatarCircleDrawable(cached)
            return
        }
        if (url == avatarLoadingUrl) return
        avatarLoadingUrl = url
        Thread {
            val bmp = decodeAvatar(url)
            handler.post {
                if (avatarLoadingUrl == url) avatarLoadingUrl = ""
                if (bmp == null) {
                    // Gagal decode (jaringan sesaat dsb): jangan tandai
                    // loaded, percobaan berikutnya boleh mengulang.
                    if (avatarUrlLoaded == url) {
                        avatarUrlLoaded = ""
                        avatarBitmap = null
                    }
                    return@post
                }
                avatarUrlLoaded = url
                avatarBitmap = bmp
                // Tetap cache walau sedang tucked; untuck menampilkan lagi.
                if (bubble !== tv || tucked) return@post
                // Akun bisa sudah berganti selama decode.
                val currentUrl = activeAccountJson()?.optString("avatar", "") ?: ""
                if (currentUrl != url) return@post
                tv.background = avatarCircleDrawable(bmp)
                tv.text = ""
            }
        }.start()
    }

    private fun decodeAvatar(url: String): Bitmap? = try {
        if (url.startsWith("data:")) {
            val b64 = url.substringAfter("base64,", "")
            val bytes = android.util.Base64.decode(b64, android.util.Base64.DEFAULT)
            BitmapFactory.decodeByteArray(bytes, 0, bytes.size)
        } else if (url.startsWith("https://") || url.startsWith("http://")) {
            val conn = java.net.URL(url).openConnection() as java.net.HttpURLConnection
            conn.connectTimeout = 6000; conn.readTimeout = 6000
            conn.inputStream.use { BitmapFactory.decodeStream(it) }
        } else null
    } catch (_: Throwable) { null }

    private fun circleBitmap(src: Bitmap): Bitmap {
        val size = minOf(src.width, src.height).coerceAtLeast(1)
        val cropped = Bitmap.createBitmap(src, (src.width - size) / 2, (src.height - size) / 2, size, size)
        val out = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
        val canvas = android.graphics.Canvas(out)
        val paint = android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG)
        paint.shader = android.graphics.BitmapShader(cropped, android.graphics.Shader.TileMode.CLAMP, android.graphics.Shader.TileMode.CLAMP)
        canvas.drawCircle(size / 2f, size / 2f, size / 2f, paint)
        return out
    }

    /** Avatar kotak membulat (model C) untuk baris akun panel overlay. */
    private fun roundedBitmap(src: Bitmap): Bitmap {
        val size = minOf(src.width, src.height).coerceAtLeast(1)
        val cropped = Bitmap.createBitmap(src, (src.width - size) / 2, (src.height - size) / 2, size, size)
        val out = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
        val canvas = android.graphics.Canvas(out)
        val paint = android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG)
        paint.shader = android.graphics.BitmapShader(cropped, android.graphics.Shader.TileMode.CLAMP, android.graphics.Shader.TileMode.CLAMP)
        val r = size * 0.30f
        canvas.drawRoundRect(android.graphics.RectF(0f, 0f, size.toFloat(), size.toFloat()), r, r, paint)
        return out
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
        // Lebar panel adaptif: di layar 360dp panel 308dp + bubble 56dp
        // membuat x negatif dan kolom tile tepi kepotong.
        val panelWidthPx = minOf(dp(308), screenWidth() - sizePx - dp(16))
            .coerceAtLeast(dp(200))
        val tileWidthPx = ((panelWidthPx - dp(28) - dp(24)) / 4)
            .coerceIn(dp(40), dp(64))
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
        // Model C: tile ikon besar ala control center (grid 4 kolom).
        fun actionBtn(icon: String, text: String, act: () -> Unit): Button = Button(this).apply {
            this.text = "$icon\n$text"; isAllCaps = false; textSize = 10f
            setTextColor(Color.WHITE)
            setPadding(dp(2), dp(6), dp(2), dp(6))
            background = GradientDrawable().apply {
                cornerRadius = dp(16).toFloat()
                setColor(Color.parseColor("#232738"))
            }
            layoutParams = GridLayout.LayoutParams().apply {
                width = tileWidthPx; height = dp(72)
                setMargins(dp(3), dp(3), dp(3), dp(3))
            }
            setOnClickListener { act() }
        }
        val actionGrid = GridLayout(this).apply { columnCount = 4 }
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
                val row = LinearLayout(this).apply {
                    orientation = LinearLayout.HORIZONTAL
                    gravity = Gravity.CENTER_VERTICAL
                    setPadding(dp(4), dp(4), dp(4), dp(4))
                    isClickable = true
                    setOnClickListener { openApp("switch:$key") }
                }
                val avatarView = ImageView(this).apply {
                    layoutParams = LinearLayout.LayoutParams(dp(38), dp(38))
                    scaleType = ImageView.ScaleType.CENTER_CROP
                    background = GradientDrawable().apply {
                        cornerRadius = dp(12).toFloat()
                        setColor(Color.parseColor("#232738"))
                    }
                }
                val initialView = TextView(this).apply {
                    text = o.optString("initial", "?")
                    setTextColor(Color.WHITE); textSize = 15f; gravity = Gravity.CENTER
                    layoutParams = LinearLayout.LayoutParams(dp(38), dp(38))
                }
                val avatarUrl = o.optString("avatar", "")
                if (avatarUrl.isNotBlank()) {
                    Thread {
                        val bmp = decodeAvatar(avatarUrl)
                        if (bmp != null) handler.post {
                            avatarView.setImageBitmap(roundedBitmap(bmp))
                            initialView.visibility = View.GONE
                            avatarView.visibility = View.VISIBLE
                        }
                    }.start()
                    avatarView.visibility = View.GONE
                } else {
                    avatarView.visibility = View.GONE
                }
                row.addView(avatarView)
                row.addView(initialView)
                val texts = LinearLayout(this).apply {
                    orientation = LinearLayout.VERTICAL
                    setPadding(dp(10), 0, 0, 0)
                }
                texts.addView(label(name, bold = true))
                if (sub.isNotBlank()) texts.addView(label(sub, color = Color.LTGRAY))
                row.addView(texts)
                root.addView(row)
            }
        } catch (_: Throwable) {
            root.addView(label("Daftar akun tidak terbaca", color = Color.LTGRAY))
        }
        actionGrid.addView(actionBtn("🌐", "Ganti IP") { openApp("ganti-ip") })
        actionGrid.addView(actionBtn("📍", "Cek IP") { openApp("cek-ip") })
        actionGrid.addView(actionBtn("🧭", "Hub Akun") { openApp("hub") })
        actionGrid.addView(actionBtn("💤", "Tidur idle") { openApp("sleep-idle") })
        actionGrid.addView(actionBtn("☀", "Bangun semua") { openApp("wake-all") })
        actionGrid.addView(actionBtn("🛡", "Status VPN") { openApp("vpn") })
        actionGrid.addView(actionBtn("📊", "Kuota") { openApp("quota") })
        actionGrid.addView(actionBtn("🚀", "Buka app") { openApp("open") })
        actionGrid.addView(actionBtn("✕", "Tutup") { closePanel(); armTuck() })
        actionGrid.addView(actionBtn("⛔", "Matikan") {
            // Permanen: payload sinkron berikutnya tidak menghidupkan lagi;
            // nyalakan kembali hanya dari pengaturan aplikasi.
            prefs().edit()
                .putBoolean(KEY_USER_DISABLED, true)
                .putBoolean(KEY_RUNNING, false)
                .putString(KEY_PENDING, "overlay-disabled")
                .apply()
            stopSelf()
        })
        root.addView(actionGrid)

        // 0.7.12: ScrollView harus tahu tinggi isi sebenarnya. Ukur root
        // tanpa batas tinggi, lalu panel dibatasi 72% layar; sisanya scroll.
        // (Sebelumnya measure AT_MOST membuat isi terpotong tanpa scroll.)
        root.layoutParams = android.widget.FrameLayout.LayoutParams(
            android.widget.FrameLayout.LayoutParams.MATCH_PARENT,
            android.widget.FrameLayout.LayoutParams.WRAP_CONTENT,
        )
        val scroll = ScrollView(this).apply {
            isFillViewport = false
            isVerticalScrollBarEnabled = true
            overScrollMode = View.OVER_SCROLL_IF_CONTENT_SCROLLS
            addView(root)
        }
        val maxPanelHeight = (screenHeight() * 0.72f).toInt().coerceAtLeast(dp(220))
        root.measure(
            View.MeasureSpec.makeMeasureSpec(panelWidthPx, View.MeasureSpec.EXACTLY),
            View.MeasureSpec.makeMeasureSpec(0, View.MeasureSpec.UNSPECIFIED),
        )
        val panelHeight = root.measuredHeight.coerceIn(dp(120), maxPanelHeight)
        val panelParams = WindowManager.LayoutParams(
            panelWidthPx, panelHeight,
            if (Build.VERSION.SDK_INT >= 26) WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
            else 2002, // TYPE_PHONE (API < 26)
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.TOP or Gravity.START
            x = (if (edgeRight) screenWidth() - panelWidthPx - sizePx - dp(8)
                else sizePx + dp(8))
                .coerceIn(0, (screenWidth() - panelWidthPx).coerceAtLeast(0))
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
        /** Paksa berhenti: cegah bubble bangkit dari START_STICKY sampai
         *  aplikasi dibuka lagi (dibersihkan overlayBubbleStart). */
        const val KEY_FORCE_STOPPED = "force_stopped"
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
