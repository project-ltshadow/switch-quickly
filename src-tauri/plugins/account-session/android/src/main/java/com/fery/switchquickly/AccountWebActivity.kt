package com.fery.switchquickly

import android.Manifest
import android.annotation.SuppressLint
import android.app.DownloadManager
import android.content.ActivityNotFoundException
import android.content.ContentValues
import android.content.Intent
import android.content.MutableContextWrapper
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.media.MediaScannerConnection
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.os.Handler
import android.os.Looper
import android.os.Message
import android.provider.DocumentsContract
import android.provider.MediaStore
import android.provider.OpenableColumns
import android.text.TextUtils
import android.util.Base64
import android.util.Log
import android.util.TypedValue
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager
import android.webkit.DownloadListener
import android.webkit.JavascriptInterface
import android.webkit.MimeTypeMap
import android.webkit.PermissionRequest
import android.webkit.RenderProcessGoneDetail
import android.webkit.URLUtil
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.TextView
import androidx.activity.OnBackPressedCallback
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.core.content.FileProvider
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.lifecycle.Lifecycle
import androidx.webkit.ProxyConfig
import androidx.webkit.ProxyController
import androidx.webkit.ScriptHandler
import androidx.webkit.WebViewCompat
import androidx.webkit.WebSettingsCompat
import androidx.webkit.WebViewFeature
import org.json.JSONObject
import java.io.BufferedInputStream
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream
import java.io.InputStream
import java.io.OutputStream
import java.net.HttpURLConnection
import java.net.InetSocketAddress
import java.net.Proxy
import java.net.URL
import java.net.URLDecoder
import java.util.UUID
import java.util.WeakHashMap
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicLong

class AccountWebActivity : AppCompatActivity() {

    private lateinit var headerTitleView: TextView
    private lateinit var backBtn: Button
    private lateinit var refreshBtn: Button
    private lateinit var closePopupBtn: Button
    private lateinit var mainWebContainer: FrameLayout
    private lateinit var loadingView: ProgressBar
    private lateinit var popupOverlayRoot: LinearLayout
    private lateinit var popupDomainLabel: TextView
    private lateinit var popupWebContainer: FrameLayout
    private lateinit var downloadBannerRoot: LinearLayout
    private lateinit var downloadBannerText: TextView
    private lateinit var downloadOpenBtn: Button
    private lateinit var downloadDirBtn: Button
    private lateinit var downloadShareBtn: Button
    private lateinit var downloadBrowserBtn: Button
    private var lastFailedDownloadUrl: String? = null
    private var lastProgressShownAt: Long = 0L
    private lateinit var blockOverlayRoot: LinearLayout
    private lateinit var blockTitleView: TextView
    private lateinit var blockMessageView: TextView
    private lateinit var blockRetryBtn: Button
    private lateinit var blockCloseBtn: Button
    private lateinit var fullscreenContainer: FrameLayout
    private var customView: View? = null
    private var customViewCallback: WebChromeClient.CustomViewCallback? = null

    private var currentSpec: AndroidAccountSessionSpec? = null
    private var mainWebView: WebView? = null
    private var committedAuthority: String? = null
    private var popupWebView: WebView? = null
    private var mainInputEnabled: Boolean = false
    private var popupInputEnabled: Boolean = false
    private var closingFromManager: Boolean = false
    private var capturedIdentityHint: String? = null
    private var pendingFilePathCallback: ValueCallback<Array<Uri>>? = null
    private var pendingWebPermissionRequest: PermissionRequest? = null
    private var pendingWebPermissionAllowedResources: Array<String>? = null
    private val uiHandler = Handler(Looper.getMainLooper())
    private var identityProbeRunnable: Runnable? = null
    private var probeAwaitingConfirm: Boolean = false
    private val downloadExecutor = Executors.newSingleThreadExecutor()
    private val activeSessionGeneration = AtomicLong(1L)
    private val blobLock = Any()
    private val pendingBlobTokens = HashMap<String, BlobInitMeta>()
    // Konfirmasi blob tertahan per-frame (0.7.15): frame pemilik blob
    // (termasuk iframe) meminta konfirmasi, lalu polling hasilnya;
    // sesudah disetujui frame itu sendiri yang mentransfer chunk-nya,
    // jadi store blob iframe tidak perlu diakses dari frame utama.
    private data class RetainedBlobConfirm(
        val generation: Long,
        val name: String,
        val mimeType: String,
        val size: Long,
        val createdAt: Long,
        var state: String = "pending",
        var token: String = "",
    )
    private val retainedBlobConfirms = HashMap<String, RetainedBlobConfirm>()
    private val activeBlobSessions = HashMap<String, BlobTransferSession>()
    private val blobBridge = AndroidBlobDownloadBridge()
    private var downloadBannerHideRunnable: Runnable? = null
    private var lastDownloadedUri: Uri? = null
    private var lastDownloadedMime: String = "*/*"
    private var lastDownloadedFallbackDir: File? = null
    private var proxyOverrideApplied: Boolean = false
    // Gerbang wajib-VPN / proxy fail-closed (audit item 4 & 5).
    private var vpnGateBlocked: Boolean = false
    private var proxyBlockedMessage: String? = null
    private var sessionLoadPending: Boolean = false
    private var pendingRestoredUrl: String? = null
    private var networkCallback: ConnectivityManager.NetworkCallback? = null
    // Token gestur pengguna untuk bridge unduhan (audit item 8): hanya
    // sentuhan native yang bisa mengisinya; iframe tidak bisa memalsukan.
    @Volatile
    private var lastDownloadGestureAt: Long = 0L
    private var tapDownAt: Long = 0L
    private var tapDownX: Float = 0f
    private var tapDownY: Float = 0f
    // Popup hanya dibuat dari gestur pengguna (onCreateWindow); navigasi
    // pertamanya (mis. target=_blank ke host asing) belum tentu membawa
    // hasGesture, jadi gestur pembukanya diakui sebentar untuk link eksternal.
    private var popupGestureUntilMs: Long = 0L
    private var downloadConfirmShowing: Boolean = false
    // Handler document-start timezone per WebView: diganti (bukan ditumpuk)
    // tiap WebView parkir dipakai lagi dengan script timezone terbaru.
    private val timezoneScriptHandlers = WeakHashMap<WebView, ScriptHandler>()
    private val themeScriptHandlers = WeakHashMap<WebView, ScriptHandler>()

    /**
     * Tema WebView akun (0.7.15): system/dark/light.
     * - dark/light: emulasi prefers-color-scheme lewat document-start
     *   (matchMedia override + color-scheme) supaya situs yang mengikuti
     *   media query berganti tema, plus algorithmic darkening native
     *   untuk gelap (situs tanpa mode gelap ikut digelapkan) dan dimatikan
     *   untuk terang.
     * - system: tanpa override; halaman mengikuti tema HP, algorithmic
     *   darkening dibiarkan aktif seperti perilaku bawaan.
     * Batas jujur: situs yang mengunci tema sendiri (pengaturan internal
     * situs / class paksa) mungkin tidak berubah penuh.
     */
    private fun applyWebViewTheme(wv: WebView, spec: AndroidAccountSessionSpec) {
        val theme = when (spec.webviewTheme?.trim()?.lowercase()) {
            "dark" -> "dark"
            "light" -> "light"
            else -> "system"
        }
        runCatching {
            if (WebViewFeature.isFeatureSupported(WebViewFeature.ALGORITHMIC_DARKENING)) {
                WebSettingsCompat.setAlgorithmicDarkeningAllowed(wv.settings, theme != "light")
            } else if (WebViewFeature.isFeatureSupported(WebViewFeature.FORCE_DARK)) {
                @Suppress("DEPRECATION")
                WebSettingsCompat.setForceDark(
                    wv.settings,
                    if (theme == "dark") WebSettingsCompat.FORCE_DARK_ON
                    else WebSettingsCompat.FORCE_DARK_OFF,
                )
            }
        }
        if (WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) {
            runCatching {
                themeScriptHandlers.remove(wv)?.remove()
                if (theme != "system") {
                    themeScriptHandlers[wv] = WebViewCompat.addDocumentStartJavaScript(
                        wv,
                        webViewThemeScript(theme),
                        setOf("*"),
                    )
                }
            }
        }
        // WebView parkir yang dipakai lagi: terapkan juga ke halaman yang
        // sudah termuat (document-start hanya untuk navigasi berikutnya).
        if (theme != "system") {
            runCatching { wv.evaluateJavascript(webViewThemeScript(theme), null) }
        }
    }

    private fun webViewThemeScript(theme: String): String {
        val dark = theme == "dark"
        return """
            (() => { try {
              const wantDark = $dark;
              if (!window.__maamThemeHooked) {
                window.__maamThemeHooked = true;
                const origMatchMedia = window.matchMedia.bind(window);
                window.matchMedia = function (query) {
                  const q = String(query || '').toLowerCase();
                  if (q.includes('prefers-color-scheme')) {
                    const matches = q.includes('dark') ? window.__maamWantDark === true
                      : q.includes('light') ? window.__maamWantDark !== true
                      : false;
                    return {
                      matches, media: query, onchange: null,
                      addListener() {}, removeListener() {},
                      addEventListener() {}, removeEventListener() {},
                      dispatchEvent() { return false; },
                    };
                  }
                  return origMatchMedia(query);
                };
              }
              window.__maamWantDark = wantDark;
              const scheme = wantDark ? 'dark' : 'light';
              const apply = () => { try {
                if (document.documentElement) document.documentElement.style.colorScheme = scheme;
                let el = document.getElementById('__maam_theme_style');
                if (!el && document.head) {
                  el = document.createElement('style');
                  el.id = '__maam_theme_style';
                  document.head.appendChild(el);
                }
                if (el) el.textContent = ':root{color-scheme:' + scheme + ';}';
              } catch (_) {} };
              apply();
              document.addEventListener('DOMContentLoaded', apply, { once: true });
            } catch (_) {} })();
        """.trimIndent()
    }

    /** Konfirmasi unduhan tanpa gestur segar (0.7.11). Return false bila
     *  dialog lain sedang tampil / activity selesai, supaya pemanggil
     *  (bridge blob tertahan) tidak menunggu selamanya. */
    private fun confirmDownload(
        suggestedName: String,
        url: String,
        start: () -> Unit,
        onCancel: () -> Unit = {},
    ): Boolean {
        if (isFinishing || isDestroyed) { onCancel(); return false }
        if (downloadConfirmShowing) {
            // Unduhan kedua saat dialog tampil: jangan hilang diam-diam.
            showDownloadStatus(
                AccountSessionLanguage.text("已有下载等待确认，请先处理对话框", "Another download is waiting for confirmation", "Ada unduhan lain menunggu konfirmasi, selesaikan dialog itu dulu"),
                canOpen = false, showDir = false, isError = true, autoHide = true,
            )
            onCancel()
            return false
        }
        downloadConfirmShowing = true
        val label = suggestedName.trim().ifEmpty {
            runCatching { Uri.parse(url).lastPathSegment }.getOrNull()?.takeIf { it.isNotBlank() }
                ?: AccountSessionLanguage.text("文件", "file", "file")
        }
        val host = runCatching { Uri.parse(url).host }.getOrNull()?.takeIf { it.isNotBlank() }
        val message = if (host != null) "$label\n$host" else label
        var started = false
        android.app.AlertDialog.Builder(this)
            .setTitle(AccountSessionLanguage.text("下载此文件？", "Download this file?", "Unduh file ini?"))
            .setMessage(message)
            .setPositiveButton(AccountSessionLanguage.text("下载", "Download", "Unduh")) { _, _ ->
                started = true
                start()
            }
            .setNegativeButton(AccountSessionLanguage.text("取消", "Cancel", "Batal"), null)
            .setOnDismissListener {
                downloadConfirmShowing = false
                if (!started) onCancel()
            }
            .show()
        return true
    }

    /** Hanya tap singkat (bukan scroll/drag) yang membuka izin download,
     *  dan hanya 2,5 detik (regresi 0.7.6 #1). */
    private fun noteTapGesture(event: MotionEvent) {
        when (event.actionMasked) {
            MotionEvent.ACTION_DOWN -> {
                tapDownAt = System.currentTimeMillis(); tapDownX = event.x; tapDownY = event.y
            }
            MotionEvent.ACTION_UP -> {
                val dt = System.currentTimeMillis() - tapDownAt
                val dx = event.x - tapDownX; val dy = event.y - tapDownY
                val slop = 48f * resources.displayMetrics.density
                if (tapDownAt > 0L && dt in 0..1000 && dx * dx + dy * dy <= slop * slop) {
                    lastDownloadGestureAt = System.currentTimeMillis()
                }
                tapDownAt = 0L
            }
            MotionEvent.ACTION_CANCEL -> tapDownAt = 0L
        }
    }

    private data class BlobInitMeta(
        val generation: Long,
        val defaultName: String,
        val fallbackMime: String,
        val expectedBytes: Long = -1L,
    )

    private data class BlobTransferSession(
        val token: String,
        val generation: Long,
        val defaultName: String,
        val tempFile: File,
        val stream: FileOutputStream,
        var mimeType: String,
        var hintName: String,
        var totalBytes: Long = 0L,
        val expectedBytes: Long = -1L,
    )

    /** Cookie Set-Cookie selama redirect unduhan, terikat domain/path/secure
     *  seperti browser: tidak ikut ke host lain di luar domainnya. */
    private data class RedirectCookie(
        val name: String,
        val value: String,
        val domain: String,
        val hostOnly: Boolean,
        val path: String,
        val secure: Boolean,
    )

    private data class SavedDownloadResult(
        val filename: String,
        val mimeType: String,
        val openUri: Uri?,
        val publicDownloads: Boolean,
        val fallbackDir: File?,
        /** Lokasi publik untuk teks banner: Downloads / Pictures/Switch Quickly /
         *  Movies/Switch Quickly; kosong bila fallback direktori aplikasi. */
        val locationLabel: String = "",
        /** Byte terverifikasi tertulis (>0) sebelum banner sukses. */
        val bytes: Long = 0L,
    )

    private val fileChooserLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        val callback = pendingFilePathCallback ?: return@registerForActivityResult
        pendingFilePathCallback = null
        if (result.resultCode != RESULT_OK) {
            callback.onReceiveValue(null)
            return@registerForActivityResult
        }
        val data = result.data
        val clip = data?.clipData
        val uris = if (clip != null && clip.itemCount > 0) {
            Array(clip.itemCount) { i -> clip.getItemAt(i).uri }
        } else {
            WebChromeClient.FileChooserParams.parseResult(result.resultCode, data)
        }
        callback.onReceiveValue(uris)
    }

    private val mediaPermissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions()
    ) { _ ->
        val req = pendingWebPermissionRequest ?: return@registerForActivityResult
        val targetResources = pendingWebPermissionAllowedResources ?: emptyArray()
        pendingWebPermissionRequest = null
        pendingWebPermissionAllowedResources = null
        val granted = targetResources.filter { res ->
            when (res) {
                PermissionRequest.RESOURCE_PROTECTED_MEDIA_ID -> true
                PermissionRequest.RESOURCE_AUDIO_CAPTURE ->
                    ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED
                PermissionRequest.RESOURCE_VIDEO_CAPTURE ->
                    ContextCompat.checkSelfPermission(this, Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED
                else -> false
            }
        }.toTypedArray()
        if (granted.isNotEmpty()) {
            runCatching { req.grant(granted) }.onFailure { runCatching { req.deny() } }
        } else {
            runCatching { req.deny() }
        }
    }

    companion object {
        private const val QUOTA_HOOK_INIT_SCRIPT = """
            (() => {
              try {
                if (location.protocol !== 'https:') return;
                if (window !== window.top) return;
                if (window.__maamNetHooked) return;
                window.__maamNetHooked = true;
                const initHost = (location.hostname || '').toLowerCase();
                const isPrimaryHost = initHost === 'muse.ai' || initHost.endsWith('.muse.ai') || initHost === 'app.hark.com' || initHost.endsWith('.hark.com') || initHost === 'cue.im' || initHost.endsWith('.cue.im') || initHost === 'manus.im' || initHost.endsWith('.manus.im') || initHost === 'doubao.com' || initHost.endsWith('.doubao.com');
                const setQuota = (text, pct) => {
                  if (!text) return;
                  const cleanPct = typeof pct === 'number' && Number.isFinite(pct)
                    ? Math.max(0, Math.min(100, Math.round(pct)))
                    : null;
                  const obj = { text: String(text).slice(0, 48), pct: cleanPct };
                  window.__maamQuota = obj;
                  try { localStorage.setItem('__maam_cached_quota__', JSON.stringify(obj)); } catch (_) {}
                };
                const saveDetail = (detail) => {
                  if (!detail || !detail.planLabel) return;
                  window.__maamQuotaDetail = detail;
                  try { localStorage.setItem('__maam_cached_quota_detail_v2__', JSON.stringify(detail)); } catch (_) {}
                  const rem = typeof detail.planUsedPercent === 'number'
                    ? Math.max(0, Math.min(100, 100 - detail.planUsedPercent))
                    : null;
                  setQuota(detail.planValue || detail.planLabel, rem);
                };
                const formatHarkReset = (iso) => {
                  if (!iso || typeof iso !== 'string') return null;
                  const d = new Date(iso);
                  if (Number.isNaN(d.getTime())) return null;
                  const pad = (n) => String(n).padStart(2, '0');
                  const hhmm = pad(d.getHours()) + ':' + pad(d.getMinutes());
                  const now = new Date();
                  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
                  const targetStart = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
                  const diffDays = Math.round((targetStart - todayStart) / 86400000);
                  if (diffDays === 0) return '今天 ' + hhmm + ' 重置';
                  if (diffDays === 1) return '明天 ' + hhmm + ' 重置';
                  if (d.getFullYear() === now.getFullYear()) {
                    return (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + hhmm + ' 重置';
                  }
                  return d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + hhmm + ' 重置';
                };
                const mapHarkSub = (node) => {
                  if (!(location.hostname || '').toLowerCase().endsWith('hark.com')) return null;
                  if (!node || typeof node !== 'object') return null;
                  const meters = (node.meters && typeof node.meters === 'object' ? (node.meters.harkTokens || node.meters) : null)
                    || (node.harkTokens && typeof node.harkTokens === 'object' ? node.harkTokens : null)
                    || (('dailyLimit' in node || 'poolLimit' in node) ? node : null);
                  if (meters && typeof meters === 'object' && (typeof meters.dailyLimit === 'number' || typeof meters.poolLimit === 'number')) {
                    const rawPlan = (node.plan && typeof node.plan === 'object' && typeof node.plan.name === 'string' && node.plan.name.trim())
                      || (typeof node.planName === 'string' && node.planName.trim())
                      || (typeof node.plan === 'string' && node.plan.trim())
                      || '';
                    const shortPlan = rawPlan.replace(/^hark\s+/i, '').trim();
                    const hasDaily = typeof meters.dailyLimit === 'number' && meters.dailyLimit > 0 && typeof meters.dailyUsed === 'number';
                    const hasMonthly = typeof meters.poolLimit === 'number' && meters.poolLimit > 0 && typeof meters.poolUsed === 'number';
                    if (hasDaily || hasMonthly) {
                      const dailyPct = hasDaily ? Math.max(0, Math.min(100, Math.round((meters.dailyUsed / meters.dailyLimit) * 100))) : null;
                      const monthlyPct = hasMonthly ? Math.max(0, Math.min(100, Math.round((meters.poolUsed / meters.poolLimit) * 100))) : null;
                      if (hasDaily) {
                        return {
                          planLabel: shortPlan ? (shortPlan + ' · 每日') : '每日上限',
                          planValue: '已使用 ' + dailyPct + '%',
                          planSubtext: formatHarkReset(meters.dailyResetsAt),
                          planUsedPercent: dailyPct,
                          extraLabel: hasMonthly ? '每月上限' : null,
                          extraValue: hasMonthly ? ('已使用 ' + monthlyPct + '%') : null,
                          extraSubtext: hasMonthly ? formatHarkReset(meters.poolResetsAt) : null,
                          extraUsedPercent: monthlyPct
                        };
                      }
                      return {
                        planLabel: shortPlan ? (shortPlan + ' · 每月') : '每月上限',
                        planValue: '已使用 ' + monthlyPct + '%',
                        planSubtext: formatHarkReset(meters.poolResetsAt),
                        planUsedPercent: monthlyPct,
                        extraLabel: null,
                        extraValue: null,
                        extraSubtext: null,
                        extraUsedPercent: null
                      };
                    }
                  }
                  const u = node.usage || node.billing || node.credits || node.subscription || node;
                  if (!u || typeof u !== 'object' || 'page' in u || 'items' in u || 'messages' in u) return null;
                  const rem = u.remaining ?? u.remaining_credits ?? u.remainingCredits ?? u.credits_remaining ?? u.creditsRemaining ?? u.balance ?? u.creditBalance ?? u.left;
                  const tot = u.total ?? u.limit ?? u.total_credits ?? u.totalCredits ?? u.max ?? u.allowance;
                  const used = u.used ?? u.used_credits ?? u.usedCredits ?? u.consumed;
                  const planName = u.plan_name || u.planName || u.plan || node.plan_name || node.planName || node.plan || (typeof node.tier === 'string' ? node.tier : null) || (typeof u.name === 'string' ? u.name : null) || 'Hark 额度';
                  if (typeof rem === 'number' || typeof used === 'number') {
                    let usedPct = null;
                    let planVal = '';
                    if (typeof tot === 'number' && tot > 0) {
                      const actualUsed = typeof used === 'number' ? used : (tot - (typeof rem === 'number' ? rem : 0));
                      usedPct = Math.max(0, Math.min(100, Math.round((actualUsed / tot) * 100)));
                      planVal = '已使用 ' + usedPct + '%';
                    } else if (typeof rem === 'number') {
                      planVal = '剩余 ' + rem;
                    }
                    const resetsAt = u.resets_at ?? u.resetsAt;
                    return {
                      planLabel: String(planName),
                      planValue: planVal,
                      planSubtext: resetsAt ? ('将在 ' + new Date(resetsAt).toLocaleDateString() + ' 重置') : (u.period ? ('周期: ' + u.period) : null),
                      planUsedPercent: usedPct,
                      extraLabel: null,
                      extraValue: null,
                      extraSubtext: null,
                      extraUsedPercent: null
                    };
                  }
                  return null;
                };
                const mapSub = (node) => {
                  if (!node || typeof node !== 'object') return null;
                  const harkRes = mapHarkSub(node);
                  if (harkRes) return harkRes;
                  const s = (node.subscription && typeof node.subscription === 'object' && node.subscription.usage)
                    ? node.subscription
                    : node;
                  const u = s.usage;
                  if (!u || typeof u !== 'object') return null;
                  if (!('state' in u) && !('percentUsed' in u) && !('percent_used' in u) && !('quotaStatus' in u) && !('quota_status' in u)) {
                    return null;
                  }
                  const subType = s.subscriptionType || s.subscription_type || '';
                  const tierName = (s.tier && typeof s.tier.name === 'string' && s.tier.name.trim()) || '';
                  const planLabel = (typeof s.usageRowLabel === 'string' && s.usageRowLabel.trim())
                    || (typeof s.usage_row_label === 'string' && s.usage_row_label.trim())
                    || tierName
                    || (subType === 'PAID' ? '订阅版' : subType === 'COMPLIMENTARY' ? '赠送版' : subType === 'FREE' ? '免费版' : '基础额度');
                  const rawPct = typeof u.percentUsed === 'number' ? u.percentUsed : u.percent_used;
                  const qStatus = u.quotaStatus || u.quota_status || '';
                  let planUsedPercent = null;
                  if (u.state !== 'UNLIMITED' && typeof rawPct === 'number' && Number.isFinite(rawPct)) {
                    planUsedPercent = Math.max(0, Math.min(100, Math.round(rawPct)));
                  } else if (qStatus === 'DEPLETED') {
                    planUsedPercent = 100;
                  }
                  const rawVal = (typeof s.usageRowValueLabel === 'string' && s.usageRowValueLabel.trim())
                    || (typeof s.usage_row_value_label === 'string' && s.usage_row_value_label.trim())
                    || '';
                  const planValue = rawVal
                    || (u.state === 'UNLIMITED' ? '无限额度'
                      : planUsedPercent !== null ? ('已使用 ' + planUsedPercent + '%')
                      : qStatus === 'DEPLETED' ? '已用尽'
                      : qStatus === 'LOW' ? '额度偏低'
                      : '额度充足');
                  let planSubtext = (typeof s.statusSubtitle === 'string' && s.statusSubtitle.trim())
                    || (typeof s.status_subtitle === 'string' && s.status_subtitle.trim())
                    || (typeof s.usageRowFooter === 'string' && s.usageRowFooter.trim())
                    || (typeof s.usage_row_footer === 'string' && s.usage_row_footer.trim())
                    || null;
                  if (!planSubtext) {
                    const rawReset = u.resetsAt ?? u.resets_at;
                    if (typeof rawReset === 'number' && rawReset > 1000000000) {
                      const ms = rawReset > 100000000000 ? rawReset : rawReset * 1000;
                      const d = new Date(ms);
                      if (!Number.isNaN(d.getTime())) {
                        planSubtext = '将在 ' + (d.getMonth() + 1) + '月' + d.getDate() + '日重置';
                      }
                    }
                  }
                  const topupVal = (typeof s.topupRowValueLabel === 'string' && s.topupRowValueLabel.trim())
                    || (typeof s.topup_row_value_label === 'string' && s.topup_row_value_label.trim())
                    || '';
                  const topupBal = typeof s.topupBalance === 'number' ? s.topupBalance : s.topup_balance;
                  const topupTot = typeof s.topupTotal === 'number' ? s.topupTotal : s.topup_total;
                  let extraLabel = null;
                  let extraValue = null;
                  let extraSubtext = null;
                  let extraUsedPercent = null;
                  if (topupVal || (typeof topupTot === 'number' && topupTot > 0)) {
                    extraLabel = (typeof s.topupRowLabel === 'string' && s.topupRowLabel.trim())
                      || (typeof s.topup_row_label === 'string' && s.topup_row_label.trim())
                      || '额外的使用额度';
                    if (typeof topupTot === 'number' && topupTot > 0 && typeof topupBal === 'number') {
                      extraUsedPercent = Math.max(0, Math.min(100, Math.round(((topupTot - topupBal) / topupTot) * 100)));
                    }
                    extraValue = topupVal || (extraUsedPercent !== null ? ('已使用 ' + extraUsedPercent + '%') : null);
                    extraSubtext = '从不过期';
                  }
                  return {
                    planLabel,
                    planValue,
                    planSubtext,
                    planUsedPercent,
                    extraLabel,
                    extraValue,
                    extraSubtext,
                    extraUsedPercent
                  };
                };
                window.__maamMapSub = mapSub;
                window.__maamSaveDetail = saveDetail;
                window.__maamRefreshHarkQuota = async (force) => {
                  if (window.__maamQuotaInflight) return;
                  const now = Date.now();
                  if (!force && window.__maamQuotaFetchedAt && now - window.__maamQuotaFetchedAt < 90000) return;
                  const curHost = (location.hostname || '').toLowerCase();
                  if (curHost !== 'app.hark.com' && !curHost.endsWith('.hark.com')) return;
                  window.__maamQuotaInflight = true;
                  try {
                    const fetchFn = window.__maamOrigFetch || window.fetch;
                    const res = await fetchFn.call(window, '/api/billing/summary', {
                      credentials: 'include',
                      headers: { Accept: 'application/json' }
                    });
                    if (res && res.ok) {
                      const data = await res.json();
                      const mapped = mapHarkSub(data);
                      if (mapped) {
                        window.__maamQuotaFetchedAt = Date.now();
                        saveDetail(mapped);
                      }
                    }
                    if (!window.__maamApiEmail) {
                      try {
                        const profRes = await fetchFn.call(window, '/api/profile', {
                          credentials: 'include',
                          headers: { Accept: 'application/json' }
                        });
                        if (profRes && profRes.ok) {
                          const prof = await profRes.json();
                          if (prof && typeof prof.email === 'string' && prof.email.includes('@')) {
                            window.__maamApiEmail = prof.email.trim().toLowerCase();
                          }
                        }
                      } catch (_) {}
                    }
                  } catch (_) {
                  } finally {
                    window.__maamQuotaInflight = false;
                  }
                };
                const inspectNode = (node, depth, skipSub) => {
                  if (!node || typeof node !== 'object' || depth > 6) return;
                  if (Array.isArray(node)) {
                    for (let i = 0; i < node.length && i < 15; i++) inspectNode(node[i], depth + 1, skipSub);
                    return;
                  }
                  if (typeof node.email === 'string' && /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(node.email.trim())) {
                    window.__maamApiEmail = node.email.trim().toLowerCase();
                  }
                  let nextSkipSub = Boolean(skipSub);
                  if (!nextSkipSub) {
                    const mapped = mapSub(node);
                    if (mapped) {
                      saveDetail(mapped);
                      nextSkipSub = true;
                    }
                  }
                  const remCredits = node.remaining_credits ?? node.credits_remaining ?? node.credit_balance ?? node.quota_remaining;
                  if (typeof remCredits === 'number' && Number.isFinite(remCredits)) {
                    const total = node.total_credits ?? node.monthly_limit ?? node.quota_limit;
                    if (typeof total === 'number' && total > 0) {
                      const pct = Math.max(0, Math.min(100, Math.round((remCredits / total) * 100)));
                      setQuota('剩余 ' + remCredits + '/' + total, pct);
                    } else {
                      setQuota('剩余额度 ' + remCredits, null);
                    }
                  }
                  if (node.code === 'out_of_credits' || node.error === 'rate_limit_exceeded') {
                    setQuota('额度已用尽', 0);
                  }
                  const keys = Object.keys(node);
                  for (let i = 0; i < keys.length && i < 24; i++) {
                    const v = node[keys[i]];
                    if (v && typeof v === 'object') inspectNode(v, depth + 1, nextSkipSub);
                  }
                };
                const inspectText = (txt) => {
                  if (typeof txt !== 'string' || txt.length < 2 || txt.length > 600000) return;
                  if (!/percent_used|percentUsed|quota_status|quotaStatus|usage_row_value_label|usageRowValueLabel|topup_balance|topupBalance|remaining_credits|credit_balance|out_of_credits|UNLIMITED|email|credits|allowance|balance|usage|tokens|billing|subscription|harkTokens|dailyLimit|dailyUsed|poolLimit|poolUsed|dailyResetsAt|poolResetsAt|meters/i.test(txt)) return;
                  try {
                    inspectNode(JSON.parse(txt), 0, false);
                    return;
                  } catch (_) {}
                  const lines = txt.split('\n');
                  for (let i = 0; i < lines.length && i < 80; i++) {
                    const idx = lines[i].indexOf(':');
                    if (idx > 0 && idx < 12) {
                      const rest = lines[i].slice(idx + 1).trim();
                      if (rest.startsWith('{') || rest.startsWith('[')) {
                        try { inspectNode(JSON.parse(rest), 0, false); } catch (_) {}
                      }
                    }
                  }
                };
                if (isPrimaryHost) {
                  const origFetch = window.fetch;
                  if (typeof origFetch === 'function') {
                    window.__maamOrigFetch = origFetch;
                    window.fetch = function(...args) {
                      const reqUrl = typeof args[0] === 'string' ? args[0] : (args[0] && args[0].url) || '';
                      const p = origFetch.apply(this, args);
                      p.then((res) => {
                        try {
                          const ct = (res.headers && res.headers.get('content-type')) || '';
                          if (!ct.includes('event-stream') && !ct.includes('ndjson') && !ct.includes('stream') && (ct.includes('json') || ct.includes('text'))) {
                            res.clone().text().then(inspectText).catch(() => {});
                          }
                          if (reqUrl.includes('/api/messages') && initHost.endsWith('hark.com')) {
                            clearTimeout(window.__maamPostHarkChatTimer);
                            window.__maamPostHarkChatTimer = setTimeout(() => {
                              if (typeof window.__maamRefreshHarkQuota === 'function') {
                                window.__maamRefreshHarkQuota(true);
                              }
                            }, 6000);
                          }
                        } catch (_) {}
                      }).catch(() => {});
                      return p;
                    };
                  }
                  const OrigWS = window.WebSocket;
                  const skipWsHook = initHost === 'muse.ai' || initHost.endsWith('.muse.ai');
                  if (!skipWsHook && typeof OrigWS === 'function') {
                    window.WebSocket = new Proxy(OrigWS, {
                      construct(target, args, newTarget) {
                        const ws = Reflect.construct(target, args, newTarget);
                        ws.addEventListener('message', (ev) => {
                          if (typeof ev.data === 'string') inspectText(ev.data);
                        });
                        return ws;
                      }
                    });
                  }
                }
                if (!window.__maamDownloadNameHooked) {
                  window.__maamDownloadNameHooked = true;
                  // 0.7.13: halaman (Muse) sering revokeObjectURL segera
                  // sesudah klik unduh; fetch(blob:) native sesudah itu gagal
                  // "Failed to fetch" dan file tidak pernah sampai Galeri,
                  // padahal halaman sudah toast "Media disimpan". Tahan
                  // objek Blob-nya (revoke hanya membatalkan URL, bukan
                  // objek yang masih direferensikan) maks 6 terakhir, dan
                  // lepas 2 menit sesudah revoke agar memori tidak bocor.
                  if (!window.__maamBlobStore) window.__maamBlobStore = new Map();
                  // Cap retensi: total maks 128MB, blob tunggal >128MB tidak
                  // ditahan sama sekali (jalur fetch saat klik tetap jalan),
                  // evict tertua dulu. Tanpa cap, preview video besar yang
                  // di-revoke menekan memori renderer sampai jank/OOM.
                  if (!window.__maamRetainBlob) {
                    window.__maamRetainBlob = function (u, obj) {
                      try {
                        const MAX_RETAINED = 128 * 1024 * 1024;
                        if (!(obj instanceof Blob) || obj.size > MAX_RETAINED) return false;
                        window.__maamBlobStore.delete(u);
                        window.__maamBlobStore.set(u, obj);
                        let total = 0;
                        for (const b of window.__maamBlobStore.values()) total += (b && b.size) || 0;
                        while (window.__maamBlobStore.size > 6 || total > MAX_RETAINED) {
                          const oldest = window.__maamBlobStore.keys().next().value;
                          if (oldest === u) break;
                          total -= (window.__maamBlobStore.get(oldest) || {}).size || 0;
                          window.__maamBlobStore.delete(oldest);
                        }
                        return window.__maamBlobStore.has(u);
                      } catch (_) { return false; }
                    };
                  }
                  if (!window.__maamBlobUrlHooked) {
                    window.__maamBlobUrlHooked = true;
                    try {
                      const origCreate = URL.createObjectURL.bind(URL);
                      const origRevoke = URL.revokeObjectURL.bind(URL);
                      URL.createObjectURL = function (obj) {
                        const u = origCreate(obj);
                        try { if (obj instanceof Blob) window.__maamRetainBlob(u, obj); } catch (_) {}
                        return u;
                      };
                      URL.revokeObjectURL = function (u) {
                        try { setTimeout(() => window.__maamBlobStore.delete(u), 120000); } catch (_) {}
                        return origRevoke(u);
                      };
                    } catch (_) {}
                  }
                  // Transfer Blob yang sudah di tangan JS ke bridge per chunk.
                  window.__maamTransferBlob = async (blob, token) => {
                    const bridge = window.__maamAndroidDownload;
                    try {
                      if (!blob || blob.size === 0) throw new Error('File kosong (0 byte) dari halaman');
                      if (blob.size > 268435456) throw new Error('File melebihi batas 256MB');
                      const chunkSize = 384 * 1024;
                      for (let offset = 0; offset < blob.size; offset += chunkSize) {
                        const buf = await blob.slice(offset, offset + chunkSize).arrayBuffer();
                        const bytes = new Uint8Array(buf);
                        let binary = '';
                        for (let i = 0; i < bytes.length; i += 0x8000) {
                          binary += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
                        }
                        bridge.appendBlobChunk(token, btoa(binary));
                      }
                      bridge.finishBlobDownload(token, false);
                    } catch (e) {
                      try { bridge.failBlobDownload(token, (e && e.message) ? String(e.message) : 'Gagal membaca file dari halaman', false); } catch (_) {}
                    }
                  };
                  // 0.7.15 bridge per-frame: blob tertahan di frame ini
                  // (iframe pun) diunduh dari frame ini sendiri. Gestur
                  // segar = transfer langsung; gestur kedaluwarsa (async
                  // >12 dtk) = minta konfirmasi native lalu polling
                  // hasilnya di sini, blob tidak dibuang dan tidak perlu
                  // diakses dari frame utama. Return true bila ditangani.
                  window.__maamDownloadRetained = (blob, name) => {
                    const bridge = window.__maamAndroidDownload;
                    if (!bridge || !blob) return false;
                    let token = '';
                    try { token = bridge.startJsDownloadSized(name || '', blob.type || '', blob.size) || ''; } catch (_) {}
                    if (token) { window.__maamTransferBlob(blob, token); return true; }
                    if (!bridge.requestRetainedBlobDownload || !bridge.pollRetainedBlobDownload) return false;
                    let id = '';
                    try { id = bridge.requestRetainedBlobDownload(name || '', blob.type || '', blob.size, location.host || '') || ''; } catch (_) {}
                    if (!id) return false;
                    const startedAt = Date.now();
                    const poll = () => {
                      let state = 'expired';
                      try { state = bridge.pollRetainedBlobDownload(id) || 'expired'; } catch (_) {}
                      if (state.startsWith('approved:')) {
                        window.__maamTransferBlob(blob, state.slice('approved:'.length));
                      } else if (state === 'pending' && Date.now() - startedAt < 180000) {
                        setTimeout(poll, 300);
                      }
                      // denied/expired: pengguna membatalkan, diam saja.
                    };
                    setTimeout(poll, 300);
                    return true;
                  };
                  // .svg/.json/.txt/.md/.xml/.yaml tidak dibajak: sering halaman
                  // biasa; unduhan eksplisit tetap lewat atribut download.
                  const fileExts = ['pdf','zip','rar','7z','tar','gz','tgz','png','jpg','jpeg','gif','webp','bmp','ico','mp4','mov','webm','mkv','avi','mp3','wav','m4a','ogg','flac','csv','tsv','doc','docx','xls','xlsx','ppt','pptx','apk'];
                  const looksLikeFile = (href) => {
                    try {
                      const u = new URL(href, location.href);
                      const seg = (u.pathname.split('/').pop() || '').toLowerCase();
                      const ext = seg.includes('.') ? seg.split('.').pop() : '';
                      if (fileExts.includes(ext)) return true;
                      if (/\/(download|downloads|export|attachment|attachments|files?)\b/i.test(u.pathname)) return true;
                      // URL bertanda tangan saja bukan unduhan; hanya parameter
                      // disposition eksplisit yang dihitung.
                      for (const k of u.searchParams.keys()) {
                        if (/^(response-content-disposition|rscd|download)$/i.test(k)) return true;
                      }
                      return false;
                    } catch (_) { return false; }
                  };
                  document.addEventListener('click', (ev) => {
                    try {
                      const a = ev.target && ev.target.closest ? ev.target.closest('a[href]') : null;
                      if (!a) return;
                      const dl = a.getAttribute('download');
                      const href = a.href || a.getAttribute('href') || '';
                      const isBlobData = href.startsWith('blob:') || href.startsWith('data:');
                      if (dl !== null || isBlobData || looksLikeFile(href)) {
                        window.__maamLastDownload = { url: href, name: (dl || '').trim(), ts: Date.now() };
                        const bridge = window.__maamAndroidDownload;
                        // 0.7.13: blob yang masih ditahan ditransfer langsung
                        // dari frame ini (iframe pun bisa), tanpa menunggu
                        // native evaluateJavascript fetch(blob:) yang bisa
                        // kena revoke / beda frame. Gerbang gestur native +
                        // host tepercaya tetap di bridge.startJsDownloadSized;
                        // token kosong = jatuh ke jalur konfirmasi lama.
                        if (href.startsWith('blob:') && bridge && bridge.startJsDownloadSized && window.__maamBlobStore) {
                          const retained = window.__maamBlobStore.get(href);
                          if (retained) {
                            if (window.__maamDownloadRetained(retained, (dl || '').trim())) {
                              ev.preventDefault(); ev.stopPropagation();
                              return;
                            }
                          } else {
                            // Blob dibuat sebelum hook / di worker: fetch
                            // SEKARANG di fase capture, sebelum handler
                            // halaman sempat revoke. Hasilnya ditahan di
                            // store, jadi jalur konfirmasi pun bisa pakai.
                            ev.preventDefault(); ev.stopPropagation();
                            const dlName = (dl || '').trim();
                            (async () => {
                              try {
                                const res = await fetch(href);
                                if (!res.ok) throw new Error('HTTP ' + res.status);
                                const fetched = await res.blob();
                                if (window.__maamRetainBlob) window.__maamRetainBlob(href, fetched); else window.__maamBlobStore.set(href, fetched);
                                if (!window.__maamDownloadRetained(fetched, dlName) && bridge.requestDownload) bridge.requestDownload(href, dlName);
                              } catch (_) {
                                if (bridge.requestDownload) bridge.requestDownload(href, dlName);
                              }
                            })();
                            return;
                          }
                        }
                        if (bridge && bridge.requestDownload) {
                          // 0.7.11: hanya cegat klik bila bridge menerima;
                          // ditolak = biarkan navigasi/DownloadListener jalan.
                          let accepted = false;
                          try { accepted = bridge.requestDownload(href, (dl || '').trim()) === true; } catch (_) {}
                          if (accepted) { ev.preventDefault(); ev.stopPropagation(); }
                        }
                      }
                    } catch (_) {}
                  }, true);
                  if (!window.showSaveFilePicker) {
                    window.showSaveFilePicker = async (opts) => {
                      const bridge = window.__maamAndroidDownload;
                      if (!bridge || !bridge.startJsDownload) throw new Error('Save picker unavailable');
                      const name = (opts && opts.suggestedName) || 'download';
                      let mime = '';
                      try {
                        const types = (opts && opts.types) || [];
                        if (types[0] && types[0].accept) mime = Object.keys(types[0].accept)[0] || '';
                      } catch (_) {}
                      const token = bridge.startJsDownload(name, mime);
                      if (!token) throw new Error('Unduhan ditolak: perlu ketukan pengguna di halaman akun');
                      const toB64 = (bytes) => {
                        let bin = '';
                        for (let i = 0; i < bytes.length; i += 0x8000) {
                          bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
                        }
                        return btoa(bin);
                      };
                      return {
                        kind: 'file',
                        name,
                        createWritable: async () => ({
                          write: async (data) => {
                            const chunk = (data && data.data !== undefined) ? data.data : data;
                            let bytes;
                            if (typeof chunk === 'string') bytes = new TextEncoder().encode(chunk);
                            else if (chunk instanceof Blob) bytes = new Uint8Array(await chunk.arrayBuffer());
                            else if (chunk instanceof ArrayBuffer) bytes = new Uint8Array(chunk);
                            else if (ArrayBuffer.isView(chunk)) bytes = new Uint8Array(chunk.buffer, chunk.byteOffset, chunk.byteLength);
                            else bytes = new TextEncoder().encode(String(chunk));
                            for (let off = 0; off < bytes.length; off += 384 * 1024) {
                              bridge.appendBlobChunk(token, toB64(bytes.subarray(off, off + 384 * 1024)));
                            }
                          },
                          close: async () => { bridge.finishBlobDownload(token, false); },
                          abort: async () => { bridge.failBlobDownload(token, 'Dibatalkan', false); },
                        }),
                      };
                    };
                  }
                }
              } catch (_) {}
            })();
        """



        // 0.7.11: auto approve izin di dalam akun (Android). Sebelumnya hook
        // hanya ada di WebView desktop (session_manager.rs); WebView akun
        // Android tidak pernah menerima flag maupun watcher, jadi toggle
        // terasa mati. Label Indonesia ikut dikenali (UI Muse id-ID).
        // Kategori berbahaya (hapus/keluar/bayar/...) selalu dilewati.
        private const val AUTO_APPROVE_HOOK_SCRIPT = """
            (() => { try {
              if (window.__maamAutoApproveWatcher) return;
              window.__maamAutoApproveWatcher = true;
              const DANGER_RE = /删除|移除|注销|清空|退出登录|支付|付款|购买|订阅|充值|转账|密码|停用|发送|上传|分享|发布|delete|remove|logout|log out|sign out|payment|purchase|billing|checkout|subscribe|charge|transfer|password|deactivate|reset account|send|sending|upload|share|sharing|publish|hapus|menghapus|keluar dari akun|keluar akun|bayar|pembayaran|beli|pembelian|berlangganan|langganan|kata sandi|nonaktifkan|kosongkan|reset akun|kartu kredit|kirim|unggah|bagikan|publikasikan|memublikasikan|terbitkan/i;
              const PROMPT_RE = /授权|审批|权限|批准|请求允许|需要确认|approve|approval|authorize|permission|wants to|would like to|needs approval|allow\s+.{0,32}\bto\b|izin|izinkan|persetujuan|menyetujui|meminta izin|membutuhkan persetujuan|ingin (menggunakan|mengakses|menjalankan|membuka|mengunggah|mengunduh|membaca|menulis|menghubungkan|mengirim)|akses ke|menjalankan|mengunggah|mengunduh/i;
              const SINGLE_RE = /^(izinkan sekali|izinkan akses sekali|setujui sekali|ya,? izinkan sekali|sekali ini saja|hanya sekali|allow once|allow this time|本次允许|仅允许一次)$/i;
              const STRONG_PROMPT_RE = /授权|审批|权限|批准|请求允许|approve|approval|authorize|permission|izin|izinkan|persetujuan|menyetujui|meminta izin|membutuhkan persetujuan/i;
              // Label generik: hanya boleh diklik di modal izin eksplisit
              // (ada tombol tolak + teks izin/persetujuan), bukan modal lain.
              const GENERIC_RE = /^(lanjutkan|ya,? lanjutkan|konfirmasi|continue|confirm|继续|确认)$/i;
              const APPROVE_RE = /^(izinkan( sekali| selalu| akses( sekali| selalu)?)?|selalu izinkan|setujui( sekali| selalu)?|menyetujui|ya,? (izinkan|setujui|beri izin)( sekali)?|beri(kan)? izin|allow( once| always| access)?|always allow|approve( once| always)?|authorize|grant( access)?|允许|始终允许|批准|同意|确认授权|继续执行)$/i;
              const REJECT_RE = /^(tolak|jangan izinkan|batal|batalkan|nanti saja|tidak|deny|decline|reject|don't allow|do not allow|cancel|block|never|not now|拒绝|不允许|取消|暂不)$/i;
              const MODAL_SEL = '[role="dialog"], [role="alertdialog"], [aria-modal="true"], dialog, [class*="permission" i], [class*="approval" i], [class*="approve" i], [class*="authorize" i], [class*="consent" i], [data-testid*="approv" i], [data-testid*="permiss" i]';
              const clickedAt = new WeakMap();
              const label = (b) => ((b.innerText || b.textContent || b.getAttribute('aria-label') || '') + '').replace(/\s+/g, ' ').trim();
              const visible = (el) => {
                if (!el || !el.isConnected) return false;
                const r = el.getBoundingClientRect();
                if (r.width < 16 || r.height < 14) return false;
                let cur = el;
                for (let d = 0; cur && cur.nodeType === 1 && d < 8; d++) {
                  try { const st = getComputedStyle(cur);
                    if (st.display === 'none' || st.visibility === 'hidden') return false;
                    const op = parseFloat(st.opacity);
                    if (!Number.isNaN(op) && op < 0.05) return false;
                  } catch (_) {}
                  cur = cur.parentElement;
                }
                return true;
              };
              const actionable = (b) => visible(b) && !b.disabled && b.getAttribute('aria-disabled') !== 'true' && !(b.closest && b.closest('nav, aside'));
              const findTarget = () => {
                try {
                  const btns = document.querySelectorAll('button, [role="button"]');
                  for (const b of btns) {
                    if (!actionable(b)) continue;
                    const lbl = label(b);
                    if ((!APPROVE_RE.test(lbl) && !GENERIC_RE.test(lbl)) || REJECT_RE.test(lbl) || DANGER_RE.test(lbl)) continue;
                    let cur = b.parentElement;
                    for (let step = 0; step < 7 && cur && cur !== document.body && cur !== document.documentElement; step++) {
                      if (cur.tagName === 'NAV' || cur.tagName === 'ASIDE') break;
                      let isModal = false;
                      try { isModal = typeof cur.matches === 'function' && cur.matches(MODAL_SEL); } catch (_) {}
                      if (!isModal && cur.querySelector && cur.querySelector('textarea, [contenteditable="true"]')) break;
                      const txt = (cur.innerText || cur.textContent || '').trim();
                      if (txt.length > 2200) break;
                      if (txt.length >= 6) {
                        if (DANGER_RE.test(txt)) break;
                        if (PROMPT_RE.test(txt)) {
                          const boxBtns = Array.from(cur.querySelectorAll('button, [role="button"]')).filter(actionable);
                          const hasReject = boxBtns.some((x) => REJECT_RE.test(label(x)));
                          if (hasReject || isModal) {
                            const genericOk = isModal && hasReject && STRONG_PROMPT_RE.test(txt);
                            const ok = boxBtns.filter((x) => { const l = label(x); return (APPROVE_RE.test(l) || (genericOk && GENERIC_RE.test(l))) && !REJECT_RE.test(l) && !DANGER_RE.test(l); });
                            if (ok.length) return ok.find((x) => SINGLE_RE.test(label(x))) || ok[0];
                          }
                        }
                      }
                      cur = cur.parentElement;
                    }
                  }
                  if (window.__maamAutoApproveUnknown === true) {
                    for (const box of document.querySelectorAll(MODAL_SEL)) {
                      if (!visible(box)) continue;
                      const txt = (box.innerText || box.textContent || '').trim();
                      if (txt.length < 6 || txt.length > 2200 || DANGER_RE.test(txt)) continue;
                      const boxBtns = Array.from(box.querySelectorAll('button, [role="button"]')).filter(actionable);
                      if (!boxBtns.some((x) => REJECT_RE.test(label(x)))) continue;
                      const cand = boxBtns.find((x) => { const l = label(x); return l && !REJECT_RE.test(l) && !DANGER_RE.test(l) && !GENERIC_RE.test(l); });
                      if (cand) return cand;
                    }
                  }
                } catch (_) {}
                return null;
              };
              window.__maamScanAutoApprove = () => {
                if (window.__maamAutoApprove !== true) return false;
                const btn = findTarget();
                if (!btn) return false;
                const now = Date.now();
                if (now - (clickedAt.get(btn) || 0) < 4000) return false;
                clickedAt.set(btn, now);
                btn.click();
                return true;
              };
              let timer = null;
              const schedule = () => {
                if (window.__maamAutoApprove !== true || timer) return;
                timer = setTimeout(() => { timer = null; window.__maamScanAutoApprove(); }, 250);
              };
              const startObs = () => { try {
                if (!document.documentElement) return;
                new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true });
              } catch (_) {} };
              if (document.documentElement) startObs();
              else document.addEventListener('DOMContentLoaded', startObs, { once: true });
              setInterval(() => { if (window.__maamAutoApprove === true) window.__maamScanAutoApprove(); }, 1200);
            } catch (_) {} })();
        """

        // 0.7.11: hook unduhan untuk SEMUA host akun (situs kustom juga),
        // bukan hanya host kuota. Guard __maamDownloadNameHooked mencegah dobel.
        private const val DOWNLOAD_HOOK_SCRIPT = """
            (() => { try {
                if (!window.__maamDownloadNameHooked) {
                  window.__maamDownloadNameHooked = true;
                  // 0.7.13: halaman (Muse) sering revokeObjectURL segera
                  // sesudah klik unduh; fetch(blob:) native sesudah itu gagal
                  // "Failed to fetch" dan file tidak pernah sampai Galeri,
                  // padahal halaman sudah toast "Media disimpan". Tahan
                  // objek Blob-nya (revoke hanya membatalkan URL, bukan
                  // objek yang masih direferensikan) maks 6 terakhir, dan
                  // lepas 2 menit sesudah revoke agar memori tidak bocor.
                  if (!window.__maamBlobStore) window.__maamBlobStore = new Map();
                  // Cap retensi: total maks 128MB, blob tunggal >128MB tidak
                  // ditahan sama sekali (jalur fetch saat klik tetap jalan),
                  // evict tertua dulu. Tanpa cap, preview video besar yang
                  // di-revoke menekan memori renderer sampai jank/OOM.
                  if (!window.__maamRetainBlob) {
                    window.__maamRetainBlob = function (u, obj) {
                      try {
                        const MAX_RETAINED = 128 * 1024 * 1024;
                        if (!(obj instanceof Blob) || obj.size > MAX_RETAINED) return false;
                        window.__maamBlobStore.delete(u);
                        window.__maamBlobStore.set(u, obj);
                        let total = 0;
                        for (const b of window.__maamBlobStore.values()) total += (b && b.size) || 0;
                        while (window.__maamBlobStore.size > 6 || total > MAX_RETAINED) {
                          const oldest = window.__maamBlobStore.keys().next().value;
                          if (oldest === u) break;
                          total -= (window.__maamBlobStore.get(oldest) || {}).size || 0;
                          window.__maamBlobStore.delete(oldest);
                        }
                        return window.__maamBlobStore.has(u);
                      } catch (_) { return false; }
                    };
                  }
                  if (!window.__maamBlobUrlHooked) {
                    window.__maamBlobUrlHooked = true;
                    try {
                      const origCreate = URL.createObjectURL.bind(URL);
                      const origRevoke = URL.revokeObjectURL.bind(URL);
                      URL.createObjectURL = function (obj) {
                        const u = origCreate(obj);
                        try { if (obj instanceof Blob) window.__maamRetainBlob(u, obj); } catch (_) {}
                        return u;
                      };
                      URL.revokeObjectURL = function (u) {
                        try { setTimeout(() => window.__maamBlobStore.delete(u), 120000); } catch (_) {}
                        return origRevoke(u);
                      };
                    } catch (_) {}
                  }
                  // Transfer Blob yang sudah di tangan JS ke bridge per chunk.
                  window.__maamTransferBlob = async (blob, token) => {
                    const bridge = window.__maamAndroidDownload;
                    try {
                      if (!blob || blob.size === 0) throw new Error('File kosong (0 byte) dari halaman');
                      if (blob.size > 268435456) throw new Error('File melebihi batas 256MB');
                      const chunkSize = 384 * 1024;
                      for (let offset = 0; offset < blob.size; offset += chunkSize) {
                        const buf = await blob.slice(offset, offset + chunkSize).arrayBuffer();
                        const bytes = new Uint8Array(buf);
                        let binary = '';
                        for (let i = 0; i < bytes.length; i += 0x8000) {
                          binary += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
                        }
                        bridge.appendBlobChunk(token, btoa(binary));
                      }
                      bridge.finishBlobDownload(token, false);
                    } catch (e) {
                      try { bridge.failBlobDownload(token, (e && e.message) ? String(e.message) : 'Gagal membaca file dari halaman', false); } catch (_) {}
                    }
                  };
                  // 0.7.15 bridge per-frame: blob tertahan di frame ini
                  // (iframe pun) diunduh dari frame ini sendiri. Gestur
                  // segar = transfer langsung; gestur kedaluwarsa (async
                  // >12 dtk) = minta konfirmasi native lalu polling
                  // hasilnya di sini, blob tidak dibuang dan tidak perlu
                  // diakses dari frame utama. Return true bila ditangani.
                  window.__maamDownloadRetained = (blob, name) => {
                    const bridge = window.__maamAndroidDownload;
                    if (!bridge || !blob) return false;
                    let token = '';
                    try { token = bridge.startJsDownloadSized(name || '', blob.type || '', blob.size) || ''; } catch (_) {}
                    if (token) { window.__maamTransferBlob(blob, token); return true; }
                    if (!bridge.requestRetainedBlobDownload || !bridge.pollRetainedBlobDownload) return false;
                    let id = '';
                    try { id = bridge.requestRetainedBlobDownload(name || '', blob.type || '', blob.size, location.host || '') || ''; } catch (_) {}
                    if (!id) return false;
                    const startedAt = Date.now();
                    const poll = () => {
                      let state = 'expired';
                      try { state = bridge.pollRetainedBlobDownload(id) || 'expired'; } catch (_) {}
                      if (state.startsWith('approved:')) {
                        window.__maamTransferBlob(blob, state.slice('approved:'.length));
                      } else if (state === 'pending' && Date.now() - startedAt < 180000) {
                        setTimeout(poll, 300);
                      }
                      // denied/expired: pengguna membatalkan, diam saja.
                    };
                    setTimeout(poll, 300);
                    return true;
                  };
                  // .svg/.json/.txt/.md/.xml/.yaml tidak dibajak: sering halaman
                  // biasa; unduhan eksplisit tetap lewat atribut download.
                  const fileExts = ['pdf','zip','rar','7z','tar','gz','tgz','png','jpg','jpeg','gif','webp','bmp','ico','mp4','mov','webm','mkv','avi','mp3','wav','m4a','ogg','flac','csv','tsv','doc','docx','xls','xlsx','ppt','pptx','apk'];
                  const looksLikeFile = (href) => {
                    try {
                      const u = new URL(href, location.href);
                      const seg = (u.pathname.split('/').pop() || '').toLowerCase();
                      const ext = seg.includes('.') ? seg.split('.').pop() : '';
                      if (fileExts.includes(ext)) return true;
                      if (/\/(download|downloads|export|attachment|attachments|files?)\b/i.test(u.pathname)) return true;
                      // URL bertanda tangan saja bukan unduhan; hanya parameter
                      // disposition eksplisit yang dihitung.
                      for (const k of u.searchParams.keys()) {
                        if (/^(response-content-disposition|rscd|download)$/i.test(k)) return true;
                      }
                      return false;
                    } catch (_) { return false; }
                  };
                  document.addEventListener('click', (ev) => {
                    try {
                      const a = ev.target && ev.target.closest ? ev.target.closest('a[href]') : null;
                      if (!a) return;
                      const dl = a.getAttribute('download');
                      const href = a.href || a.getAttribute('href') || '';
                      const isBlobData = href.startsWith('blob:') || href.startsWith('data:');
                      if (dl !== null || isBlobData || looksLikeFile(href)) {
                        window.__maamLastDownload = { url: href, name: (dl || '').trim(), ts: Date.now() };
                        const bridge = window.__maamAndroidDownload;
                        // 0.7.13: blob yang masih ditahan ditransfer langsung
                        // dari frame ini (iframe pun bisa), tanpa menunggu
                        // native evaluateJavascript fetch(blob:) yang bisa
                        // kena revoke / beda frame. Gerbang gestur native +
                        // host tepercaya tetap di bridge.startJsDownloadSized;
                        // token kosong = jatuh ke jalur konfirmasi lama.
                        if (href.startsWith('blob:') && bridge && bridge.startJsDownloadSized && window.__maamBlobStore) {
                          const retained = window.__maamBlobStore.get(href);
                          if (retained) {
                            if (window.__maamDownloadRetained(retained, (dl || '').trim())) {
                              ev.preventDefault(); ev.stopPropagation();
                              return;
                            }
                          } else {
                            // Blob dibuat sebelum hook / di worker: fetch
                            // SEKARANG di fase capture, sebelum handler
                            // halaman sempat revoke. Hasilnya ditahan di
                            // store, jadi jalur konfirmasi pun bisa pakai.
                            ev.preventDefault(); ev.stopPropagation();
                            const dlName = (dl || '').trim();
                            (async () => {
                              try {
                                const res = await fetch(href);
                                if (!res.ok) throw new Error('HTTP ' + res.status);
                                const fetched = await res.blob();
                                if (window.__maamRetainBlob) window.__maamRetainBlob(href, fetched); else window.__maamBlobStore.set(href, fetched);
                                if (!window.__maamDownloadRetained(fetched, dlName) && bridge.requestDownload) bridge.requestDownload(href, dlName);
                              } catch (_) {
                                if (bridge.requestDownload) bridge.requestDownload(href, dlName);
                              }
                            })();
                            return;
                          }
                        }
                        if (bridge && bridge.requestDownload) {
                          // 0.7.11: hanya cegat klik bila bridge menerima;
                          // ditolak = biarkan navigasi/DownloadListener jalan.
                          let accepted = false;
                          try { accepted = bridge.requestDownload(href, (dl || '').trim()) === true; } catch (_) {}
                          if (accepted) { ev.preventDefault(); ev.stopPropagation(); }
                        }
                      }
                    } catch (_) {}
                  }, true);
                  if (!window.showSaveFilePicker) {
                    window.showSaveFilePicker = async (opts) => {
                      const bridge = window.__maamAndroidDownload;
                      if (!bridge || !bridge.startJsDownload) throw new Error('Save picker unavailable');
                      const name = (opts && opts.suggestedName) || 'download';
                      let mime = '';
                      try {
                        const types = (opts && opts.types) || [];
                        if (types[0] && types[0].accept) mime = Object.keys(types[0].accept)[0] || '';
                      } catch (_) {}
                      const token = bridge.startJsDownload(name, mime);
                      if (!token) throw new Error('Unduhan ditolak: perlu ketukan pengguna di halaman akun');
                      const toB64 = (bytes) => {
                        let bin = '';
                        for (let i = 0; i < bytes.length; i += 0x8000) {
                          bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
                        }
                        return btoa(bin);
                      };
                      return {
                        kind: 'file',
                        name,
                        createWritable: async () => ({
                          write: async (data) => {
                            const chunk = (data && data.data !== undefined) ? data.data : data;
                            let bytes;
                            if (typeof chunk === 'string') bytes = new TextEncoder().encode(chunk);
                            else if (chunk instanceof Blob) bytes = new Uint8Array(await chunk.arrayBuffer());
                            else if (chunk instanceof ArrayBuffer) bytes = new Uint8Array(chunk);
                            else if (ArrayBuffer.isView(chunk)) bytes = new Uint8Array(chunk.buffer, chunk.byteOffset, chunk.byteLength);
                            else bytes = new TextEncoder().encode(String(chunk));
                            for (let off = 0; off < bytes.length; off += 384 * 1024) {
                              bridge.appendBlobChunk(token, toB64(bytes.subarray(off, off + 384 * 1024)));
                            }
                          },
                          close: async () => { bridge.finishBlobDownload(token, false); },
                          abort: async () => { bridge.failBlobDownload(token, 'Dibatalkan', false); },
                        }),
                      };
                    };
                  }
                }
            } catch (_) {} })();
        """

        private const val ANDROID_DOWNLOAD_BRIDGE_NAME = "__maamAndroidDownload"
        private const val MAX_BLOB_DOWNLOAD_BYTES = 256L * 1024L * 1024L

        // .svg/.json/.txt/.md/.xml/.yaml sengaja tidak ada: navigasi ke berkas
        // itu tidak dibajak jadi unduhan (unduhan asli tetap tertangkap
        // DownloadListener / atribut download).
        private val DOWNLOAD_HINT_EXTENSIONS = setOf(
            "pdf", "zip", "rar", "7z", "tar", "gz", "tgz",
            "png", "jpg", "jpeg", "gif", "webp", "bmp", "ico",
            "mp4", "mov", "webm", "mkv", "avi", "mp3", "wav", "m4a", "ogg", "flac",
            "csv", "tsv",
            "doc", "docx", "xls", "xlsx", "ppt", "pptx", "apk",
        )
        private const val MAX_HTTP_DOWNLOAD_BYTES = 256L * 1024L * 1024L
        private const val MAX_DATA_DOWNLOAD_BYTES = 64L * 1024L * 1024L
        private const val MAX_BRIDGE_CHUNK_BASE64_CHARS = 1_500_000
        private const val MAX_PENDING_BLOB_TRANSFERS = 4
        private const val DOWNLOAD_GESTURE_WINDOW_MS = 12_000L // 0.7.11: unduhan async (klik -> file dibuat) sering >2,5 dtk

        private fun sanitizeAndroidUserAgent(raw: String): String {
            return raw
                .replace("; wv)", ")")
                .replace(Regex("""Version/\d+(?:\.\d+)*\s+"""), "")
        }

        private fun parseContentDispositionFilename(header: String?): String? {
            if (header.isNullOrBlank()) return null
            val extMatch = Regex("""filename\*\s*=\s*(?:UTF-8|utf-8)''([^;\r\n]+)""").find(header)
            if (extMatch != null) {
                val decoded = runCatching {
                    URLDecoder.decode(extMatch.groupValues[1].trim().trim('"', '\''), "UTF-8")
                }.getOrNull()?.trim()
                if (!decoded.isNullOrEmpty()) return decoded
            }
            val plainMatch = Regex("""filename\s*=\s*(?:"([^"\r\n]+)"|([^;\r\n]+))""", RegexOption.IGNORE_CASE).find(header)
            val raw = plainMatch?.groupValues?.get(1)?.ifEmpty { plainMatch.groupValues[2] }?.trim()
            return raw?.trim('"', '\'')?.takeIf { it.isNotEmpty() }
        }

        private fun sanitizeDownloadFilename(rawName: String?, mimeType: String?): String {
            val cleaned = (rawName ?: "")
                .substringAfterLast('/')
                .substringAfterLast('\\')
                .replace(Regex("""[\r\n\t\u0000-\u001F]"""), "")
                .replace(Regex("""[:*?"<>|]"""), "_")
                .trim()
                .trimStart('.')
            val base = (if (cleaned.isEmpty()) "download_${System.currentTimeMillis()}" else cleaned)
                .take(180)
            val cleanMime = mimeType?.substringBefore(';')?.trim()?.lowercase().orEmpty()
            val hasExt = base.contains('.') && base.substringAfterLast('.').length in 1..8
            if (!hasExt && cleanMime.isNotEmpty() && cleanMime != "application/octet-stream") {
                val ext = MimeTypeMap.getSingleton().getExtensionFromMimeType(cleanMime)
                if (!ext.isNullOrEmpty()) {
                    return "$base.$ext"
                }
            }
            return base
        }

        private fun resolveMimeType(filename: String, declaredMime: String?): String {
            val trimmed = declaredMime?.substringBefore(';')?.trim()?.lowercase().orEmpty()
            if (trimmed.isNotEmpty() && trimmed != "application/octet-stream") {
                return trimmed
            }
            val ext = filename.substringAfterLast('.', "").lowercase()
            if (ext.isNotEmpty()) {
                MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext)?.let { return it }
            }
            return trimmed.ifEmpty { "application/octet-stream" }
        }

        private enum class DownloadKind { IMAGE, VIDEO, OTHER }

        // Hanya format yang benar-benar ditampilkan Galeri yang diarahkan ke
        // MediaStore Images/Video; sisanya (svg, ico, tiff, dokumen, arsip)
        // tetap Downloads agar tidak hilang dari pandangan pengguna.
        private val GALLERY_IMAGE_MIMES = setOf(
            "image/jpeg", "image/jpg", "image/pjpeg", "image/png", "image/gif",
            "image/webp", "image/bmp", "image/x-ms-bmp", "image/heic",
            "image/heif", "image/avif",
        )
        private val GALLERY_VIDEO_MIMES = setOf(
            "video/mp4", "video/x-m4v", "video/quicktime", "video/webm",
            "video/x-matroska", "video/3gpp", "video/3gpp2", "video/mpeg",
            "video/x-msvideo", "video/avi",
        )
        private val GALLERY_IMAGE_EXTS = setOf(
            "jpg", "jpeg", "png", "gif", "webp", "bmp", "heic", "heif", "avif",
        )
        private val GALLERY_VIDEO_EXTS = setOf(
            "mp4", "m4v", "mov", "webm", "mkv", "3gp", "3gpp", "mpeg", "mpg", "avi",
        )

        /**
         * Tentukan tujuan simpan dari mime efektif (deklarasi server/blob,
         * atau ekstensi nama bila mime generik). Nama media yang ekstensinya
         * tidak cocok ditambahi ekstensi mime-nya supaya Galeri mengenalinya.
         */
        private fun classifyDownload(
            filename: String,
            mimeType: String,
        ): Triple<DownloadKind, String, String> {
            val effectiveMime = resolveMimeType(filename, mimeType)
            val kind = when (effectiveMime) {
                in GALLERY_IMAGE_MIMES -> DownloadKind.IMAGE
                in GALLERY_VIDEO_MIMES -> DownloadKind.VIDEO
                else -> DownloadKind.OTHER
            }
            if (kind == DownloadKind.OTHER) return Triple(kind, effectiveMime, filename)
            val ext = filename.substringAfterLast('.', "").lowercase()
            val knownExts = if (kind == DownloadKind.IMAGE) GALLERY_IMAGE_EXTS else GALLERY_VIDEO_EXTS
            if (ext in knownExts) return Triple(kind, effectiveMime, filename)
            val mimeExt = MimeTypeMap.getSingleton().getExtensionFromMimeType(effectiveMime)
            val fixedName = if (!mimeExt.isNullOrEmpty()) "$filename.$mimeExt" else filename
            return Triple(kind, effectiveMime, fixedName)
        }

        /**
         * URL yang mirip alur login/OAuth/challenge: jangan dibuka ke browser
         * sistem (sesi tidak akan kembali ke profil WebView akun); perilaku
         * lama dipertahankan (diblokir di WebView akun bila host tidak diizinkan).
         */
        private fun isAuthLikeUrl(uri: Uri): Boolean {
            val host = uri.host?.lowercase().orEmpty()
            if (host == "challenges.cloudflare.com" || host.endsWith(".hcaptcha.com") ||
                host == "hcaptcha.com" || host.endsWith(".recaptcha.net")
            ) {
                return true
            }
            val hostLabels = host.split('.')
            if (hostLabels.any {
                    it in setOf("accounts", "auth", "login", "signin", "sso", "idp", "oauth", "openid")
                }
            ) {
                return true
            }
            val segments = uri.pathSegments.map { it.lowercase() }
            if (segments.any {
                    it in setOf(
                        "oauth", "oauth2", "authorize", "authorization", "auth",
                        "login", "signin", "sign-in", "sign_in", "sso", "saml",
                        "openid", "oidc", "callback", "auth-callback",
                        "login-callback", "challenge", "captcha",
                    )
                }
            ) {
                return true
            }
            val queryKeys = runCatching { uri.queryParameterNames }
                .getOrDefault(emptySet()).map { it.lowercase() }
            return queryKeys.any {
                it == "redirect_uri" || it == "response_type" || it == "samlrequest"
            }
        }

        private fun shouldInterceptUrlAsDownload(uri: Uri?, isRedirect: Boolean): Boolean {
            if (uri == null) return false
            val scheme = uri.scheme?.lowercase().orEmpty()
            if (scheme == "data") return true
            if (scheme != "https" && scheme != "http") return false
            val queryNames = runCatching { uri.queryParameterNames }.getOrDefault(emptySet())
            if (queryNames.any {
                    val k = it.lowercase()
                    k == "response-content-disposition" || k == "rscd" || k == "download" ||
                        k.contains("signature") || k.contains("signed") ||
                        k == "x-amz-signature" || k == "expires" || k == "token"
                }
            ) {
                // Signed URLs only count when the path also looks like a file,
                // otherwise normal signed page navigations would be hijacked.
                val pathLower = uri.path.orEmpty().lowercase()
                val seg = uri.lastPathSegment.orEmpty().lowercase()
                val ext = seg.substringAfterLast('.', "")
                val dispositionParam = queryNames.any {
                    it.equals("response-content-disposition", true) || it.equals("rscd", true) || it.equals("download", true)
                }
                if (dispositionParam || ext in DOWNLOAD_HINT_EXTENSIONS ||
                    Regex("/(download|downloads|export|attachment|attachments|files?)(/|$)").containsMatchIn(pathLower)
                ) return true
            }
            val disp = runCatching { uri.getQueryParameter("response-content-disposition") }.getOrNull().orEmpty()
            if (disp.contains("attachment", ignoreCase = true)) {
                return true
            }
            val pathLower = uri.path.orEmpty().lowercase()
            if (Regex("/(download|downloads|export|attachment|attachments)(/|$)").containsMatchIn(pathLower)) {
                return true
            }
            val lastSeg = uri.lastPathSegment.orEmpty().lowercase()
            val ext = lastSeg.substringAfterLast('.', "")
            if (ext in DOWNLOAD_HINT_EXTENSIONS) {
                return true
            }
            return false
        }

        /** Endus awal body: halaman HTML / error JSON yang menyamar
         *  sebagai media octet-stream. Media asli (JPEG/PNG/MP4/WebM/GIF)
         *  tidak diawali pola ini. */
        private fun looksLikeHtmlOrJson(head: ByteArray, len: Int): Boolean {
            if (len <= 0) return false
            var start = 0
            // Lewati BOM UTF-8 + whitespace.
            if (len >= 3 && head[0] == 0xEF.toByte() && head[1] == 0xBB.toByte() &&
                head[2] == 0xBF.toByte()
            ) start = 3
            while (start < len && head[start].toInt().toChar().isWhitespace()) start++
            if (start >= len) return false
            val text = String(head, start, minOf(len - start, 256), Charsets.UTF_8)
                .lowercase()
            if (text.startsWith("<!doctype html") || text.startsWith("<html") ||
                text.startsWith("<head") || text.startsWith("<?xml")
            ) return true
            if (text.startsWith("{\"") || text.startsWith("[{") ||
                text.startsWith("[\"") || text == "{}" || text == "[]"
            ) return true
            return false
        }

        private fun isSameSiteOrAllowedHost(initialHost: String?, targetHost: String?, allowedHosts: List<String>): Boolean {
            if (initialHost.isNullOrBlank() || targetHost.isNullOrBlank()) return false
            val a = initialHost.lowercase()
            val b = targetHost.lowercase()
            if (a == b) return true
            for (allowed in allowedHosts) {
                if (allowed == "*") continue
                val clean = allowed.lowercase()
                val aMatch = a == clean || a.endsWith(".$clean")
                val bMatch = b == clean || b.endsWith(".$clean")
                if (aMatch && bMatch) return true
            }
            return false
        }

        private const val IDENTITY_PROBE_SCRIPT = QUOTA_HOOK_INIT_SCRIPT + """
            (() => {
              try {
                if (!window.__maamHooked) {
                  window.__maamHooked = true;
                  const saveVal = (el) => {
                    if (!el || typeof el.value !== 'string') return;
                    const v = el.value.trim();
                    if (/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(v)) {
                      window.__maamTyped = v.toLowerCase();
                      try { sessionStorage.setItem('__maam_typed_identity__', window.__maamTyped); } catch (_) {}
                    }
                  };
                  document.addEventListener('input', (e) => saveVal(e.target), true);
                  document.addEventListener('change', (e) => saveVal(e.target), true);
                }
                document.querySelectorAll('input').forEach((el) => {
                  const v = (el.value || '').trim();
                  if (/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(v)) {
                    window.__maamTyped = v.toLowerCase();
                    try { sessionStorage.setItem('__maam_typed_identity__', window.__maamTyped); } catch (_) {}
                  }
                });
                let typed = window.__maamTyped || '';
                try { typed = typed || sessionStorage.getItem('__maam_typed_identity__') || ''; } catch (_) {}
                const host = (location.hostname || '').toLowerCase();
                const path = (location.pathname || '').toLowerCase();
                const isCustom = Boolean(window.__maamIsCustom);
                const customHost = (window.__maamCustomHost || '').toLowerCase();
                const matchesDomain = (h, d) => Boolean(d) && (h === d || h.endsWith('.' + d));
                const baseDomain = (h) => {
                  const parts = (h || '').split('.').filter(Boolean);
                  return parts.length >= 2 ? parts.slice(-2).join('.') : h;
                };
                const customBase = isCustom ? baseDomain(customHost) : '';
                const isPrimary = isCustom
                  ? (matchesDomain(host, customHost) || matchesDomain(host, customBase))
                  : (host === 'muse.ai' || host.endsWith('.muse.ai') || host === 'app.hark.com' || host.endsWith('.hark.com') || host === 'cue.im' || host.endsWith('.cue.im') || host === 'manus.im' || host.endsWith('.manus.im') || host === 'doubao.com' || host.endsWith('.doubao.com'));
                const isExternalLoginHost =
                  host === 'meta.com' || host.endsWith('.meta.com') ||
                  host === 'facebook.com' || host.endsWith('.facebook.com') ||
                  host === 'appleid.apple.com' ||
                  (isCustom && (
                    matchesDomain(host, 'auth.openai.com') ||
                    matchesDomain(host, 'auth0.openai.com') ||
                    matchesDomain(host, 'accounts.anthropic.com') ||
                    matchesDomain(host, 'accounts.x.ai') ||
                    matchesDomain(host, 'login.microsoftonline.com') ||
                    matchesDomain(host, 'login.live.com') ||
                    matchesDomain(host, 'accounts.google.com')
                  ));
                const makeLoggedOut = () => {
                  window.__maamQuota = null;
                  window.__maamQuotaDetail = null;
                  try {
                    localStorage.removeItem('__maam_cached_quota__');
                    localStorage.removeItem('__maam_cached_quota_detail_v2__');
                  } catch (_) {}
                  return JSON.stringify({ auth: false, loggedOut: true, typed, email: '' });
                };
                const makeLoading = () => JSON.stringify({ auth: false, loggedOut: false, typed, email: '' });
                if (document.readyState === 'loading') {
                  return makeLoading();
                }
                const loginInputs = document.querySelectorAll('input[type="email"], input[type="password"], input[autocomplete="one-time-code"], input[placeholder*="邮箱"], input[placeholder*="手机"], input[placeholder*="email" i], input[placeholder*="phone" i]');
                const hasVisibleLoginInput = () => {
                  for (const inp of loginInputs) {
                    if (inp.disabled || inp.readOnly) continue;
                    const r = inp.getBoundingClientRect();
                    if (r.width > 20 && r.height > 15) return true;
                  }
                  return false;
                };
                const hasChatComposer = Array.from(document.querySelectorAll('textarea, [contenteditable="true"]')).some((el) => {
                  if (el.disabled || el.readOnly) return false;
                  const r = el.getBoundingClientRect();
                  return r.width > 120 && r.height > 20;
                });
                if (isExternalLoginHost) {
                  if (/^\/(login|signin|signup|auth)\b/.test(path) || hasVisibleLoginInput()) {
                    return makeLoggedOut();
                  }
                  return makeLoading();
                }
                if (!isPrimary) {
                  return makeLoading();
                }
                if (host === 'cue.im' || host.endsWith('.cue.im')) {
                  const hasCueTok = /(?:^|;\s*)(?:cue_session_id|session_id)=[^;]+/.test(document.cookie || '');
                  if (path === '/' || path === '') {
                    if (!hasCueTok) {
                      location.replace('/login?from=desktop&type=signIn&desktopAgents=1&redirectUrl=' + encodeURIComponent('https://cue.im/login-success?desktopAgents=1&agentsScheme=cue'));
                      return makeLoggedOut();
                    }
                    location.replace('/login-success?desktopAgents=1&agentsScheme=cue');
                    return makeLoading();
                  }
                }
                if (/^\/(login|signin|signup|auth|sso|verify-phone)(?:\/|$)/.test(path)) {
                  return makeLoggedOut();
                }
                const bodyText = (document.body && document.body.innerText) || '';
                const isDomLoginSuspected =
                  (!hasChatComposer && !/^\/(settings|profile|account)\b/.test(path) && hasVisibleLoginInput()) ||
                  (!hasChatComposer && /登录或创建账户|Log in or sign up|Sign in to|登录以继续|通过 Google 继续|Continue with Google|通过 Apple 继续|Continue with Apple/i.test(bodyText));
                if (isDomLoginSuspected) {
                  if (host.endsWith('muse.ai')) {
                    const mState = window.__maamMuseAuth || (window.__maamMuseAuth = { status: 'unknown', checkedAt: 0, inflight: false });
                    const nowMuseTs = Date.now();
                    if (!mState.inflight && (!mState.checkedAt || nowMuseTs - mState.checkedAt > 8000)) {
                      mState.inflight = true;
                      const fetchFn = window.__maamOrigFetch || window.fetch;
                      fetchFn.call(window, '/api/auth/check', {
                        method: 'POST',
                        credentials: 'include',
                        cache: 'no-store'
                      }).then(r => {
                        mState.checkedAt = Date.now();
                        if (r && (r.status === 401 || r.status === 403)) {
                          mState.status = 'invalid';
                        } else if (r && r.ok) {
                          mState.status = 'ok';
                        }
                      }).catch(() => {
                        mState.checkedAt = Date.now();
                      }).finally(() => {
                        mState.inflight = false;
                      });
                    }
                    if (mState.status === 'invalid') {
                      return makeLoggedOut();
                    }
                    if (mState.status !== 'ok') {
                      return makeLoading();
                    }
                  } else {
                    return makeLoggedOut();
                  }
                }
                if (document.readyState !== 'complete') {
                  return makeLoading();
                }
                if (host === 'doubao.com' || host.endsWith('.doubao.com')) {
                  const dbState = window.__maamDoubaoAuth || (window.__maamDoubaoAuth = { status: 'unknown', checkedAt: 0, inflight: false, name: '', avatar: '' });
                  const nowTs = Date.now();
                  if (!dbState.inflight && (!dbState.checkedAt || nowTs - dbState.checkedAt > 8000)) {
                    dbState.inflight = true;
                    const fetchFn = window.__maamOrigFetch || window.fetch;
                    fetchFn.call(window, 'https://www.doubao.com/passport/account/info/v2/?aid=1068172', {
                      credentials: 'include',
                      cache: 'no-store'
                    }).then(r => (r && r.ok ? r.json() : null)).then(j => {
                      dbState.checkedAt = Date.now();
                      const uid = j && j.data && j.data.user_id_str ? String(j.data.user_id_str).trim() : '';
                      if (j && j.message === 'success' && uid) {
                        dbState.status = 'ok';
                        dbState.name = String(j.data.screen_name || j.data.name || j.data.mobile || '').trim();
                        dbState.avatar = String(j.data.avatar_url || '').trim();
                      } else {
                        dbState.status = 'invalid';
                      }
                    }).catch(() => {
                      dbState.checkedAt = Date.now();
                    }).finally(() => {
                      dbState.inflight = false;
                    });
                  }
                  if (dbState.status === 'invalid') {
                    return makeLoggedOut();
                  }
                  if (dbState.status !== 'ok') {
                    return makeLoading();
                  }
                  return JSON.stringify({ auth: true, loggedOut: false, typed: dbState.name || typed, email: '', avatar: dbState.avatar || '', quotaText: '', quotaPct: null, quotaDetail: '' });
                }
                const bad = /^(support|privacy|help|legal|press|noreply|no-reply|info|security|contact|abuse|feedback|sales|terms)@/i;
                const re = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
                const candidates = [];
                if (window.__maamApiEmail) candidates.push(window.__maamApiEmail);
                document.querySelectorAll('[data-email],[aria-label*="@"],[title*="@"],a[href^="mailto:"]').forEach((el) => {
                  const raw = (el.getAttribute('data-email') || el.getAttribute('aria-label') || el.getAttribute('title') || el.getAttribute('href') || '').replace(/^mailto:/i, '');
                  const m = raw.match(re);
                  if (m) candidates.push(...m);
                });
                try {
                  for (let i = 0; i < localStorage.length; i++) {
                    const k = localStorage.key(i);
                    const val = k ? localStorage.getItem(k) : '';
                    if (val && val.includes('@') && val.length < 4000) {
                      const m = val.match(re);
                      if (m) candidates.push(...m);
                    }
                  }
                } catch (_) {}
                const textMatches = bodyText.match(re);
                if (textMatches) candidates.push(...textMatches);
                const extractAvatar = () => {
                  const list = document.querySelectorAll('[data-hatch-media-owner="avatar-layer"], [data-hatch-avatar-host] img, [data-hatch-avatar-host] video, [class*="hatch-avatar"] img, [class*="avatar" i] img');
                  for (const el of list) {
                    if (el.closest && el.closest('.landing-rebus-avatar-slot')) continue;
                    const r = el.getBoundingClientRect();
                    if (r.width < 16 || r.height < 16 || r.width > 520) continue;
                    try {
                      const sw = el.tagName === 'VIDEO' ? el.videoWidth : el.naturalWidth;
                      const sh = el.tagName === 'VIDEO' ? el.videoHeight : el.naturalHeight;
                      if (!sw || !sh) continue;
                      const c = document.createElement('canvas');
                      c.width = 72; c.height = 72;
                      const ctx = c.getContext('2d');
                      if (!ctx) continue;
                      const side = Math.min(sw, sh);
                      ctx.drawImage(el, (sw - side) / 2, (sh - side) / 2, side, side, 0, 0, 72, 72);
                      const px = ctx.getImageData(0, 0, 72, 72).data;
                      let vis = 0;
                      for (let i = 3; i < px.length; i += 64) { if (px[i] > 12 && ++vis >= 4) break; }
                      if (vis < 4) continue;
                      const d = c.toDataURL('image/webp', 0.85);
                      if (d && d.startsWith('data:image/')) return d;
                    } catch (_) {}
                  }
                  return '';
                };
                if ((host === 'cue.im' || host.endsWith('.cue.im') || host === 'manus.im' || host.endsWith('.manus.im')) && !window.__maamApiEmail && !window.__maamCueIdInflight) {
                  window.__maamCueIdInflight = true;
                  const fetchFn = window.__maamOrigFetch || window.fetch;
                  const mTok = (document.cookie || '').match(/(?:^|;\s*)(?:cue_session_id|session_id)=([^;]+)/);
                  const tok = mTok ? decodeURIComponent(mTok[1]).trim() : '';
                  Promise.resolve(tok ? fetchFn.call(window, 'https://api.manus.im/user.v1.UserService/UserInfo', {
                    method: 'POST',
                    credentials: 'include',
                    cache: 'no-store',
                    headers: {
                      'Content-Type': 'application/json',
                      'Connect-Protocol-Version': '1',
                      'x-product-name': 'manus-agents',
                      'x-client-type': 'web',
                      authorization: 'Bearer ' + tok
                    },
                    body: '{}'
                  }) : null).then(r => (r && r.ok ? r.json() : null)).then(j => {
                    if (j && typeof j.email === 'string' && j.email.includes('@')) {
                      window.__maamApiEmail = j.email.trim().toLowerCase();
                    }
                  }).catch(() => {}).finally(() => {
                    window.__maamCueIdInflight = false;
                  });
                }
                if ((host === 'muse.ai' || host.endsWith('.muse.ai')) && !window.__maamQuotaInflight && (!window.__maamQuotaFetchedAt || Date.now() - window.__maamQuotaFetchedAt > 90000)) {
                  const tpGlobal = globalThis.TURBOPACK;
                  if (tpGlobal && !Array.isArray(tpGlobal) && typeof tpGlobal.push === 'function') {
                    window.__maamQuotaInflight = true;
                    (async () => {
                      try {
                        if (!window.__maamTp) {
                          tpGlobal.push(['__maam_init__', 999999991, (ctx) => { window.__maamTp = ctx; }]);
                          tpGlobal.push(['__maam_run__', { otherChunks: [], runtimeModuleIds: [999999991] }]);
                        }
                        const tp = window.__maamTp;
                        if (!tp) return;
                        if (!window.__maamSubActionId && !window.__maamScriptsScanned) {
                          window.__maamScriptsScanned = true;
                          const fetchFn = window.__maamOrigFetch || window.fetch;
                          for (const sc of document.querySelectorAll('script[src*="/_next/static/"]')) {
                            if (!sc.src) continue;
                            try {
                              const txt = await fetchFn.call(window, sc.src, { cache: 'force-cache' }).then((r) => r.text());
                              const mPre = txt.match(/\.A\((\d+)\)\.then\(\(\{preloadHatchSettingsData\b/);
                              if (mPre) window.__maamPreloadModId = parseInt(mPre[1], 10);
                              const mAct = txt.match(/createServerReference\)\("([0-9a-f]{32,64})"[^)]*"fetchSubscriptionAction"\)/);
                              if (mAct) window.__maamSubActionId = mAct[1];
                            } catch (_) {}
                          }
                        }
                        if (window.__maamPreloadModId && !window.__maamSubActionId && typeof tp.A === 'function') {
                          const origPush = tpGlobal.push.bind(tpGlobal);
                          tpGlobal.push = (...items) => {
                            for (const ch of items) {
                              if (!Array.isArray(ch)) continue;
                              for (let i = 0; i < ch.length; i++) {
                                if (typeof ch[i] === 'function') {
                                  const src = String(ch[i]);
                                  const m = src.match(/createServerReference\)\("([0-9a-f]{32,64})"[^)]*"fetchSubscriptionAction"\)/);
                                  if (m) window.__maamSubActionId = m[1];
                                }
                              }
                            }
                            return origPush(...items);
                          };
                          await tp.A(window.__maamPreloadModId).catch(() => {});
                        }
                        let callServerFn = null;
                        if (tp.c && typeof tp.c.values === 'function') {
                          for (const m of tp.c.values()) {
                            if (m && m.exports && typeof m.exports.callServer === 'function') {
                              callServerFn = m.exports.callServer;
                              break;
                            }
                          }
                        }
                        const aid = window.__maamSubActionId || '40e0249eeae158685b6a8d0c3b203f53dd4f2c7d63';
                        if (callServerFn && aid && typeof window.__maamMapSub === 'function') {
                          const res = await callServerFn(aid, [{ includeAgreement: true }]);
                          const mapped = window.__maamMapSub(res);
                          if (mapped) {
                            window.__maamQuotaFetchedAt = Date.now();
                            if (typeof window.__maamSaveDetail === 'function') {
                              window.__maamSaveDetail(mapped);
                            } else {
                              window.__maamQuotaDetail = mapped;
                              try { localStorage.setItem('__maam_cached_quota_detail_v2__', JSON.stringify(mapped)); } catch (_) {}
                            }
                          }
                        }
                      } catch (_) {
                      } finally {
                        window.__maamQuotaInflight = false;
                      }
                    })();
                  }
                }
                if ((host === 'app.hark.com' || host.endsWith('.hark.com')) && typeof window.__maamRefreshHarkQuota === 'function') {
                  window.__maamRefreshHarkQuota(false);
                }
                let qText = isCustom ? '' : '正在同步额度…';
                let qPct = -1;
                let qDetailStr = '';
                let dObj = isCustom ? null : (window.__maamQuotaDetail || null);
                if (!isCustom && !dObj) {
                  try {
                    const cached = localStorage.getItem('__maam_cached_quota_detail_v2__');
                    if (cached) dObj = JSON.parse(cached);
                  } catch (_) {}
                }
                if ((!dObj || !dObj.planLabel) && host.endsWith('hark.com')) {
                  const mDaily = bodyText.match(/(?:已使用每日上限的\s*(\d+(?:\.\d+)?)\s*%|(\d+(?:\.\d+)?)\s*%\s*of\s*daily\s*limit\s*used)/i);
                  const mMonthly = bodyText.match(/(?:已使用每月上限的\s*(\d+(?:\.\d+)?)\s*%|(\d+(?:\.\d+)?)\s*%\s*of\s*monthly\s*limit\s*used)/i);
                  if (mDaily || mMonthly) {
                    const dPct = mDaily ? Math.max(0, Math.min(100, Math.round(parseFloat(mDaily[1] || mDaily[2])))) : null;
                    const mPct = mMonthly ? Math.max(0, Math.min(100, Math.round(parseFloat(mMonthly[1] || mMonthly[2])))) : null;
                    const mDailyReset = bodyText.match(/(?:每日重置|Daily reset)[\s:：·]*([^\n\r]{2,28})/i);
                    const mMonthlyReset = bodyText.match(/(?:每月重置|Monthly reset)[\s:：·]*([^\n\r]{2,28})/i);
                    const fmtDomReset = (m) => {
                      if (!m || !m[1]) return null;
                      const s = m[1].trim();
                      return s ? (s.endsWith('重置') ? s : (s + ' 重置')) : null;
                    };
                    dObj = dPct !== null
                      ? {
                          planLabel: '每日上限',
                          planValue: '已使用 ' + dPct + '%',
                          planSubtext: fmtDomReset(mDailyReset),
                          planUsedPercent: dPct,
                          extraLabel: mPct !== null ? '每月上限' : null,
                          extraValue: mPct !== null ? ('已使用 ' + mPct + '%') : null,
                          extraSubtext: mPct !== null ? fmtDomReset(mMonthlyReset) : null,
                          extraUsedPercent: mPct
                        }
                      : {
                          planLabel: '每月上限',
                          planValue: '已使用 ' + mPct + '%',
                          planSubtext: fmtDomReset(mMonthlyReset),
                          planUsedPercent: mPct,
                          extraLabel: null,
                          extraValue: null,
                          extraSubtext: null,
                          extraUsedPercent: null
                        };
                    if (typeof window.__maamSaveDetail === 'function') window.__maamSaveDetail(dObj);
                  }
                }
                if ((!dObj || !dObj.planLabel) && host.endsWith('hark.com')) {
                  const creditEls = document.querySelectorAll('[class*="credit" i], [class*="usage" i], [data-testid*="credit"], [data-testid*="usage"]');
                  for (const el of creditEls) {
                    const txt = (el.innerText || '').trim();
                    const m = txt.match(/(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/);
                    if (m) {
                      const cur = parseFloat(m[1]);
                      const max = parseFloat(m[2]);
                      if (max > 0) {
                        const pct = Math.max(0, Math.min(100, Math.round((cur / max) * 100)));
                        dObj = {
                          planLabel: 'Hark 用量',
                          planValue: '已使用 ' + pct + '%',
                          planSubtext: '当前 ' + cur + ' / ' + max,
                          planUsedPercent: pct,
                          extraLabel: null,
                          extraValue: null,
                          extraSubtext: null,
                          extraUsedPercent: null
                        };
                        if (typeof window.__maamSaveDetail === 'function') window.__maamSaveDetail(dObj);
                        break;
                      }
                    }
                  }
                }
                if (!isCustom && dObj && dObj.planLabel) {
                  window.__maamQuotaDetail = dObj;
                  qText = dObj.planValue || dObj.planLabel;
                  if (typeof dObj.planUsedPercent === 'number') qPct = Math.max(0, 100 - dObj.planUsedPercent);
                  qDetailStr = JSON.stringify(dObj);
                } else if (!isCustom) {
                  let qObj = window.__maamQuota || null;
                  if (!qObj) {
                    try {
                      const cachedQ = localStorage.getItem('__maam_cached_quota__');
                      if (cachedQ) qObj = JSON.parse(cachedQ);
                    } catch (_) {}
                  }
                  if (qObj && qObj.text) {
                    window.__maamQuota = qObj;
                    qText = qObj.text;
                    if (typeof qObj.pct === 'number') qPct = qObj.pct;
                  }
                }
                const av = extractAvatar();
                for (const c of candidates) {
                  const clean = c.toLowerCase();
                  if (!bad.test(clean) && !clean.endsWith('@example.com') && !clean.endsWith('@sentry.io')) {
                    return JSON.stringify({ auth: true, loggedOut: false, typed, email: clean, avatar: av, quotaText: qText, quotaPct: qPct, quotaDetail: qDetailStr });
                  }
                }
                return JSON.stringify({ auth: true, loggedOut: false, typed, email: '', avatar: av, quotaText: qText, quotaPct: qPct, quotaDetail: qDetailStr });
              } catch (_) {
                return JSON.stringify({ auth: false, loggedOut: false, typed: '', email: '' });
              }
            })()
        """
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)
        AccountSessionCoordinator.attachActivity(this)
        applyFlagSecurePref()
        buildNativeHierarchy()
        registerVpnGateNetworkCallback()
        WindowCompat.getInsetsController(window, window.decorView).apply {
            isAppearanceLightStatusBars = true
            isAppearanceLightNavigationBars = true
        }

        onBackPressedDispatcher.addCallback(
            this,
            object : OnBackPressedCallback(true) {
                override fun handleOnBackPressed() {
                    if (customView != null) {
                        hideFullscreenCustomView()
                        return
                    }
                    if (popupWebView != null) {
                        destroyPopupWebView()
                        return
                    }
                    returnToAccountList()
                }
            },
        )

        val resolvedSpec = if (savedInstanceState != null) {
            AccountSessionCoordinator.recoverSpecOnActivityRecreate()
        } else {
            AccountSessionCoordinator.currentActiveSpec()
        }

        if (resolvedSpec == null) {
            closingFromManager = true
            finish()
            return
        }

        bindSessionSpec(resolvedSpec)
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(Bundle())
    }

    private val vpnGateRecheck = object : Runnable {
        override fun run() {
            refreshVpnGateBlock() // bypass kedaluwarsa ditegakkan walau diam di chat
            uiHandler.postDelayed(this, 30_000L)
        }
    }

    override fun onResume() {
        super.onResume()
        applyFlagSecurePref()
        refreshVpnGateBlock()
        uiHandler.removeCallbacks(vpnGateRecheck)
        uiHandler.postDelayed(vpnGateRecheck, 30_000L)
        val proxyRaw = currentSpec?.proxyUrl?.trim().orEmpty()
        if (proxyRaw.isNotEmpty() && !proxyOverrideApplied && !sessionLoadPending) {
            applyAndroidProxyIfNeeded(
                proxyRaw,
                onReady = {
                    if (proxyBlockedMessage != null) {
                        proxyBlockedMessage = null
                        updateBlockOverlay()
                    }
                },
                onBlocked = { message ->
                    proxyBlockedMessage = message
                    mainWebView?.stopLoading()
                    popupWebView?.stopLoading()
                    updateBlockOverlay()
                },
            )
        }
        mainWebView?.onResume()
        popupWebView?.onResume()
        if (mainInputEnabled) currentSpec?.let(::startIdentityProbeLoop)
    }

    override fun onPause() {
        uiHandler.removeCallbacks(vpnGateRecheck)
        stopIdentityProbeLoop()
        mainWebView?.onPause()
        popupWebView?.onPause()
        super.onPause()
    }

    override fun onDestroy() {
        unregisterVpnGateNetworkCallback()
        val spec = currentSpec
        cancelDownloadBannerTimer()
        cancelPendingWebPermissionRequest()
        releaseSessionViews()
        clearAndroidProxyOverride()
        downloadExecutor.shutdownNow()
        AccountSessionCoordinator.detachActivity(this)
        if (!closingFromManager && isFinishing && spec != null) {
            AccountSessionCoordinator.emitActivityClosed(spec.switchSeq, spec.viewInstanceId)
        }
        super.onDestroy()
    }

    private fun dp(value: Int): Int {
        return TypedValue.applyDimension(
            TypedValue.COMPLEX_UNIT_DIP,
            value.toFloat(),
            resources.displayMetrics,
        ).toInt()
    }

    /** FLAG_SECURE mengikuti pref blokir screenshot (audit item 10). */
    fun applyFlagSecurePref() {
        try {
            if (NativeSecurityPrefs.flagSecure(this)) {
                window.addFlags(WindowManager.LayoutParams.FLAG_SECURE)
            } else {
                window.clearFlags(WindowManager.LayoutParams.FLAG_SECURE)
            }
        } catch (_: Throwable) {
            // Jendela belum siap: onResume menerapkannya lagi.
        }
    }

    /** Flag auto approve ke WebView akun hidup + scan sekali (toggle berubah). */
    fun applyAutoApprovePref() {
        val js = "window.__maamAutoApprove = ${NativeSecurityPrefs.autoApprove(this)};" +
            "window.__maamAutoApproveUnknown = ${NativeSecurityPrefs.autoApproveUnknown(this)};" +
            "if (window.__maamAutoApprove && typeof window.__maamScanAutoApprove === 'function') window.__maamScanAutoApprove();"
        for (wv in listOfNotNull(mainWebView, popupWebView)) {
            runCatching { wv.evaluateJavascript(js, null) }
        }
    }

    /**
     * Trim RAM dari pengelola (androidExtrasTrimRam): bersihkan cache +
     * riwayat WebView akun yang sedang hidup. Cookie/session, DOM storage,
     * dan data formulir SENGAJA tidak disentuh agar login tidak hilang.
     * Harus dipanggil dari UI thread. Mengembalikan true bila ada WebView
     * akun yang dibersihkan.
     */
    fun trimRamCache(): Boolean {
        if (isFinishing || isDestroyed) return false
        var cleared = false
        for (wv in listOfNotNull(mainWebView, popupWebView)) {
            runCatching {
                wv.clearCache(true)
                wv.clearHistory()
            }
            cleared = true
        }
        return cleared
    }

    private fun registerVpnGateNetworkCallback() {
        try {
            val cm = getSystemService(ConnectivityManager::class.java) ?: return
            val callback = object : ConnectivityManager.NetworkCallback() {
                override fun onAvailable(network: Network) {
                    uiHandler.post { refreshVpnGateBlock() }
                }
                override fun onLost(network: Network) {
                    uiHandler.post { refreshVpnGateBlock() }
                }
                override fun onCapabilitiesChanged(
                    network: Network,
                    capabilities: NetworkCapabilities,
                ) {
                    uiHandler.post { refreshVpnGateBlock() }
                }
            }
            cm.registerDefaultNetworkCallback(callback)
            networkCallback = callback
        } catch (_: Throwable) {
            // Tanpa callback: gerbang tetap dicek saat buka/resume/retry.
        }
    }

    private fun unregisterVpnGateNetworkCallback() {
        val callback = networkCallback ?: return
        networkCallback = null
        try {
            getSystemService(ConnectivityManager::class.java)
                ?.unregisterNetworkCallback(callback)
        } catch (_: Throwable) {
        }
    }

    /**
     * Gerbang wajib-VPN di activity akun native (audit item 4), bukan hanya
     * overlay pengelola. VPN putus di tengah chat: loading dihentikan,
     * WebView dinyatakan offline, layar ditutup overlay blokir.
     * Mengembalikan true bila gerbang terpenuhi.
     */
    private fun refreshVpnGateBlock(): Boolean {
        val satisfied = NativeSecurityPrefs.vpnGateSatisfied(this)
        val wasBlocked = vpnGateBlocked
        vpnGateBlocked = !satisfied
        if (vpnGateBlocked) {
            mainWebView?.stopLoading()
            popupWebView?.stopLoading()
            mainWebView?.setNetworkAvailable(false)
            popupWebView?.setNetworkAvailable(false)
        } else if (wasBlocked) {
            mainWebView?.setNetworkAvailable(true)
            popupWebView?.setNetworkAvailable(true)
            if (sessionLoadPending) {
                val spec = currentSpec
                val view = mainWebView
                if (spec != null && view != null) startSessionLoad(spec, view, pendingRestoredUrl)
            }
        }
        updateBlockOverlay()
        return satisfied
    }

    private fun updateBlockOverlay() {
        if (!::blockOverlayRoot.isInitialized) return
        val proxyMessage = proxyBlockedMessage
        when {
            proxyMessage != null -> {
                blockTitleView.text = AccountSessionLanguage.text(
                    "代理不可用，已阻止加载", "Proxy unavailable — loading blocked",
                    "Proxy tidak tersedia — pemuatan diblokir")
                blockMessageView.text = proxyMessage
            }
            vpnGateBlocked -> {
                blockTitleView.text = AccountSessionLanguage.text(
                    "请先开启 VPN", "Turn on your VPN first", "Nyalakan VPN dulu")
                blockMessageView.text = AccountSessionLanguage.text(
                    "此账号要求通过 VPN 运行。VPN 未连接时页面不会加载，避免真实 IP 暴露。",
                    "This account requires a VPN. The page will not load while the VPN is off, so your real IP is not exposed.",
                    "Akun ini wajib lewat VPN. Halaman tidak dimuat selama VPN mati agar IP asli tidak terekspos.")
            }
            else -> {
                blockOverlayRoot.visibility = View.GONE
                return
            }
        }
        blockRetryBtn.text = AccountSessionLanguage.text("重试", "Retry", "Coba lagi")
        blockCloseBtn.text = AccountSessionLanguage.text("返回账号列表", "Back to accounts", "Kembali ke daftar akun")
        loadingView.visibility = View.GONE
        blockOverlayRoot.visibility = View.VISIBLE
        blockOverlayRoot.bringToFront()
    }

    private fun retryBlockedLoad() {
        proxyBlockedMessage = null
        val wasGateBlocked = vpnGateBlocked
        if (!refreshVpnGateBlock()) return
        // refreshVpnGateBlock sudah memulai ulang muatan yang tertunda.
        if (wasGateBlocked && sessionLoadPending) return
        updateBlockOverlay()
        val spec = currentSpec ?: return
        val view = mainWebView ?: return
        if (sessionLoadPending) {
            startSessionLoad(spec, view, pendingRestoredUrl)
        } else if (!spec.proxyUrl.isNullOrBlank() && !proxyOverrideApplied) {
            applyAndroidProxyIfNeeded(
                spec.proxyUrl,
                onReady = { view.reload() },
                onBlocked = { message ->
                    proxyBlockedMessage = message
                    view.stopLoading()
                    updateBlockOverlay()
                },
            )
        }
    }

    /** Muat sesi hanya bila gerbang VPN + proxy lolos (fail-closed). */
    private fun startSessionLoad(
        spec: AndroidAccountSessionSpec,
        created: WebView,
        restoredUrl: String?,
    ) {
        if (!refreshVpnGateBlock()) return
        applyAndroidProxyIfNeeded(
            spec.proxyUrl,
            onReady = {
                if (isDestroyed || isFinishing || currentSpec !== spec) return@applyAndroidProxyIfNeeded
                if (!refreshVpnGateBlock()) return@applyAndroidProxyIfNeeded
                proxyBlockedMessage = null
                updateBlockOverlay()
                sessionLoadPending = false
                pendingRestoredUrl = null
                if (restoredUrl == null) {
                    created.loadUrl(spec.entryUrl)
                } else {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                        created.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false)
                    }
                    created.onResume()
                    // Halaman parkir tidak load ulang: evaluasi script
                    // timezone terbaru ke halaman yang sudah tampil (objek
                    // Date/Intl yang sudah terlanjur dibuat halaman tidak
                    // berubah, panggilan baru memakai zona baru), plus
                    // flag auto-approve terbaru.
                    spec.timezoneInitScript?.takeIf { it.isNotBlank() }?.let { tzScript ->
                        created.evaluateJavascript(tzScript, null)
                    }
                    applyAutoApprovePref()
                    committedAuthority = Uri.parse(restoredUrl).encodedAuthority
                    AccountSessionCoordinator.emitPageCommitVisible(spec, restoredUrl)
                }
            },
            onBlocked = { message ->
                if (currentSpec !== spec) return@applyAndroidProxyIfNeeded
                proxyBlockedMessage = message
                created.stopLoading()
                updateBlockOverlay()
            },
        )
    }

    private fun buildNativeHierarchy() {
        val root = FrameLayout(this).apply {
            setBackgroundColor(Color.parseColor("#F7F7F7"))
            layoutParams = ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT,
            )
        }

        val column = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            layoutParams = FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT,
            )
        }

        val topBar = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setBackgroundColor(Color.parseColor("#EDEDED"))
            setPadding(dp(10), dp(6), dp(12), dp(6))
            minimumHeight = dp(52)
            layoutParams = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT,
            )
        }

        backBtn = Button(this).apply {
            textSize = 13f
            isAllCaps = false
            setOnClickListener {
                if (popupWebView != null) {
                    destroyPopupWebView()
                } else {
                    returnToAccountList()
                }
            }
        }

        headerTitleView = TextView(this).apply {
            setTextColor(Color.parseColor("#191919"))
            textSize = 15f
            maxLines = 1
            ellipsize = TextUtils.TruncateAt.END
            setPadding(dp(10), 0, dp(10), 0)
            layoutParams = LinearLayout.LayoutParams(
                0,
                ViewGroup.LayoutParams.WRAP_CONTENT,
                1f,
            )
        }

        refreshBtn = Button(this).apply {
            textSize = 13f
            isAllCaps = false
            setOnClickListener {
                val target = popupWebView ?: mainWebView
                if (target != null) {
                    if (target.url.isNullOrBlank()) {
                        currentSpec?.let { target.loadUrl(it.entryUrl) }
                    } else {
                        target.reload()
                    }
                }
            }
        }

        topBar.addView(backBtn)
        topBar.addView(headerTitleView)
        topBar.addView(refreshBtn)

        val contentFrame = FrameLayout(this).apply {
            layoutParams = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                0,
                1f,
            )
        }

        loadingView = ProgressBar(this).apply {
            layoutParams = FrameLayout.LayoutParams(
                dp(36),
                dp(36),
                Gravity.CENTER,
            )
        }

        mainWebContainer = FrameLayout(this).apply {
            layoutParams = FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT,
            )
        }

        contentFrame.addView(loadingView)
        contentFrame.addView(mainWebContainer)
        column.addView(topBar)
        column.addView(contentFrame)

        popupOverlayRoot = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            visibility = View.GONE
            setBackgroundColor(Color.WHITE)
            layoutParams = FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT,
            )
        }

        val popupHeader = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setBackgroundColor(Color.parseColor("#F2F5FA"))
            setPadding(dp(12), dp(6), dp(10), dp(6))
            minimumHeight = dp(48)
            layoutParams = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT,
            )
        }

        popupDomainLabel = TextView(this).apply {
            text = ""
            setTextColor(Color.parseColor("#111827"))
            textSize = 13f
            maxLines = 1
            ellipsize = TextUtils.TruncateAt.END
            layoutParams = LinearLayout.LayoutParams(
                0,
                ViewGroup.LayoutParams.WRAP_CONTENT,
                1f,
            )
        }

        closePopupBtn = Button(this).apply {
            textSize = 12f
            isAllCaps = false
            setOnClickListener {
                destroyPopupWebView()
            }
        }

        popupHeader.addView(popupDomainLabel)
        popupHeader.addView(closePopupBtn)

        popupWebContainer = FrameLayout(this).apply {
            layoutParams = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                0,
                1f,
            )
        }

        popupOverlayRoot.addView(popupHeader)
        popupOverlayRoot.addView(popupWebContainer)

        downloadBannerRoot = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            visibility = View.GONE
            setPadding(dp(12), dp(8), dp(8), dp(8))
            elevation = dp(6).toFloat()
            background = GradientDrawable().apply {
                setColor(Color.WHITE)
                cornerRadius = dp(12).toFloat()
                setStroke(dp(1), Color.parseColor("#CBD5E1"))
            }
            layoutParams = FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT,
                Gravity.BOTTOM,
            ).apply {
                setMargins(dp(10), 0, dp(10), dp(10))
            }
        }

        downloadBannerText = TextView(this).apply {
            text = ""
            setTextColor(Color.parseColor("#111827"))
            textSize = 12.5f
            maxLines = 2
            ellipsize = TextUtils.TruncateAt.END
            layoutParams = LinearLayout.LayoutParams(
                0,
                ViewGroup.LayoutParams.WRAP_CONTENT,
                1f,
            )
        }

        downloadOpenBtn = Button(this).apply {
            textSize = 12f
            isAllCaps = false
            visibility = View.GONE
            minWidth = 0
            minimumWidth = 0
            setPadding(dp(8), dp(4), dp(8), dp(4))
            setOnClickListener { openLastDownloadedFile() }
        }

        downloadDirBtn = Button(this).apply {
            textSize = 12f
            isAllCaps = false
            visibility = View.GONE
            minWidth = 0
            minimumWidth = 0
            setPadding(dp(8), dp(4), dp(8), dp(4))
            setOnClickListener { openDownloadsFolder() }
        }

        downloadShareBtn = Button(this).apply {
            textSize = 12f
            isAllCaps = false
            visibility = View.GONE
            minWidth = 0
            minimumWidth = 0
            setPadding(dp(8), dp(4), dp(8), dp(4))
            setOnClickListener { shareLastDownloadedFile() }
        }

        downloadBrowserBtn = Button(this).apply {
            textSize = 12f
            isAllCaps = false
            visibility = View.GONE
            minWidth = 0
            minimumWidth = 0
            setPadding(dp(8), dp(4), dp(8), dp(4))
            setOnClickListener {
                val u = lastFailedDownloadUrl ?: return@setOnClickListener
                runCatching { startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(u))) }
            }
        }

        val closeBannerBtn = Button(this).apply {
            text = "✕"
            textSize = 12f
            isAllCaps = false
            minWidth = 0
            minimumWidth = 0
            setPadding(dp(6), dp(4), dp(6), dp(4))
            setOnClickListener { hideDownloadBanner() }
        }

        downloadBannerRoot.addView(downloadBannerText)
        downloadBannerRoot.addView(downloadOpenBtn)
        downloadBannerRoot.addView(downloadShareBtn)
        downloadBannerRoot.addView(downloadBrowserBtn)
        downloadBannerRoot.addView(downloadDirBtn)
        downloadBannerRoot.addView(closeBannerBtn)

        blockOverlayRoot = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            visibility = View.GONE
            setBackgroundColor(Color.parseColor("#111827"))
            setPadding(dp(28), dp(28), dp(28), dp(28))
            layoutParams = FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT,
            )
            isClickable = true
            isFocusable = true
        }
        blockTitleView = TextView(this).apply {
            setTextColor(Color.WHITE)
            textSize = 20f
            gravity = Gravity.CENTER
            setTypeface(typeface, android.graphics.Typeface.BOLD)
        }
        blockMessageView = TextView(this).apply {
            setTextColor(Color.parseColor("#D1D5DB"))
            textSize = 14f
            gravity = Gravity.CENTER
            setPadding(0, dp(12), 0, dp(20))
        }
        blockRetryBtn = Button(this).apply {
            textSize = 14f
            isAllCaps = false
            setOnClickListener { retryBlockedLoad() }
        }
        blockCloseBtn = Button(this).apply {
            textSize = 14f
            isAllCaps = false
            setOnClickListener { returnToAccountList() }
        }
        blockOverlayRoot.addView(blockTitleView)
        blockOverlayRoot.addView(blockMessageView)
        blockOverlayRoot.addView(blockRetryBtn)
        blockOverlayRoot.addView(blockCloseBtn)

        fullscreenContainer = FrameLayout(this).apply {
            visibility = View.GONE
            setBackgroundColor(Color.BLACK)
            layoutParams = FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT,
            )
        }

        root.addView(column)
        root.addView(popupOverlayRoot)
        root.addView(blockOverlayRoot)
        root.addView(downloadBannerRoot)
        root.addView(fullscreenContainer)
        ViewCompat.setOnApplyWindowInsetsListener(root) { _, insets ->
            val sysBars = insets.getInsets(
                WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()
            )
            val ime = insets.getInsets(WindowInsetsCompat.Type.ime())
            val bottomInset = maxOf(sysBars.bottom, ime.bottom)
            topBar.minimumHeight = dp(52) + sysBars.top
            topBar.setPadding(
                dp(10) + sysBars.left,
                dp(6) + sysBars.top,
                dp(12) + sysBars.right,
                dp(6),
            )
            popupHeader.minimumHeight = dp(48) + sysBars.top
            popupHeader.setPadding(
                dp(12) + sysBars.left,
                dp(6) + sysBars.top,
                dp(10) + sysBars.right,
                dp(6),
            )
            contentFrame.setPadding(sysBars.left, 0, sysBars.right, bottomInset)
            popupWebContainer.setPadding(sysBars.left, 0, sysBars.right, bottomInset)
            val lp = downloadBannerRoot.layoutParams as FrameLayout.LayoutParams
            lp.setMargins(sysBars.left + dp(10), 0, sysBars.right + dp(10), bottomInset + dp(10))
            downloadBannerRoot.layoutParams = lp
            WindowInsetsCompat.CONSUMED
        }
        setContentView(root)
        ViewCompat.requestApplyInsets(root)
    }

    @SuppressLint("SetJavaScriptEnabled", "ClickableViewAccessibility")
    fun bindSessionSpec(spec: AndroidAccountSessionSpec) {
        releaseSessionViews(keepPage = true)

        currentSpec = spec
        activeSessionGeneration.incrementAndGet()
        mainInputEnabled = false
        vpnGateBlocked = false
        proxyBlockedMessage = null
        sessionLoadPending = true
        pendingRestoredUrl = null
        applyFlagSecurePref()
        updateBlockOverlay()
        backBtn.text = AccountSessionLanguage.text("← 账号", "← Accounts", "← Akun")
        refreshBtn.text = AccountSessionLanguage.text("刷新", "Refresh", "Muat ulang")
        closePopupBtn.text = AccountSessionLanguage.text("关闭认证", "Close", "Tutup")
        downloadOpenBtn.text = AccountSessionLanguage.text("打开", "Open", "Buka")
        downloadDirBtn.text = AccountSessionLanguage.text("下载目录", "Downloads", "Unduhan")
        downloadShareBtn.text = AccountSessionLanguage.text("分享", "Share", "Bagikan")
        downloadBrowserBtn.text = AccountSessionLanguage.text("浏览器打开", "Open in browser", "Buka di browser")
        headerTitleView.text = AccountSessionLanguage.text("正在核验会话…", "Verifying session…", "Memverifikasi sesi…")
        loadingView.visibility = View.VISIBLE

        if (!WebViewFeature.isFeatureSupported(WebViewFeature.MULTI_PROFILE)) {
            AccountSessionCoordinator.emitSessionFailed(
                spec.switchSeq,
                spec.viewInstanceId,
                AccountSessionLanguage.text("设备系统 WebView 不支持 MULTI_PROFILE", "Device WebView does not support MULTI_PROFILE", "WebView perangkat tidak mendukung MULTI_PROFILE"),
            )
            closingFromManager = true
            finish()
            return
        }

        val cached = RecentAccountPages.take(this, spec)
        var wv: WebView? = cached
        try {
            val created = wv ?: WebView(MutableContextWrapper(applicationContext))
            wv = created
            if (cached == null) WebViewCompat.setProfile(created, spec.uuid)
            val actualProfile = WebViewCompat.getProfile(created).name
            if (actualProfile != spec.uuid) {
                created.destroy()
                AccountSessionCoordinator.emitSessionFailed(
                    spec.switchSeq,
                    spec.viewInstanceId,
                    AccountSessionLanguage.text("Android WebView Profile 核对不匹配，已阻止加载", "Android WebView profile mismatch; loading blocked", "Profil WebView Android tidak cocok; pemuatan diblokir"),
                )
                closingFromManager = true
                finish()
                return
            }

            (created.context as MutableContextWrapper).baseContext = this
            created.visibility = View.INVISIBLE
            created.isFocusable = false
            created.isFocusableInTouchMode = false
            created.setOnTouchListener { _, event ->
                if (mainInputEnabled) noteTapGesture(event)
                !mainInputEnabled
            }

            configureAccountWebView(
                wv = created,
                spec = spec,
                supportMultipleWindows = true,
                applyInitialSettings = cached == null,
                isPopup = false,
            )

            var mainLoadFailed = false
            created.webViewClient = object : WebViewClient() {
                override fun onPageStarted(view: WebView, url: String?, favicon: Bitmap?) {
                    if (view !== mainWebView || currentSpec !== spec) return
                    mainLoadFailed = false
                    committedAuthority = null
                    spec.timezoneInitScript?.takeIf { it.isNotBlank() }?.let { tzScript ->
                        view.evaluateJavascript(tzScript, null)
                    }
                    applyAutoApprovePref()
                }

                override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
                    if (view === mainWebView && currentSpec === spec && request.isForMainFrame) {
                        mainLoadFailed = true
                        committedAuthority = null
                    }
                }

                override fun onReceivedHttpError(view: WebView, request: WebResourceRequest, errorResponse: WebResourceResponse) {
                    if (view === mainWebView && currentSpec === spec && request.isForMainFrame) {
                        mainLoadFailed = true
                        committedAuthority = null
                    }
                }

                override fun shouldOverrideUrlLoading(
                    view: WebView,
                    request: WebResourceRequest,
                ): Boolean {
                    val scheme = request.url?.scheme?.lowercase() ?: ""
                    if (scheme !in setOf("http", "https", "about", "blob", "data")) {
                        return true
                    }
                    if (!request.isForMainFrame) {
                        return false
                    }
                    if (!ownsMainView(view, spec)) return true
                    val isRedirect = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) request.isRedirect else false
                    return decideMainFrameOverride(
                        view, spec, request.url, isRedirect,
                        isPopup = false, hasGesture = request.hasGesture(),
                    )
                }

                override fun onPageCommitVisible(view: WebView, url: String) {
                    if (!ownsMainView(view, spec)) return
                    val boundName = try {
                        WebViewCompat.getProfile(view).name
                    } catch (ignored: Throwable) {
                        ""
                    }
                    val uri = Uri.parse(url)
                    if (boundName != spec.uuid ||
                        !AccountSessionCoordinator.hostMatchesAllowed(uri, spec.allowedHosts)
                    ) {
                        AccountSessionCoordinator.emitSessionFailed(
                            spec.switchSeq,
                            spec.viewInstanceId,
                            AccountSessionLanguage.text("顶层页面来源或资料归属核验未通过，已回退管理页", "Page origin/profile verification failed; returned to manager", "Verifikasi asal halaman/profil gagal; kembali ke pengelola"),
                        )
                        closeAndFinishFromManager()
                        return
                    }

                    committedAuthority = if (mainLoadFailed) null else uri.encodedAuthority
                    AccountSessionCoordinator.emitPageCommitVisible(spec, url)
                }

                override fun onPageFinished(view: WebView, url: String?) {
                    if (!ownsMainView(view, spec)) return
                    view.evaluateJavascript(DOWNLOAD_HOOK_SCRIPT, null)
                    view.evaluateJavascript(AUTO_APPROVE_HOOK_SCRIPT, null)
                    applyAutoApprovePref()
                    val runnable = identityProbeRunnable
                    if (runnable != null && mainInputEnabled &&
                        lifecycle.currentState.isAtLeast(Lifecycle.State.RESUMED) &&
                        !probeAwaitingConfirm
                    ) {
                        uiHandler.removeCallbacks(runnable)
                        uiHandler.post(runnable)
                    }
                }

                override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
                    if (view === mainWebView && currentSpec === spec) {
                        AccountSessionCoordinator.emitSessionFailed(spec.switchSeq, spec.viewInstanceId, AccountSessionLanguage.text("账号页面已被系统回收，请重新打开", "Account page was reclaimed by the system; reopen it", "Halaman akun diambil alih sistem; buka lagi"))
                        closeAndFinishFromManager()
                    }
                    return true
                }
            }

            created.webChromeClient = object : WebChromeClient() {
                override fun onCreateWindow(
                    view: WebView,
                    isDialog: Boolean,
                    isUserGesture: Boolean,
                    resultMsg: Message?,
                ): Boolean {
                    if (!isUserGesture || resultMsg == null || popupWebView != null) {
                        return false
                    }
                    if (!ownsMainView(view, spec)) return false
                    return createBoundAuthPopup(spec, resultMsg)
                }

                override fun onPermissionRequest(request: PermissionRequest) {
                    uiHandler.post { handleWebPermissionRequest(request) }
                }

                override fun onPermissionRequestCanceled(request: PermissionRequest) {
                    if (pendingWebPermissionRequest === request) {
                        pendingWebPermissionRequest = null
                        pendingWebPermissionAllowedResources = null
                    }
                }

                override fun onShowCustomView(view: View?, callback: CustomViewCallback?) {
                    if (view == null) {
                        callback?.onCustomViewHidden()
                        return
                    }
                    hideFullscreenCustomView()
                    customView = view
                    customViewCallback = callback
                    fullscreenContainer.removeAllViews()
                    fullscreenContainer.addView(
                        view,
                        FrameLayout.LayoutParams(
                            ViewGroup.LayoutParams.MATCH_PARENT,
                            ViewGroup.LayoutParams.MATCH_PARENT,
                        ),
                    )
                    fullscreenContainer.visibility = View.VISIBLE
                }

                override fun onHideCustomView() {
                    hideFullscreenCustomView()
                }

                override fun onShowFileChooser(
                    webView: WebView,
                    filePathCallback: ValueCallback<Array<Uri>>,
                    fileChooserParams: FileChooserParams?,
                ): Boolean {
                    if (!ownsMainView(webView, spec)) {
                        filePathCallback.onReceiveValue(null)
                        return true
                    }
                    cancelPendingFileChooser()
                    pendingFilePathCallback = filePathCallback
                    val allowMultiple = fileChooserParams?.mode == FileChooserParams.MODE_OPEN_MULTIPLE
                    val primaryIntent = runCatching {
                        fileChooserParams?.createIntent()?.apply {
                            if (allowMultiple) putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true)
                        }
                    }.getOrNull()
                    if (primaryIntent != null && runCatching { fileChooserLauncher.launch(primaryIntent) }.isSuccess) {
                        return true
                    }
                    val fallbackIntent = Intent(Intent.ACTION_GET_CONTENT).apply {
                        addCategory(Intent.CATEGORY_OPENABLE)
                        type = "*/*"
                        if (allowMultiple) putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true)
                    }
                    if (runCatching { fileChooserLauncher.launch(fallbackIntent) }.isSuccess) {
                        return true
                    }
                    cancelPendingFileChooser()
                    return false
                }
            }

            mainWebView = created
            mainWebContainer.addView(
                created,
                FrameLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT,
                    ViewGroup.LayoutParams.MATCH_PARENT,
                ),
            )
            val restoredUrl = cached?.url
            pendingRestoredUrl = restoredUrl
            startSessionLoad(spec, created, restoredUrl)
        } catch (t: Throwable) {
            mainWebView = null
            mainWebContainer.removeAllViews()
            runCatching { wv?.destroy() }
            AccountSessionCoordinator.emitSessionFailed(
                spec.switchSeq,
                spec.viewInstanceId,
                AccountSessionLanguage.text("打开 Android WebView 会话失败: ${t.message ?: t.javaClass.simpleName}", "Failed to open Android WebView session: ${t.message ?: t.javaClass.simpleName}", "Gagal membuka sesi WebView Android: ${t.message ?: t.javaClass.simpleName}"),
            )
            closingFromManager = true
            finish()
            return
        }
    }

    private fun isSupportedAndroidProxyRule(rule: String): Boolean {
        if (rule.isEmpty() || rule.any { it.isWhitespace() } || rule.contains('@')) {
            return false
        }
        val lower = rule.lowercase()
        return lower.startsWith("http://") ||
            lower.startsWith("https://") ||
            lower.startsWith("socks://") ||
            lower.startsWith("socks4://") ||
            lower.startsWith("socks5://")
    }

    /**
     * Proxy akun di Android: FAIL-CLOSED (audit item 5). Bila proxy diminta
     * tapi tidak bisa diterapkan (WebView tanpa PROXY_OVERRIDE, format tidak
     * didukung seperti auth user:pass@, atau error), akun TIDAK dimuat direct
     * diam-diam — onBlocked dipanggil dan layar blokir ditampilkan.
     */
    private fun applyAndroidProxyIfNeeded(
        proxyUrl: String?,
        onReady: () -> Unit,
        onBlocked: (String) -> Unit,
    ) {
        val cleaned = proxyUrl?.trim()?.trimEnd('/').orEmpty()
        val executor = java.util.concurrent.Executor { r -> uiHandler.post(r) }
        if (cleaned.isEmpty()) {
            if (proxyOverrideApplied &&
                WebViewFeature.isFeatureSupported(WebViewFeature.PROXY_OVERRIDE)
            ) {
                proxyOverrideApplied = false
                try {
                    ProxyController.getInstance().clearProxyOverride(executor) { onReady() }
                } catch (_: Throwable) {
                    onReady()
                }
            } else {
                proxyOverrideApplied = false
                onReady()
            }
            return
        }
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.PROXY_OVERRIDE)) {
            onBlocked(AccountSessionLanguage.text(
                "此设备 WebView 不支持代理覆盖。为避免真实 IP 暴露，账号未直接加载。请更新 Android System WebView，或在账号设置中移除代理。",
                "This device's WebView does not support proxy override. The account was not loaded directly, to avoid exposing your real IP. Update Android System WebView or remove the account proxy.",
                "WebView perangkat ini tidak mendukung proxy override. Akun tidak dimuat langsung agar IP asli tidak terekspos. Perbarui Android System WebView atau hapus proxy akun."))
            return
        }
        if (!isSupportedAndroidProxyRule(cleaned)) {
            onBlocked(AccountSessionLanguage.text(
                "此代理格式不受 Android WebView 支持（例如带用户名密码的代理）。为避免真实 IP 暴露，账号未直接加载。请改用无认证的 http/socks 代理或 VPN。",
                "This proxy format is not supported by Android WebView (for example proxies with username/password). The account was not loaded directly, to avoid exposing your real IP. Use an unauthenticated http/socks proxy or a VPN.",
                "Format proxy ini tidak didukung WebView Android (misalnya proxy dengan username/password). Akun tidak dimuat langsung agar IP asli tidak terekspos. Pakai proxy http/socks tanpa autentikasi atau VPN."))
            return
        }
        try {
            val cfg = ProxyConfig.Builder()
                .addProxyRule(cleaned)
                .addBypassRule("localhost")
                .addBypassRule("127.0.0.1")
                .addBypassRule("[::1]")
                .addBypassRule("tauri.localhost")
                .addBypassRule("*.localhost")
                .build()
            proxyOverrideApplied = true
            ProxyController.getInstance().setProxyOverride(cfg, executor) { onReady() }
        } catch (t: Throwable) {
            proxyOverrideApplied = false
            onBlocked(AccountSessionLanguage.text(
                "应用代理失败（${t.message ?: t.javaClass.simpleName}）。为避免真实 IP 暴露，账号未直接加载。",
                "Failed to apply the proxy (${t.message ?: t.javaClass.simpleName}). The account was not loaded directly, to avoid exposing your real IP.",
                "Gagal menerapkan proxy (${t.message ?: t.javaClass.simpleName}). Akun tidak dimuat langsung agar IP asli tidak terekspos."))
        }
    }

    private fun clearAndroidProxyOverride() {
        if (!proxyOverrideApplied || !WebViewFeature.isFeatureSupported(WebViewFeature.PROXY_OVERRIDE)) {
            return
        }
        proxyOverrideApplied = false
        try {
            ProxyController.getInstance().clearProxyOverride({ it.run() }, {})
        } catch (_: Throwable) {
        }
    }

    private fun ownsMainView(view: WebView, spec: AndroidAccountSessionSpec) =
        view === mainWebView && currentSpec === spec &&
            AccountSessionCoordinator.isCurrent(spec.switchSeq, spec.viewInstanceId)

    @SuppressLint("SetJavaScriptEnabled", "ClickableViewAccessibility")
    private fun createBoundAuthPopup(
        spec: AndroidAccountSessionSpec,
        resultMsg: Message,
    ): Boolean {
        val popup = WebView(this)
        try {
            WebViewCompat.setProfile(popup, spec.uuid)
            if (WebViewCompat.getProfile(popup).name != spec.uuid) {
                popup.destroy()
                return false
            }
        } catch (ignored: Throwable) {
            popup.destroy()
            return false
        }

        popupInputEnabled = false
        popup.visibility = View.INVISIBLE
        popup.isFocusable = false
        popup.isFocusableInTouchMode = false
        popup.setOnTouchListener { _, event ->
            if (popupInputEnabled) noteTapGesture(event)
            !popupInputEnabled
        }

        configureAccountWebView(
            wv = popup,
            spec = spec,
            supportMultipleWindows = false,
            applyInitialSettings = true,
            isPopup = true,
        )

        popup.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(
                view: WebView,
                request: WebResourceRequest,
            ): Boolean {
                val scheme = request.url?.scheme?.lowercase() ?: ""
                if (scheme !in setOf("http", "https", "about", "blob", "data")) {
                    return true
                }
                if (!request.isForMainFrame) {
                    return false
                }
                if (view !== popupWebView || !AccountSessionCoordinator.isCurrent(spec.switchSeq, spec.viewInstanceId)) {
                    return true
                }
                val isRedirect = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) request.isRedirect else false
                return decideMainFrameOverride(
                    view, spec, request.url, isRedirect,
                    isPopup = true, hasGesture = request.hasGesture(),
                )
            }

            override fun onPageStarted(view: WebView, url: String?, favicon: Bitmap?) {
                if (view !== popupWebView || !AccountSessionCoordinator.isCurrent(spec.switchSeq, spec.viewInstanceId)) {
                    return
                }
                spec.timezoneInitScript?.takeIf { it.isNotBlank() }?.let { tzScript ->
                    view.evaluateJavascript(tzScript, null)
                }
            }

            override fun onPageCommitVisible(view: WebView, url: String) {
                if (view !== popupWebView || !AccountSessionCoordinator.isCurrent(spec.switchSeq, spec.viewInstanceId)) {
                    return
                }
                if (url == "about:blank") {
                    return
                }
                val boundName = try {
                    WebViewCompat.getProfile(view).name
                } catch (ignored: Throwable) {
                    ""
                }
                val uri = Uri.parse(url)
                if (boundName != spec.uuid ||
                    !AccountSessionCoordinator.hostMatchesAllowed(uri, spec.allowedHosts)
                ) {
                    destroyPopupWebView()
                    return
                }
                val host = uri.host ?: ""
                popupDomainLabel.text = AccountSessionLanguage.text("认证域名 · $host", "Sign-in domain · $host", "Domain masuk · $host")
                popupOverlayRoot.visibility = View.VISIBLE
                view.visibility = View.VISIBLE
                view.isFocusable = true
                view.isFocusableInTouchMode = true
                popupInputEnabled = true
            }

            override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
                if (view === popupWebView) destroyPopupWebView()
                return true
            }
        }

        popup.webChromeClient = object : WebChromeClient() {
            override fun onCloseWindow(window: WebView?) {
                if (window === popupWebView) destroyPopupWebView()
            }

            override fun onPermissionRequest(request: PermissionRequest) {
                uiHandler.post { handleWebPermissionRequest(request) }
            }

            override fun onPermissionRequestCanceled(request: PermissionRequest) {
                if (pendingWebPermissionRequest === request) {
                    pendingWebPermissionRequest = null
                    pendingWebPermissionAllowedResources = null
                }
            }
        }

        popupWebView = popup
        popupGestureUntilMs = System.currentTimeMillis() + 5_000L
        popupDomainLabel.text = ""
        popupOverlayRoot.visibility = View.GONE
        popupWebContainer.removeAllViews()
        popupWebContainer.addView(
            popup,
            FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT,
            ),
        )

        val transport = resultMsg.obj as? WebView.WebViewTransport ?: run {
            destroyPopupWebView()
            return false
        }
        transport.webView = popup
        resultMsg.sendToTarget()
        return true
    }

    fun revealCommittedSession(switchSeq: Long, viewInstanceId: Long, title: String) {
        val spec = currentSpec ?: return
        if (spec.switchSeq != switchSeq || spec.viewInstanceId != viewInstanceId) {
            return
        }
        val wv = mainWebView ?: return
        headerTitleView.text = title
        loadingView.visibility = View.GONE
        wv.visibility = View.VISIBLE
        wv.isFocusable = true
        wv.isFocusableInTouchMode = true
        mainInputEnabled = true
        if (lifecycle.currentState.isAtLeast(Lifecycle.State.RESUMED)) startIdentityProbeLoop(spec)
    }

    private fun stopIdentityProbeLoop() {
        identityProbeRunnable?.let { uiHandler.removeCallbacks(it) }
        identityProbeRunnable = null
        probeAwaitingConfirm = false
    }

    private data class ProbeData(
        val auth: Boolean,
        val loggedOut: Boolean,
        val typed: String,
        val email: String,
        val avatar: String,
        val quotaText: String,
        val quotaPct: Int?,
        val quotaDetailJson: String,
    )

    private fun buildProbeScript(spec: AndroidAccountSessionSpec): String {
        val isCustom = spec.providerId != "muse" && spec.providerId != "hark"
        if (!isCustom) return IDENTITY_PROBE_SCRIPT
        val customHost = runCatching { Uri.parse(spec.entryUrl).host?.lowercase().orEmpty() }.getOrDefault("")
        return "window.__maamIsCustom = true; window.__maamCustomHost = ${JSONObject.quote(customHost)};\n$IDENTITY_PROBE_SCRIPT"
    }

    private fun startIdentityProbeLoop(spec: AndroidAccountSessionSpec) {
        stopIdentityProbeLoop()
        val probeScript = buildProbeScript(spec)
        var consecutiveLoggedOut = 0
        var loggedOutReported = false
        val task = object : Runnable {
            override fun run() {
                if (!AccountSessionCoordinator.isCurrent(spec.switchSeq, spec.viewInstanceId)) {
                    stopIdentityProbeLoop()
                    return
                }
                val popup = popupWebView
                popup?.evaluateJavascript(probeScript) { raw ->
                    if (identityProbeRunnable !== this || popup !== popupWebView ||
                        !AccountSessionCoordinator.isCurrent(spec.switchSeq, spec.viewInstanceId)) return@evaluateJavascript
                    parseProbeOutput(raw)?.let { parsed ->
                        if (parsed.typed.isNotEmpty()) {
                            capturedIdentityHint = parsed.typed
                        }
                    }
                }
                mainWebView?.evaluateJavascript(probeScript) { raw ->
                    if (identityProbeRunnable !== this ||
                        !AccountSessionCoordinator.isCurrent(spec.switchSeq, spec.viewInstanceId)) return@evaluateJavascript
                    val parsed = parseProbeOutput(raw)
                    if (parsed != null) {
                        if (parsed.typed.isNotEmpty()) {
                            capturedIdentityHint = parsed.typed
                        }
                        if (parsed.auth) {
                            consecutiveLoggedOut = 0
                            probeAwaitingConfirm = false
                            loggedOutReported = false
                            val resolved = parsed.email.ifEmpty { capturedIdentityHint.orEmpty() }
                            AccountSessionCoordinator.emitIdentityDetected(
                                spec,
                                resolved,
                                parsed.avatar.ifEmpty { null },
                                parsed.quotaText.ifEmpty { null },
                                parsed.quotaPct,
                                parsed.quotaDetailJson.ifEmpty { null },
                            )
                        } else if (parsed.loggedOut) {
                            consecutiveLoggedOut += 1
                            if (consecutiveLoggedOut == 1) {
                                probeAwaitingConfirm = true
                                uiHandler.removeCallbacks(this)
                                uiHandler.postDelayed(this, 350L)
                            } else if (consecutiveLoggedOut >= 2 && !loggedOutReported) {
                                probeAwaitingConfirm = false
                                loggedOutReported = true
                                AccountSessionCoordinator.emitSessionLoggedOut(spec)
                            } else {
                                probeAwaitingConfirm = false
                            }
                        } else {
                            consecutiveLoggedOut = 0
                            probeAwaitingConfirm = false
                        }
                    }
                }
                uiHandler.postDelayed(this, 4500L)
            }
        }
        identityProbeRunnable = task
        uiHandler.postDelayed(task, 250L)
    }

    private fun parseProbeOutput(raw: String?): ProbeData? {
        if (raw.isNullOrBlank() || raw == "null") return null
        return try {
            val decoded = org.json.JSONTokener(raw).nextValue() as? String ?: return null
            val obj = JSONObject(decoded)
            val pctRaw = obj.optInt("quotaPct", -1)
            ProbeData(
                auth = obj.optBoolean("auth", false),
                loggedOut = obj.optBoolean("loggedOut", false),
                typed = obj.optString("typed", ""),
                email = obj.optString("email", ""),
                avatar = obj.optString("avatar", ""),
                quotaText = obj.optString("quotaText", ""),
                quotaPct = if (pctRaw in 0..100) pctRaw else null,
                quotaDetailJson = obj.optString("quotaDetail", ""),
            )
        } catch (ignored: Throwable) {
            null
        }
    }

    fun closeAndFinishFromManager(keepPage: Boolean = false) {
        closingFromManager = true
        clearAndroidProxyOverride()
        releaseSessionViews(keepPage)
        if (!isFinishing) {
            finish()
        }
    }

    private fun returnToAccountList() {
        val spec = currentSpec
        closingFromManager = true
        clearAndroidProxyOverride()
        releaseSessionViews(keepPage = true)
        if (spec != null) {
            AccountSessionCoordinator.emitActivityClosed(spec.switchSeq, spec.viewInstanceId)
        }
        finish()
    }

    private fun cancelPendingFileChooser() {
        pendingFilePathCallback?.onReceiveValue(null)
        pendingFilePathCallback = null
    }

    private fun cancelPendingWebPermissionRequest() {
        pendingWebPermissionRequest?.let { req ->
            runCatching { req.deny() }
        }
        pendingWebPermissionRequest = null
        pendingWebPermissionAllowedResources = null
    }

    private fun hideFullscreenCustomView() {
        val view = customView ?: return
        val cb = customViewCallback
        customView = null
        customViewCallback = null
        fullscreenContainer.removeView(view)
        fullscreenContainer.visibility = View.GONE
        runCatching { cb?.onCustomViewHidden() }
    }

    private fun destroyPopupWebView() {
        val popup = popupWebView
        popupWebView = null
        popupInputEnabled = false
        popupOverlayRoot.visibility = View.GONE
        popupDomainLabel.text = ""
        popupWebContainer.removeAllViews()
        popup?.setDownloadListener(null)
        popup?.removeJavascriptInterface(ANDROID_DOWNLOAD_BRIDGE_NAME)
        popup?.destroy()
    }

    private fun releaseSessionViews(keepPage: Boolean = false) {
        val spec = currentSpec
        val view = mainWebView
        val retain = keepPage && mainInputEnabled && popupWebView == null && committedAuthority != null &&
            view?.url?.let(Uri::parse)?.encodedAuthority == committedAuthority
        activeSessionGeneration.incrementAndGet()
        cancelAllBlobTransfers()
        mainWebView = null
        currentSpec = null
        committedAuthority = null
        sessionLoadPending = false
        pendingRestoredUrl = null
        vpnGateBlocked = false
        proxyBlockedMessage = null
        if (::blockOverlayRoot.isInitialized) blockOverlayRoot.visibility = View.GONE
        stopIdentityProbeLoop()
        cancelPendingFileChooser()
        cancelPendingWebPermissionRequest()
        hideFullscreenCustomView()
        capturedIdentityHint = null
        mainInputEnabled = false
        destroyPopupWebView()
        mainWebContainer.removeAllViews()
        if (view == null) return
        view.setDownloadListener(null)
        view.removeJavascriptInterface(ANDROID_DOWNLOAD_BRIDGE_NAME)
        if (retain && spec != null) {
            view.visibility = View.INVISIBLE
            view.onPause() // 0.7.10: media parkir jangan pegang audio focus
            view.clearFocus()
            view.setOnTouchListener(null)
            view.webChromeClient = null
            RecentAccountPages.park(view, spec)
        } else {
            view.destroy()
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun configureAccountWebView(
        wv: WebView,
        spec: AndroidAccountSessionSpec,
        supportMultipleWindows: Boolean,
        applyInitialSettings: Boolean,
        isPopup: Boolean,
    ) {
        runCatching {
            val cm = WebViewCompat.getProfile(wv).cookieManager
            cm.setAcceptCookie(true)
            cm.setAcceptThirdPartyCookies(wv, true)
        }
        // Selalu terapkan (termasuk WebView parkir lama): jangan autoplay.
        wv.settings.mediaPlaybackRequiresUserGesture = true
        if (applyInitialSettings) {
            wv.settings.apply {
                javaScriptEnabled = true
                domStorageEnabled = true
                databaseEnabled = true
                setSupportMultipleWindows(supportMultipleWindows)
                javaScriptCanOpenWindowsAutomatically = false
                allowFileAccess = false
                allowContentAccess = false
                mediaPlaybackRequiresUserGesture = true // 0.7.10: autoplay media merebut audio focus & men-duck musik lain
                useWideViewPort = true
                loadWithOverviewMode = true
                mixedContentMode = WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE
                val cleanUa = sanitizeAndroidUserAgent(userAgentString)
                if (cleanUa != userAgentString) {
                    userAgentString = cleanUa
                }
            }
            if (WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) {
                runCatching {
                    WebViewCompat.addDocumentStartJavaScript(
                        wv,
                        QUOTA_HOOK_INIT_SCRIPT,
                        setOf(
                            "https://muse.ai",
                            "https://*.muse.ai",
                            "https://app.hark.com",
                            "https://*.hark.com",
                            "https://cue.im",
                            "https://*.cue.im",
                            "https://manus.im",
                            "https://*.manus.im",
                        ),
                    )
                }
            }
            if (WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) {
                // Hook unduhan + auto approve untuk SEMUA host akun.
                runCatching { WebViewCompat.addDocumentStartJavaScript(wv, DOWNLOAD_HOOK_SCRIPT, setOf("*")) }
                runCatching { WebViewCompat.addDocumentStartJavaScript(wv, AUTO_APPROVE_HOOK_SCRIPT, setOf("*")) }
            }
        }
        // Timezone document-start didaftarkan ulang di SETIAP pemakaian,
        // termasuk WebView parkir yang dipakai lagi (applyInitialSettings
        // false): script lama dicabut dulu agar tidak menumpuk/basi, dan
        // script kosong (timezone dimatikan) mencabut yang lama.
        if (WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) {
            runCatching {
                timezoneScriptHandlers.remove(wv)?.remove()
                spec.timezoneInitScript?.takeIf { it.isNotBlank() }?.let { tzScript ->
                    timezoneScriptHandlers[wv] = WebViewCompat.addDocumentStartJavaScript(
                        wv,
                        tzScript,
                        setOf("*"),
                    )
                }
            }
        }
        applyWebViewTheme(wv, spec)
        wv.addJavascriptInterface(blobBridge, ANDROID_DOWNLOAD_BRIDGE_NAME)
        wv.setDownloadListener(DownloadListener { url, userAgent, contentDisposition, mimeType, _ ->
            handleDownloadRequest(wv, spec, url, userAgent, contentDisposition, mimeType, isPopup)
        })
    }

    private fun handleWebPermissionRequest(request: PermissionRequest) {
        val spec = currentSpec
        if (spec == null || isFinishing || isDestroyed) {
            runCatching { request.deny() }
            return
        }
        val originTrusted = AccountSessionCoordinator.hostMatchesAllowed(request.origin, spec.allowedHosts)
        val requested = request.resources ?: emptyArray()
        val targetResources = ArrayList<String>()
        for (res in requested) {
            when (res) {
                PermissionRequest.RESOURCE_PROTECTED_MEDIA_ID -> targetResources.add(res)
                PermissionRequest.RESOURCE_AUDIO_CAPTURE,
                PermissionRequest.RESOURCE_VIDEO_CAPTURE -> {
                    if (originTrusted) targetResources.add(res)
                }
            }
        }
        if (targetResources.isEmpty()) {
            runCatching { request.deny() }
            return
        }
        val missingPerms = ArrayList<String>()
        if (PermissionRequest.RESOURCE_AUDIO_CAPTURE in targetResources &&
            ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED
        ) {
            missingPerms.add(Manifest.permission.RECORD_AUDIO)
        }
        if (PermissionRequest.RESOURCE_VIDEO_CAPTURE in targetResources &&
            ContextCompat.checkSelfPermission(this, Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED
        ) {
            missingPerms.add(Manifest.permission.CAMERA)
        }
        if (missingPerms.isEmpty()) {
            runCatching { request.grant(targetResources.toTypedArray()) }
                .onFailure { runCatching { request.deny() } }
            return
        }
        cancelPendingWebPermissionRequest()
        pendingWebPermissionRequest = request
        pendingWebPermissionAllowedResources = targetResources.toTypedArray()
        mediaPermissionLauncher.launch(missingPerms.toTypedArray())
    }

    private fun decideMainFrameOverride(
        view: WebView,
        spec: AndroidAccountSessionSpec,
        uri: Uri,
        isRedirect: Boolean,
        isPopup: Boolean,
        hasGesture: Boolean,
    ): Boolean {
        val raw = uri.toString()
        if (isPopup && raw == "about:blank") {
            return false
        }
        if (raw == "about:srcdoc") {
            return false
        }
        if (raw.startsWith("blob:https://", ignoreCase = true)) {
            val innerUri = runCatching { Uri.parse(raw.substring(5)) }.getOrNull()
            val allowed = AccountSessionCoordinator.hostMatchesAllowed(innerUri, spec.allowedHosts)
            if (!allowed && isPopup) destroyPopupWebView()
            return !allowed
        }
        if (AccountSessionCoordinator.isGoogleOAuthHost(uri) && !spec.allowedHosts.any { it == "*" }) {
            if (isPopup) destroyPopupWebView()
            AccountSessionCoordinator.emitExternalAuthUnavailable(
                spec.switchSeq,
                spec.viewInstanceId,
                AccountSessionLanguage.text("Google OAuth 按政策需使用系统浏览器，请使用邮箱/手机号登录，或在账号设置中通过「导入 Cookie」载入登录态", "Google OAuth requires the system browser; sign in with email/phone or import cookies in account settings", "OAuth Google memerlukan browser sistem; masuk dengan email/nomor HP atau impor cookie di pengaturan akun"),
                raw,
            )
            return true
        }
        if (shouldInterceptUrlAsDownload(uri, isRedirect)) {
            handleDownloadRequest(
                view = view,
                spec = spec,
                url = raw,
                userAgent = view.settings.userAgentString,
                contentDisposition = null,
                mimeType = null,
                isPopup = isPopup,
            )
            return true
        }
        val allowed = AccountSessionCoordinator.hostMatchesAllowed(uri, spec.allowedHosts)
        if (allowed) return false
        if (isPopup) {
            destroyPopupWebView()
        }
        // Host asing: jangan dimuat di WebView akun (profil/cookie akun tidak
        // boleh ikut), tapi klik link eksternal pengguna dibuka di browser
        // sistem. Syarat ketat agar login/OAuth/unduhan tidak pecah:
        // - unduhan & Google OAuth sudah ditangani di atas;
        // - bukan redirect server (rantai OAuth/IdP bisa bounce lewat host
        //   asing lalu kembali; membuka browser memutus sesi profil);
        // - ada gestur pengguna (script/meta-refresh tidak bisa memaksa
        //   browser terbuka); popup mewarisi gestur pembukanya sebentar;
        // - bukan URL mirip auth/challenge.
        // Di luar itu perilaku lama: navigasi diblokir, halaman akun tetap.
        val scheme = uri.scheme?.lowercase().orEmpty()
        val userInitiated = hasGesture ||
            (isPopup && System.currentTimeMillis() <= popupGestureUntilMs)
        if (!isRedirect && userInitiated &&
            (scheme == "https" || scheme == "http") && !isAuthLikeUrl(uri)
        ) {
            openExternalBrowser(uri)
        }
        return true
    }

    private fun openExternalBrowser(uri: Uri) {
        val intent = Intent(Intent.ACTION_VIEW, uri).apply {
            addCategory(Intent.CATEGORY_BROWSABLE)
        }
        runCatching { startActivity(intent) }.onFailure {
            showDownloadStatus(
                AccountSessionLanguage.text(
                    "没有可打开此链接的浏览器",
                    "No browser can open this link",
                    "Tidak ada browser yang bisa membuka tautan ini",
                ),
                canOpen = false, showDir = false, isError = true, autoHide = true,
            )
        }
    }

    private fun handleDownloadRequest(
        view: WebView,
        spec: AndroidAccountSessionSpec,
        url: String?,
        userAgent: String?,
        contentDisposition: String?,
        mimeType: String?,
        isPopup: Boolean,
        suggestedName: String? = null,
    ) {
        if (url.isNullOrBlank()) return
        if (currentSpec !== spec || !AccountSessionCoordinator.isCurrent(spec.switchSeq, spec.viewInstanceId)) {
            return
        }
        if (vpnGateBlocked || proxyBlockedMessage != null) return
        val gen = activeSessionGeneration.get()
        if (isPopup && popupOverlayRoot.visibility != View.VISIBLE && !url.startsWith("blob:", ignoreCase = true)) {
            destroyPopupWebView()
        }
        when {
            url.startsWith("blob:", ignoreCase = true) -> {
                val defaultName = sanitizeDownloadFilename(
                    suggestedName?.takeIf { it.isNotBlank() } ?: parseContentDispositionFilename(contentDisposition),
                    mimeType,
                )
                startBlobDownload(view, gen, url, defaultName, mimeType, isPopup)
            }
            url.startsWith("data:", ignoreCase = true) -> {
                startDataDownload(gen, url, contentDisposition, mimeType, suggestedName)
            }
            url.startsWith("https://", ignoreCase = true) || url.startsWith("http://", ignoreCase = true) -> {
                val guessed = suggestedName?.takeIf { it.isNotBlank() }
                    ?: parseContentDispositionFilename(contentDisposition)
                    ?: runCatching { URLUtil.guessFileName(url, contentDisposition, mimeType) }.getOrNull()
                val initialName = sanitizeDownloadFilename(guessed, mimeType)
                val profileCookies = runCatching {
                    WebViewCompat.getProfile(view).cookieManager
                }.getOrNull()
                val refererUrl = view.url
                val effectiveUa = userAgent?.takeIf { it.isNotBlank() } ?: view.settings.userAgentString
                startHttpDownload(
                    sessionGen = gen,
                    spec = spec,
                    rawUrl = url,
                    initialName = initialName,
                    declaredMime = mimeType,
                    userAgent = effectiveUa,
                    refererUrl = refererUrl,
                    profileCookieManager = profileCookies,
                )
            }
            else -> {
                showDownloadStatus(
                    AccountSessionLanguage.text("暂不支持此下载链接协议", "Unsupported download link protocol", "Protokol tautan unduhan tidak didukung"),
                    canOpen = false, showDir = false, isError = true, autoHide = true,
                )
            }
        }
    }

    private fun resolveJavaNetProxy(proxyUrl: String?): Proxy? {
        val cleaned = proxyUrl?.trim().orEmpty()
        if (cleaned.isEmpty()) return null
        return runCatching {
            val u = Uri.parse(cleaned)
            val scheme = u.scheme?.lowercase().orEmpty()
            val host = u.host?.takeIf { it.isNotBlank() } ?: return@runCatching null
            val port = if (u.port > 0) u.port else return@runCatching null
            when (scheme) {
                "http", "https" -> Proxy(Proxy.Type.HTTP, InetSocketAddress(host, port))
                "socks", "socks4", "socks5" -> Proxy(Proxy.Type.SOCKS, InetSocketAddress(host, port))
                else -> null
            }
        }.getOrNull()
    }

    private fun startHttpDownload(
        sessionGen: Long,
        spec: AndroidAccountSessionSpec,
        rawUrl: String,
        initialName: String,
        declaredMime: String?,
        userAgent: String,
        refererUrl: String?,
        profileCookieManager: android.webkit.CookieManager?,
    ) {
        val downloadProxy = resolveJavaNetProxy(spec.proxyUrl)
        if (!spec.proxyUrl.isNullOrBlank() && downloadProxy == null) {
            // Proxy diminta tapi tidak bisa dipakai unduhan native: jangan
            // unduh direct diam-diam (IP asli terekspos).
            onDownloadFailed(sessionGen, AccountSessionLanguage.text(
                "代理无法用于下载，已阻止直接下载",
                "Proxy cannot be used for downloads; direct download blocked",
                "Proxy tidak bisa dipakai untuk unduhan; unduhan langsung diblokir"))
            return
        }
        showDownloadStatus(
            AccountSessionLanguage.text("正在下载：$initialName…", "Downloading $initialName…", "Mengunduh $initialName…"),
            canOpen = false, showDir = false, isError = false, autoHide = false,
        )
        downloadExecutor.execute {
            var conn: HttpURLConnection? = null
            try {
                val initialParsed = URL(rawUrl)
                var currentUrl = initialParsed
                var activeConn: HttpURLConnection? = null
                // 0.7.13: cookie Set-Cookie dari redirect dibawa ke hop
                // berikutnya (URL media bertanda tangan sering bounce
                // muse.ai -> CDN dengan cookie sesi di tengah).
                val redirectCookies = LinkedHashMap<String, RedirectCookie>()
                for (hop in 0 until 10) {
                    val scheme = currentUrl.protocol.lowercase()
                    if (scheme != "https" && scheme != "http") {
                        throw IllegalArgumentException(AccountSessionLanguage.text("不支持的下载地址协议", "Unsupported download URL protocol", "Protokol URL unduhan tidak didukung"))
                    }
                    val rawConn = if (downloadProxy != null) {
                        currentUrl.openConnection(downloadProxy)
                    } else {
                        currentUrl.openConnection()
                    }
                    val c = (rawConn as HttpURLConnection).apply {
                        connectTimeout = 20_000
                        readTimeout = 60_000
                        instanceFollowRedirects = false
                        if (userAgent.isNotEmpty()) setRequestProperty("User-Agent", userAgent)
                        setRequestProperty("Accept", "*/*")
                        if (isSameSiteOrAllowedHost(initialParsed.host, currentUrl.host, spec.allowedHosts)) {
                            val profileCookie = profileCookieManager?.getCookie(currentUrl.toString())
                                ?.takeIf { it.isNotEmpty() }
                            // Jar redirect hanya dikirim ke domain/path
                            // cookie itu sendiri (hostOnly tanpa Domain=,
                            // subdomain hanya bila Domain= eksplisit),
                            // cookie Secure hanya ke https.
                            val reqHost = currentUrl.host.lowercase()
                            val reqPath = currentUrl.path?.ifEmpty { "/" } ?: "/"
                            val jarCookie = redirectCookies.values
                                .filter { ck ->
                                    val domainOk = if (ck.hostOnly) reqHost == ck.domain
                                        else reqHost == ck.domain || reqHost.endsWith("." + ck.domain)
                                    domainOk && reqPath.startsWith(ck.path) &&
                                        (!ck.secure || scheme == "https")
                                }
                                .joinToString("; ") { it.name + "=" + it.value }
                                .takeIf { it.isNotEmpty() }
                            val merged = listOfNotNull(profileCookie, jarCookie)
                                .joinToString("; ").takeIf { it.isNotEmpty() }
                            if (merged != null) setRequestProperty("Cookie", merged)
                            if (!refererUrl.isNullOrBlank() &&
                                isSameSiteOrAllowedHost(initialParsed.host, Uri.parse(refererUrl).host, spec.allowedHosts)
                            ) {
                                setRequestProperty("Referer", refererUrl)
                            }
                        }
                    }
                    val code = c.responseCode
                    if (code == HttpURLConnection.HTTP_MOVED_PERM ||
                        code == HttpURLConnection.HTTP_MOVED_TEMP ||
                        code == HttpURLConnection.HTTP_SEE_OTHER ||
                        code == 307 ||
                        code == 308
                    ) {
                        val loc = c.getHeaderField("Location")
                        runCatching {
                            val setterHost = currentUrl.host.lowercase()
                            c.headerFields.entries
                                .filter { it.key?.equals("Set-Cookie", true) == true }
                                .flatMap { it.value }
                                .forEach { rawCookie ->
                                val parts = rawCookie.split(';')
                                val pair = parts.firstOrNull()?.trim().orEmpty()
                                val eq = pair.indexOf('=')
                                if (eq <= 0) return@forEach
                                val name = pair.substring(0, eq).trim()
                                val value = pair.substring(eq + 1).trim()
                                var domain = setterHost
                                var hostOnly = true
                                var path = currentUrl.path
                                    ?.substringBeforeLast('/', "")?.ifEmpty { "/" } ?: "/"
                                var secure = false
                                var delete = false
                                for (attr in parts.drop(1)) {
                                    val a = attr.trim()
                                    val aEq = a.indexOf('=')
                                    val aName = (if (aEq > 0) a.substring(0, aEq) else a)
                                        .trim().lowercase()
                                    val aVal = if (aEq > 0) a.substring(aEq + 1).trim() else ""
                                    when (aName) {
                                        "domain" -> {
                                            val d = aVal.trimStart('.').lowercase()
                                            // Domain= hanya sah bila host penyetel
                                            // berada di domain itu (anti tanam
                                            // cookie untuk host lain).
                                            if (d.isNotEmpty() &&
                                                (setterHost == d || setterHost.endsWith(".$d"))) {
                                                domain = d
                                                hostOnly = false
                                            }
                                        }
                                        "path" -> if (aVal.startsWith("/")) path = aVal
                                        "secure" -> secure = true
                                        "max-age" -> if ((aVal.toLongOrNull() ?: 1L) <= 0L) delete = true
                                    }
                                }
                                val key = "$name|$domain|$path"
                                if (delete) redirectCookies.remove(key)
                                else redirectCookies[key] = RedirectCookie(
                                    name, value, domain, hostOnly, path, secure)
                            }
                        }
                        c.disconnect()
                        if (loc.isNullOrBlank()) throw IllegalStateException(AccountSessionLanguage.text("下载重定向缺少目标地址", "Download redirect missing target URL", "Pengalihan unduhan tanpa URL tujuan"))
                        currentUrl = URL(currentUrl, loc)
                        continue
                    }
                    activeConn = c
                    break
                }
                conn = activeConn ?: throw IllegalStateException(AccountSessionLanguage.text("下载重定向次数过多", "Too many download redirects", "Terlalu banyak pengalihan unduhan"))
                val status = conn.responseCode
                if (status !in 200..299) {
                    throw IllegalStateException(AccountSessionLanguage.text("服务器返回错误状态（HTTP $status）", "Server returned an error status (HTTP $status)", "Server mengembalikan status kesalahan (HTTP $status)"))
                }
                val contentDisp = conn.getHeaderField("Content-Disposition")
                val serverMime = conn.contentType ?: declaredMime
                // 0.7.13: server kadang balas 200 halaman login/error HTML
                // atau JSON untuk URL media; menyimpannya sebagai .mp4/.jpg
                // menghasilkan file rusak yang tak muncul di Galeri.
                val serverMimeClean = serverMime?.substringBefore(';')?.trim()?.lowercase().orEmpty()
                val declaredClean = declaredMime?.substringBefore(';')?.trim()?.lowercase().orEmpty()
                val nameExt = initialName.substringAfterLast('.', "").lowercase()
                val expectsMedia = declaredClean.startsWith("image/") ||
                    declaredClean.startsWith("video/") ||
                    nameExt in setOf("jpg", "jpeg", "png", "gif", "webp", "mp4", "mov", "webm", "mkv")
                if (expectsMedia && (serverMimeClean == "text/html" ||
                        serverMimeClean == "application/json")
                ) {
                    throw IllegalStateException(AccountSessionLanguage.text(
                        "服务器返回的不是媒体文件（$serverMimeClean）",
                        "Server did not return a media file ($serverMimeClean)",
                        "Server mengembalikan $serverMimeClean, bukan file media (sesi/login kedaluwarsa?)"))
                }
                val rawName = parseContentDispositionFilename(contentDisp)
                    ?: runCatching { URLUtil.guessFileName(currentUrl.toString(), contentDisp, serverMime) }.getOrNull()
                    ?: initialName
                val finalName = sanitizeDownloadFilename(rawName, serverMime)
                val finalMime = resolveMimeType(finalName, serverMime)
                val expectedBytes = conn.contentLengthLong
                if (expectedBytes > MAX_HTTP_DOWNLOAD_BYTES) {
                    throw IllegalStateException(AccountSessionLanguage.text(
                        "文件超过 256MB 大小限制", "File exceeds the 256MB limit",
                        "File melebihi batas 256MB"))
                }
                val saved = conn.inputStream.use { rawInput ->
                    val input = BufferedInputStream(rawInput)
                    // Guard HTML/JSON diperluas: halaman error/login yang
                    // dilabeli octet-stream (atau tanpa mime) untuk URL
                    // media diendus isi awalnya sebelum disimpan.
                    if (expectsMedia && (serverMimeClean == "application/octet-stream" ||
                            serverMimeClean.isEmpty())
                    ) {
                        input.mark(1024)
                        val head = ByteArray(512)
                        var headLen = 0
                        while (headLen < head.size) {
                            val n = input.read(head, headLen, head.size - headLen)
                            if (n <= 0) break
                            headLen += n
                        }
                        input.reset()
                        if (looksLikeHtmlOrJson(head, headLen)) {
                            throw IllegalStateException(AccountSessionLanguage.text(
                                "服务器返回的不是媒体文件（$serverMimeClean）",
                                "Server did not return a media file ($serverMimeClean)",
                                "Server mengembalikan halaman HTML/JSON, bukan file media (sesi/login kedaluwarsa?)"))
                        }
                    }
                    saveStreamToPublicDownloads(finalName, finalMime) { out ->
                        val copied = copyStreamWithCheck(
                            input, out, sessionGen, expectedBytes, finalName,
                            MAX_HTTP_DOWNLOAD_BYTES)
                        if (expectedBytes > 0 && copied != expectedBytes) {
                            throw IllegalStateException(AccountSessionLanguage.text(
                                "下载不完整（$copied/$expectedBytes 字节）",
                                "Download incomplete ($copied/$expectedBytes bytes)",
                                "Unduhan tidak utuh ($copied/$expectedBytes byte)"))
                        }
                        copied
                    }
                }
                onDownloadCompleted(sessionGen, saved)
            } catch (t: Throwable) {
                onDownloadFailed(sessionGen, t.message ?: AccountSessionLanguage.text("网络下载失败", "Network download failed", "Unduhan jaringan gagal"), rawUrl)
            } finally {
                conn?.disconnect()
            }
        }
    }

    private fun startDataDownload(
        sessionGen: Long,
        dataUrl: String,
        contentDisposition: String?,
        declaredMime: String?,
        suggestedName: String? = null,
    ) {
        val commaIdx = dataUrl.indexOf(',')
        if (commaIdx <= 5) {
            showDownloadStatus(
                AccountSessionLanguage.text("无效的数据下载链接", "Invalid data download link", "Tautan unduhan data tidak valid"),
                canOpen = false, showDir = false, isError = true, autoHide = true,
            )
            return
        }
        val meta = dataUrl.substring(5, commaIdx)
        val payload = dataUrl.substring(commaIdx + 1)
        val isBase64 = meta.split(';').any { it.trim().equals("base64", ignoreCase = true) }
        val dataMime = meta.substringBefore(';').trim().ifEmpty { declaredMime ?: "application/octet-stream" }
        val fileName = sanitizeDownloadFilename(
            suggestedName?.takeIf { it.isNotBlank() }
                ?: parseContentDispositionFilename(contentDisposition), dataMime)
        showDownloadStatus(
            AccountSessionLanguage.text("正在保存：$fileName…", "Saving $fileName…", "Menyimpan $fileName…"),
            canOpen = false, showDir = false, isError = false, autoHide = false,
        )
        // Batas sebelum decode: payload data: dimuat utuh ke memori.
        val maxPayloadChars = if (isBase64) MAX_DATA_DOWNLOAD_BYTES / 3 * 4 + 4
            else MAX_DATA_DOWNLOAD_BYTES * 3
        if (payload.length > maxPayloadChars) {
            showDownloadStatus(
                AccountSessionLanguage.text(
                    "文件超过 64MB 大小限制", "File exceeds the 64MB limit",
                    "File melebihi batas 64MB"),
                canOpen = false, showDir = false, isError = true, autoHide = true,
            )
            return
        }
        downloadExecutor.execute {
            try {
                val bytes = if (isBase64) {
                    Base64.decode(payload, Base64.DEFAULT)
                } else {
                    URLDecoder.decode(payload, "UTF-8").toByteArray(Charsets.UTF_8)
                }
                if (bytes.size > MAX_DATA_DOWNLOAD_BYTES) {
                    throw IllegalStateException(AccountSessionLanguage.text(
                        "文件超过 64MB 大小限制", "File exceeds the 64MB limit",
                        "File melebihi batas 64MB"))
                }
                if (bytes.isEmpty()) {
                    throw IllegalStateException(AccountSessionLanguage.text(
                        "文件为空（0 字节）", "File is empty (0 bytes)",
                        "File kosong (0 byte); tidak disimpan"))
                }
                val finalMime = resolveMimeType(fileName, dataMime)
                val saved = saveStreamToPublicDownloads(fileName, finalMime) { out ->
                    out.write(bytes)
                    bytes.size.toLong()
                }
                onDownloadCompleted(sessionGen, saved)
            } catch (t: Throwable) {
                onDownloadFailed(sessionGen, t.message ?: AccountSessionLanguage.text("保存数据失败", "Failed to save data", "Gagal menyimpan data"))
            }
        }
    }

    private fun startBlobDownload(
        view: WebView,
        sessionGen: Long,
        blobUrl: String,
        defaultName: String,
        mimeType: String?,
        isPopup: Boolean,
    ) {
        val token = UUID.randomUUID().toString()
        synchronized(blobLock) {
            pendingBlobTokens[token] = BlobInitMeta(
                generation = sessionGen,
                defaultName = defaultName,
                fallbackMime = mimeType?.trim().orEmpty(),
            )
        }
        showDownloadStatus(
            AccountSessionLanguage.text("正在下载：$defaultName…", "Downloading $defaultName…", "Mengunduh $defaultName…"),
            canOpen = false, showDir = false, isError = false, autoHide = false,
        )
        val quotedToken = JSONObject.quote(token)
        val quotedUrl = JSONObject.quote(blobUrl)
        val js = """
            (() => {
              const token = $quotedToken;
              const blobUrl = $quotedUrl;
              const bridge = window.$ANDROID_DOWNLOAD_BRIDGE_NAME;
              if (!bridge) return;
              (async () => {
                try {
                  const last = window.__maamLastDownload;
                  const hintName = (last && Date.now() - last.ts < 15000 && (!last.url || last.url === blobUrl))
                    ? (last.name || '')
                    : '';
                  // 0.7.13: objek Blob yang ditahan hook didahulukan;
                  // fetch(blob:) hanya cadangan (URL bisa sudah di-revoke
                  // halaman -> "Failed to fetch" mentah membingungkan).
                  let blob = (window.__maamBlobStore && window.__maamBlobStore.get(blobUrl)) || null;
                  if (!blob) {
                    let res;
                    try { res = await fetch(blobUrl); }
                    catch (_) { throw new Error('File sudah dilepas halaman sebelum sempat dibaca; coba unduh lagi'); }
                    if (!res.ok) throw new Error('HTTP ' + res.status);
                    blob = await res.blob();
                  }
                  if (blob.size === 0) throw new Error('File kosong (0 byte) dari halaman');
                  if (blob.size > ${256 * 1024 * 1024}) throw new Error('File melebihi batas 256MB');
                  const mime = blob.type || '';
                  bridge.beginBlobDownloadSized(token, hintName, mime, blob.size);
                  const chunkSize = 384 * 1024;
                  let offset = 0;
                  while (offset < blob.size) {
                    const slice = blob.slice(offset, offset + chunkSize);
                    const buf = await slice.arrayBuffer();
                    const bytes = new Uint8Array(buf);
                    let binary = '';
                    const step = 0x8000;
                    for (let i = 0; i < bytes.length; i += step) {
                      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + step));
                    }
                    bridge.appendBlobChunk(token, btoa(binary));
                    offset += chunkSize;
                  }
                  bridge.finishBlobDownload(token, ${if (isPopup) "true" else "false"});
                } catch (e) {
                  try {
                    bridge.failBlobDownload(token, (e && e.message) ? String(e.message) : '读取 Blob 文件失败', ${if (isPopup) "true" else "false"});
                  } catch (_) {}
                }
              })();
            })();
        """.trimIndent()
        view.evaluateJavascript(js, null)
    }

    /**
     * Bridge unduhan terpasang di semua frame (addJavascriptInterface), jadi
     * iframe cross-origin pun bisa memanggilnya. Penjaganya: token gestur
     * native sekali pakai (sentuhan pengguna <15 detik lalu) + frame utama
     * harus host akun tepercaya (audit item 8).
     */
    private fun consumeDownloadGesture(): Boolean {
        val now = System.currentTimeMillis()
        val at = lastDownloadGestureAt
        if (at <= 0L || now - at > DOWNLOAD_GESTURE_WINDOW_MS) return false
        lastDownloadGestureAt = 0L
        return true
    }

    private fun mainFrameTrusted(spec: AndroidAccountSessionSpec): Boolean {
        val view = popupWebView?.takeIf { popupOverlayRoot.visibility == View.VISIBLE }
            ?: mainWebView ?: return false
        val uri = runCatching { Uri.parse(view.url ?: "") }.getOrNull() ?: return false
        return AccountSessionCoordinator.hostMatchesAllowed(uri, spec.allowedHosts)
    }

    private inner class AndroidBlobDownloadBridge {
        @JavascriptInterface
        fun requestDownload(url: String, suggestedName: String): Boolean {
            val lower = url.trim().lowercase()
            if (!lower.startsWith("https://") && !lower.startsWith("http://") &&
                !lower.startsWith("blob:") && !lower.startsWith("data:")
            ) return false
            // 0.7.11: gestur segar = langsung unduh. Tanpa gestur (unduhan
            // async sesudah klik, atau script) jangan ditolak diam-diam:
            // minta konfirmasi native, satu dialog saja.
            val freshGesture = consumeDownloadGesture()
            uiHandler.post {
                val spec = currentSpec ?: return@post
                if (!mainFrameTrusted(spec)) {
                    showDownloadStatus(
                        AccountSessionLanguage.text("下载被阻止：页面来源不受信任", "Download blocked: untrusted page origin", "Unduhan diblokir: asal halaman tidak tepercaya"),
                        canOpen = false, showDir = false, isError = true, autoHide = true,
                    )
                    return@post
                }
                val view = popupWebView?.takeIf { popupOverlayRoot.visibility == View.VISIBLE } ?: mainWebView ?: return@post
                val start = {
                    handleDownloadRequest(
                        view = view, spec = spec, url = url,
                        userAgent = view.settings.userAgentString,
                        contentDisposition = null, mimeType = null,
                        isPopup = view === popupWebView, suggestedName = suggestedName,
                    )
                }
                if (freshGesture) start() else confirmDownload(suggestedName, url, start)
            }
            return true
        }

        /**
         * Blob tertahan di frame ini (iframe pun) tapi gestur sudah
         * kedaluwarsa (>12 dtk async): minta konfirmasi native, frame
         * ini polling pollRetainedBlobDownload. Return id konfirmasi,
         * atau "" bila ditolak gerbang (host tak tepercaya/kapasitas).
         */
        @JavascriptInterface
        fun requestRetainedBlobDownload(
            name: String,
            mimeType: String,
            size: Long,
            frameHost: String,
        ): String {
            if (size <= 0L || size > MAX_BLOB_DOWNLOAD_BYTES) return ""
            val spec = currentSpec ?: return ""
            if (vpnGateBlocked || proxyBlockedMessage != null) return ""
            val gen = activeSessionGeneration.get()
            val id = UUID.randomUUID().toString()
            synchronized(blobLock) {
                // Bersihkan konfirmasi basi agar map tidak tumbuh.
                val now = System.currentTimeMillis()
                retainedBlobConfirms.entries.removeAll { now - it.value.createdAt > 180_000L }
                if (pendingBlobTokens.size + activeBlobSessions.size + retainedBlobConfirms.size >=
                    MAX_PENDING_BLOB_TRANSFERS
                ) return ""
                retainedBlobConfirms[id] = RetainedBlobConfirm(
                    generation = gen,
                    name = sanitizeDownloadFilename(name, mimeType),
                    mimeType = mimeType.trim(),
                    size = size,
                    createdAt = System.currentTimeMillis(),
                )
            }
            var trusted = false
            var mainHost = ""
            val latch = java.util.concurrent.CountDownLatch(1)
            uiHandler.post {
                trusted = mainFrameTrusted(spec)
                val view = popupWebView?.takeIf { popupOverlayRoot.visibility == View.VISIBLE }
                    ?: mainWebView
                mainHost = runCatching { Uri.parse(view?.url ?: "").host }.getOrNull().orEmpty()
                latch.countDown()
            }
            latch.await(2, java.util.concurrent.TimeUnit.SECONDS)
            if (!trusted || gen != activeSessionGeneration.get()) {
                synchronized(blobLock) { retainedBlobConfirms.remove(id) }
                return ""
            }
            // Gestur ternyata masih segar (balapan dengan jalur langsung):
            // setujui tanpa dialog.
            if (consumeDownloadGesture()) {
                approveRetainedBlobConfirm(id)
                return id
            }
            val hostLabel = mainHost.ifBlank { frameHost.trim() }
            uiHandler.post {
                if (gen != activeSessionGeneration.get()) {
                    denyRetainedBlobConfirm(id)
                    return@post
                }
                val confirm = synchronized(blobLock) { retainedBlobConfirms[id] }
                if (confirm == null) return@post
                confirmDownload(
                    confirm.name,
                    if (hostLabel.isNotBlank()) "https://$hostLabel/" else "",
                    start = { approveRetainedBlobConfirm(id) },
                    onCancel = { denyRetainedBlobConfirm(id) },
                )
            }
            return id
        }

        @JavascriptInterface
        fun pollRetainedBlobDownload(id: String): String {
            synchronized(blobLock) {
                val confirm = retainedBlobConfirms[id] ?: return "expired"
                if (confirm.generation != activeSessionGeneration.get() ||
                    System.currentTimeMillis() - confirm.createdAt > 180_000L
                ) {
                    retainedBlobConfirms.remove(id)
                    return "expired"
                }
                return when (confirm.state) {
                    "approved" -> {
                        retainedBlobConfirms.remove(id)
                        "approved:" + confirm.token
                    }
                    "denied" -> {
                        retainedBlobConfirms.remove(id)
                        "denied"
                    }
                    else -> "pending"
                }
            }
        }

        private fun approveRetainedBlobConfirm(id: String) {
            val confirm = synchronized(blobLock) { retainedBlobConfirms[id] } ?: return
            if (confirm.generation != activeSessionGeneration.get()) {
                denyRetainedBlobConfirm(id)
                return
            }
            val token = UUID.randomUUID().toString()
            synchronized(blobLock) {
                pendingBlobTokens[token] = BlobInitMeta(
                    generation = confirm.generation,
                    defaultName = confirm.name,
                    fallbackMime = confirm.mimeType,
                    expectedBytes = confirm.size,
                )
                confirm.state = "approved"
                confirm.token = token
            }
            beginBlobDownload(token, confirm.name, confirm.mimeType)
        }

        private fun denyRetainedBlobConfirm(id: String) {
            synchronized(blobLock) {
                retainedBlobConfirms[id]?.state = "denied"
            }
        }

        @JavascriptInterface
        fun startJsDownload(name: String, mimeType: String): String =
            // showSaveFilePicker hanya sah dari gestur pengguna di frame tepercaya.
            startJsDownloadInternal(name, mimeType, expectedBytes = -1L)

        @JavascriptInterface
        fun startJsDownloadSized(name: String, mimeType: String, expectedBytes: Long): String {
            if (expectedBytes <= 0L) return ""
            return startJsDownloadInternal(name, mimeType, expectedBytes)
        }

        /**
         * Urutan gerbang: kapasitas + host tepercaya dicek SEBELUM gestur
         * dikonsumsi. Dulu gestur habis duluan, jadi kegagalan host/kapasitas
         * membuat fallback requestDownload kehilangan gestur dan memicu
         * dialog konfirmasi ekstra. Slot token dipesan dulu dan dilepas
         * lagi bila gerbang berikutnya gagal.
         */
        private fun startJsDownloadInternal(
            name: String,
            mimeType: String,
            expectedBytes: Long,
        ): String {
            val spec = currentSpec ?: return ""
            val token = UUID.randomUUID().toString()
            val gen = activeSessionGeneration.get()
            synchronized(blobLock) {
                if (pendingBlobTokens.size + activeBlobSessions.size >=
                    MAX_PENDING_BLOB_TRANSFERS
                ) return ""
                pendingBlobTokens[token] = BlobInitMeta(
                    generation = gen,
                    defaultName = sanitizeDownloadFilename(name, mimeType),
                    fallbackMime = mimeType.trim(),
                    expectedBytes = expectedBytes,
                )
            }
            var trusted = false
            val latch = java.util.concurrent.CountDownLatch(1)
            uiHandler.post {
                trusted = mainFrameTrusted(spec)
                latch.countDown()
            }
            latch.await(2, java.util.concurrent.TimeUnit.SECONDS)
            if (!trusted || !consumeDownloadGesture()) {
                synchronized(blobLock) { pendingBlobTokens.remove(token) }
                return ""
            }
            beginBlobDownload(token, name, mimeType)
            return token
        }

        @JavascriptInterface
        fun beginBlobDownloadSized(token: String, hintName: String, mimeType: String, expectedBytes: Long) {
            // Token dari startBlobDownload native: catat ukuran yang
            // dijanjikan JS agar finish bisa memverifikasi byte utuh.
            synchronized(blobLock) {
                val m = pendingBlobTokens[token]
                if (m != null && expectedBytes > 0L) {
                    pendingBlobTokens[token] = m.copy(expectedBytes = expectedBytes)
                }
            }
            beginBlobDownload(token, hintName, mimeType)
        }

        @JavascriptInterface
        fun beginBlobDownload(token: String, hintName: String, mimeType: String) {
            val meta = synchronized(blobLock) {
                val m = pendingBlobTokens.remove(token) ?: return
                if (m.generation != activeSessionGeneration.get()) return
                m
            }
            val effectiveMime = mimeType.trim().ifEmpty { meta.fallbackMime }
            val resolvedName = sanitizeDownloadFilename(
                hintName.trim().ifEmpty { meta.defaultName },
                effectiveMime,
            )
            val tmpDir = File(applicationContext.cacheDir, "dl_tmp").apply { mkdirs() }
            val tempFile = File(tmpDir, "blob_${UUID.randomUUID()}.part")
            try {
                val fos = FileOutputStream(tempFile)
                val session = BlobTransferSession(
                    token = token,
                    generation = meta.generation,
                    defaultName = resolvedName,
                    tempFile = tempFile,
                    stream = fos,
                    mimeType = effectiveMime,
                    hintName = hintName.trim(),
                    expectedBytes = meta.expectedBytes,
                )
                synchronized(blobLock) {
                    if (meta.generation != activeSessionGeneration.get()) {
                        runCatching { fos.close() }
                        tempFile.delete()
                        return
                    }
                    activeBlobSessions[token] = session
                }
                uiHandler.post {
                    if (activeSessionGeneration.get() == meta.generation) {
                        showDownloadStatus(
                            AccountSessionLanguage.text("正在下载：$resolvedName…", "Downloading $resolvedName…", "Mengunduh $resolvedName…"),
                            canOpen = false, showDir = false, isError = false, autoHide = false,
                        )
                    }
                }
            } catch (t: Throwable) {
                tempFile.delete()
                onDownloadFailed(meta.generation, t.message ?: AccountSessionLanguage.text("无法创建临时下载文件", "Cannot create temporary download file", "Tidak bisa membuat file unduhan sementara"))
            }
        }

        @JavascriptInterface
        fun appendBlobChunk(token: String, base64Chunk: String) {
            if (base64Chunk.length > MAX_BRIDGE_CHUNK_BASE64_CHARS) {
                abortBlobSession(token)
                return
            }
            val session = synchronized(blobLock) { activeBlobSessions[token] } ?: return
            if (session.generation != activeSessionGeneration.get()) {
                abortBlobSession(token)
                return
            }
            try {
                val bytes = Base64.decode(base64Chunk, Base64.DEFAULT)
                synchronized(blobLock) {
                    val active = activeBlobSessions[token] ?: return
                    if (active.generation != activeSessionGeneration.get()) {
                        activeBlobSessions.remove(token)
                        runCatching { active.stream.close() }
                        active.tempFile.delete()
                        return
                    }
                    if (active.totalBytes + bytes.size > MAX_BLOB_DOWNLOAD_BYTES) {
                        activeBlobSessions.remove(token)
                        runCatching { active.stream.close() }
                        active.tempFile.delete()
                        onDownloadFailed(active.generation, AccountSessionLanguage.text("文件超过 256MB 大小限制", "File exceeds the 256MB limit", "File melebihi batas 256MB"))
                        return
                    }
                    active.stream.write(bytes)
                    active.totalBytes += bytes.size
                    showDownloadProgress(active.generation, active.defaultName, active.totalBytes, -1L)
                }
            } catch (t: Throwable) {
                abortBlobSession(token)
                onDownloadFailed(session.generation, t.message ?: AccountSessionLanguage.text("写入下载分片失败", "Failed to write download chunk", "Gagal menulis potongan unduhan"))
            }
        }

        @JavascriptInterface
        fun finishBlobDownload(token: String, closeHiddenPopup: Boolean) {
            val session = synchronized(blobLock) { activeBlobSessions.remove(token) } ?: return
            runCatching {
                session.stream.flush()
                session.stream.close()
            }
            if (closeHiddenPopup) {
                uiHandler.post {
                    if (popupOverlayRoot.visibility != View.VISIBLE) {
                        destroyPopupWebView()
                    }
                }
            }
            if (session.generation != activeSessionGeneration.get()) {
                session.tempFile.delete()
                return
            }
            // 0.7.13: jangan pernah lapor sukses untuk file kosong/terpotong.
            val onDisk = session.tempFile.length()
            if (session.totalBytes <= 0L || onDisk <= 0L || onDisk != session.totalBytes ||
                (session.expectedBytes > 0L && session.totalBytes != session.expectedBytes)
            ) {
                session.tempFile.delete()
                onDownloadFailed(session.generation, AccountSessionLanguage.text(
                    "文件不完整（${session.totalBytes}/${session.expectedBytes} 字节）",
                    "File incomplete (${session.totalBytes}/${session.expectedBytes} bytes)",
                    "File tidak utuh (${session.totalBytes}/${session.expectedBytes} byte); coba unduh lagi"))
                return
            }
            val finalName = sanitizeDownloadFilename(
                session.hintName.ifEmpty { session.defaultName },
                session.mimeType,
            )
            val finalMime = resolveMimeType(finalName, session.mimeType)
            downloadExecutor.execute {
                try {
                    val saved = FileInputStream(session.tempFile).use { input ->
                        saveStreamToPublicDownloads(finalName, finalMime) { out ->
                            copyStreamWithCheck(input, out, session.generation, session.tempFile.length(), finalName)
                        }
                    }
                    onDownloadCompleted(session.generation, saved)
                } catch (t: Throwable) {
                    onDownloadFailed(session.generation, t.message ?: AccountSessionLanguage.text("导出文件失败", "Failed to export file", "Gagal mengekspor file"))
                } finally {
                    session.tempFile.delete()
                }
            }
        }

        @JavascriptInterface
        fun failBlobDownload(token: String, reason: String, closeHiddenPopup: Boolean) {
            val gen = abortBlobSession(token) ?: synchronized(blobLock) {
                pendingBlobTokens.remove(token)?.generation
            }
            if (closeHiddenPopup) {
                uiHandler.post {
                    if (popupOverlayRoot.visibility != View.VISIBLE) {
                        destroyPopupWebView()
                    }
                }
            }
            if (gen != null) {
                onDownloadFailed(gen, reason.ifBlank { AccountSessionLanguage.text("下载失败", "Download failed", "Unduhan gagal") })
            }
        }
    }

    private fun abortBlobSession(token: String): Long? {
        val session = synchronized(blobLock) { activeBlobSessions.remove(token) } ?: return null
        runCatching { session.stream.close() }
        session.tempFile.delete()
        return session.generation
    }

    private fun cancelAllBlobTransfers() {
        val sessions = synchronized(blobLock) {
            retainedBlobConfirms.clear()
            pendingBlobTokens.clear()
            activeBlobSessions.values.toList().also { activeBlobSessions.clear() }
        }
        for (s in sessions) {
            runCatching { s.stream.close() }
            s.tempFile.delete()
        }
    }

    private fun copyStreamWithCheck(
        input: InputStream,
        output: OutputStream,
        sessionGen: Long,
        totalBytes: Long = -1L,
        displayName: String = "",
        maxBytes: Long = MAX_BLOB_DOWNLOAD_BYTES,
    ): Long {
        val buf = ByteArray(64 * 1024)
        var copied = 0L
        while (true) {
            if (Thread.currentThread().isInterrupted || sessionGen != activeSessionGeneration.get()) {
                throw InterruptedException(AccountSessionLanguage.text("会话已切换", "Session switched", "Sesi sudah berpindah"))
            }
            val n = input.read(buf)
            if (n <= 0) break
            copied += n
            if (copied > maxBytes) {
                throw IllegalStateException(AccountSessionLanguage.text(
                    "文件超过大小限制", "File exceeds the size limit",
                    "File melebihi batas ukuran"))
            }
            output.write(buf, 0, n)
            if (displayName.isNotEmpty()) showDownloadProgress(sessionGen, displayName, copied, totalBytes)
        }
        output.flush()
        return copied
    }

    private fun formatBytes(bytes: Long): String {
        if (bytes < 1024) return "$bytes B"
        val kb = bytes / 1024.0
        if (kb < 1024) return String.format("%.0f KB", kb)
        val mb = kb / 1024.0
        if (mb < 1024) return String.format("%.1f MB", mb)
        return String.format("%.2f GB", mb / 1024.0)
    }

    private fun showDownloadProgress(sessionGen: Long, name: String, done: Long, total: Long) {
        val now = System.currentTimeMillis()
        if (now - lastProgressShownAt < 400L) return
        lastProgressShownAt = now
        val pct = if (total > 0) " ${(done * 100 / total).coerceIn(0, 100)}%" else ""
        val size = if (total > 0) "${formatBytes(done)} / ${formatBytes(total)}" else formatBytes(done)
        uiHandler.post {
            if (isFinishing || isDestroyed || sessionGen != activeSessionGeneration.get()) return@post
            showDownloadStatus(
                AccountSessionLanguage.text("正在下载：$name…$pct ($size)", "Downloading $name…$pct ($size)", "Mengunduh $name…$pct ($size)"),
                canOpen = false, showDir = false, isError = false, autoHide = false,
            )
        }
    }

    /**
     * Satu-satunya jalur simpan unduhan akun (HTTP, blob, data:, dan
     * showSaveFilePicker semuanya bermuara ke sini): foto masuk Galeri
     * Pictures/Switch Quickly, video Movies/Switch Quickly, file lain tetap
     * Downloads. Writer hanya boleh dikonsumsi sekali, jadi keputusan tujuan
     * + fallback insert Galeri->Downloads dilakukan sebelum menulis.
     */
    private fun saveStreamToPublicDownloads(
        filename: String,
        mimeType: String,
        writer: (OutputStream) -> Long,
    ): SavedDownloadResult {
        val ctx = applicationContext
        val (rawKind, effectiveMime, effectiveName) = classifyDownload(filename, mimeType)
        // Pengaturan folder unduhan: gallery (default Pictures/Movies +
        // subfolder) | downloads (semua ke Downloads + subfolder) |
        // custom (folder SAF pilihan pengguna + subfolder).
        val folderMode = NativeSecurityPrefs.downloadFolderMode(ctx)
        val subfolder = NativeSecurityPrefs.downloadSubfolder(ctx)
        if (folderMode == "custom") {
            saveToSafFolder(ctx, effectiveName, effectiveMime, subfolder, writer)?.let { return it }
            // Izin SAF hilang/folder tak bisa dibuat SEBELUM writer dipakai:
            // jatuh ke Galeri default agar file tidak hilang; banner jujur
            // menampilkan lokasi aktual.
        }
        val kind = if (folderMode == "downloads") DownloadKind.OTHER else rawKind
        fun withSub(base: String): String = if (subfolder.isEmpty()) base else "$base/$subfolder"
        val locationLabel = when (kind) {
            DownloadKind.IMAGE -> withSub("Pictures")
            DownloadKind.VIDEO -> withSub("Movies")
            DownloadKind.OTHER -> if (folderMode == "downloads") withSub("Downloads")
                else if (subfolder == NativeSecurityPrefs.DEFAULT_DOWNLOAD_SUBFOLDER) "Downloads"
                else withSub("Downloads")
        }
        // RELATIVE_PATH MediaStore harus nama direktori publik yang sah:
        // Environment.DIRECTORY_DOWNLOADS = "Download" (tunggal), BUKAN label
        // tampilan "Downloads". Memakai "Downloads" membuat insert koleksi
        // Downloads ditolak ("Primary directory Downloads not allowed")
        // sehingga file non-media (APK, zip, dokumen) selalu gagal dibuat.
        val downloadsRelativePath = if (folderMode == "downloads") {
            withSub(Environment.DIRECTORY_DOWNLOADS)
        } else if (subfolder == NativeSecurityPrefs.DEFAULT_DOWNLOAD_SUBFOLDER) {
            Environment.DIRECTORY_DOWNLOADS
        } else {
            withSub(Environment.DIRECTORY_DOWNLOADS)
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            val resolver = ctx.contentResolver
            var lastInsertError: String? = null
            fun insertInto(collection: Uri, relativePath: String?): Uri? {
                val values = ContentValues().apply {
                    put(MediaStore.MediaColumns.DISPLAY_NAME, effectiveName)
                    put(MediaStore.MediaColumns.MIME_TYPE, effectiveMime)
                    if (!relativePath.isNullOrEmpty()) {
                        put(MediaStore.MediaColumns.RELATIVE_PATH, relativePath)
                    }
                    put(MediaStore.MediaColumns.IS_PENDING, 1)
                }
                return try {
                    resolver.insert(collection, values).also {
                        if (it == null) lastInsertError = "insert mengembalikan null"
                    }
                } catch (t: Throwable) {
                    lastInsertError = t.message ?: t.javaClass.simpleName
                    Log.w("SwitchQuicklyDl",
                        "MediaStore insert gagal ($effectiveName, $effectiveMime, path=$relativePath): $lastInsertError")
                    null
                }
            }
            val (collection, relativePath) = when (kind) {
                DownloadKind.IMAGE -> MediaStore.Images.Media.EXTERNAL_CONTENT_URI to
                    withSub(Environment.DIRECTORY_PICTURES)
                DownloadKind.VIDEO -> MediaStore.Video.Media.EXTERNAL_CONTENT_URI to
                    withSub(Environment.DIRECTORY_MOVIES)
                DownloadKind.OTHER -> MediaStore.Downloads.EXTERNAL_CONTENT_URI to
                    downloadsRelativePath
            }
            var savedLabel = locationLabel
            var itemUri = insertInto(collection, relativePath)
            if (itemUri == null && kind != DownloadKind.OTHER) {
                // Koleksi Galeri menolak (mime/path tidak diterima perangkat):
                // file tidak boleh hilang, simpan ke Downloads seperti dulu.
                itemUri = insertInto(
                    MediaStore.Downloads.EXTERNAL_CONTENT_URI,
                    Environment.DIRECTORY_DOWNLOADS,
                )
                savedLabel = "Downloads"
            }
            if (itemUri == null && kind == DownloadKind.OTHER &&
                relativePath != Environment.DIRECTORY_DOWNLOADS) {
                // Subfolder Downloads ditolak perangkat: coba akar Download.
                itemUri = insertInto(
                    MediaStore.Downloads.EXTERNAL_CONTENT_URI,
                    Environment.DIRECTORY_DOWNLOADS,
                )
                savedLabel = "Downloads"
            }
            if (itemUri == null) {
                // Terakhir: tanpa RELATIVE_PATH, biar MediaStore yang memilih
                // lokasi koleksinya. Writer belum dipakai, jadi aman dicoba.
                itemUri = insertInto(collection, null)
            }
            val targetUri = itemUri
                ?: throw IllegalStateException(AccountSessionLanguage.text(
                    "无法在 $savedLabel 创建文件：${lastInsertError ?: "未知原因"}",
                    "Cannot create file in $savedLabel: ${lastInsertError ?: "unknown reason"}",
                    "Tidak bisa membuat file di $savedLabel: ${lastInsertError ?: "alasan tidak diketahui"}"))
            try {
                val written = resolver.openOutputStream(targetUri, "w")?.use { out ->
                    writer(out)
                } ?: throw IllegalStateException(AccountSessionLanguage.text("无法写入 $savedLabel 的文件", "Cannot write to file in $savedLabel", "Tidak bisa menulis ke file di $savedLabel"))
                // 0.7.13: banner sukses hanya sesudah byte >0 tertulis DAN
                // IS_PENDING benar-benar terlepas; pending yang tertinggal
                // = file tak terlihat di Galeri walau toast bilang tersimpan.
                if (written <= 0L) {
                    throw IllegalStateException(AccountSessionLanguage.text(
                        "文件为空（0 字节）", "File is empty (0 bytes)",
                        "File kosong (0 byte); tidak disimpan"))
                }
                val doneValues = ContentValues().apply {
                    put(MediaStore.MediaColumns.IS_PENDING, 0)
                }
                val updated = runCatching { resolver.update(targetUri, doneValues, null, null) }
                    .getOrDefault(0)
                if (updated <= 0) {
                    throw IllegalStateException(AccountSessionLanguage.text(
                        "无法完成系统媒体登记", "Cannot finalize MediaStore entry",
                        "Tidak bisa menyelesaikan pendaftaran MediaStore; file belum masuk Galeri"))
                }
                var actualName = effectiveName
                var storedSize = -1L
                var stillPending = -1
                runCatching {
                    resolver.query(
                        targetUri,
                        arrayOf(
                            android.provider.OpenableColumns.DISPLAY_NAME,
                            android.provider.OpenableColumns.SIZE,
                            MediaStore.MediaColumns.IS_PENDING,
                        ),
                        null, null, null,
                    )?.use { cursor ->
                        if (cursor.moveToFirst()) {
                            cursor.getString(0)?.takeIf { it.isNotBlank() }?.let { actualName = it }
                            if (!cursor.isNull(1)) storedSize = cursor.getLong(1)
                            if (!cursor.isNull(2)) stillPending = cursor.getInt(2)
                        }
                    }
                }
                if (stillPending == 1) {
                    throw IllegalStateException(AccountSessionLanguage.text(
                        "系统媒体登记未完成", "MediaStore entry not finalized",
                        "Pendaftaran MediaStore belum selesai (masih pending); file belum masuk Galeri"))
                }
                // SIZE 0/null sesaat dari provider OEM bukan bukti file
                // rusak: byte tertulis >0 dan IS_PENDING sudah lepas, jadi
                // cukup dicatat, JANGAN hapus file yang sebenarnya bagus.
                if (storedSize <= 0L) {
                    Log.w("SwitchQuicklyDl",
                        "MediaStore SIZE=$storedSize sesudah menulis $written byte ($actualName); file dipertahankan")
                }
                return SavedDownloadResult(
                    filename = actualName,
                    mimeType = effectiveMime,
                    openUri = targetUri,
                    publicDownloads = true,
                    fallbackDir = null,
                    locationLabel = savedLabel,
                    bytes = written,
                )
            } catch (t: Throwable) {
                runCatching { resolver.delete(targetUri, null, null) }
                throw t
            }
        }

        // Android < 10: direktori publik lama + media scanner agar Galeri
        // melihatnya. Tanpa izin tulis, jatuh ke direktori aplikasi.
        val publicBase = when (kind) {
            DownloadKind.IMAGE -> Environment.DIRECTORY_PICTURES
            DownloadKind.VIDEO -> Environment.DIRECTORY_MOVIES
            DownloadKind.OTHER -> Environment.DIRECTORY_DOWNLOADS
        }
        val publicRoot = Environment.getExternalStoragePublicDirectory(publicBase)
        val publicDir = if (subfolder.isEmpty() ||
            (kind == DownloadKind.OTHER && folderMode != "downloads" &&
                subfolder == NativeSecurityPrefs.DEFAULT_DOWNLOAD_SUBFOLDER)) publicRoot
            else File(publicRoot, subfolder)
        var writerStarted = false
        val tryPublic = runCatching {
            if (!publicDir.exists()) publicDir.mkdirs()
            val outFile = createUniqueFile(publicDir, effectiveName)
            val writtenPublic: Long
            try {
                writtenPublic = FileOutputStream(outFile).use { out ->
                    writerStarted = true
                    writer(out)
                }
                if (writtenPublic <= 0L || outFile.length() != writtenPublic) {
                    throw IllegalStateException(AccountSessionLanguage.text(
                        "文件为空或不完整", "File is empty or incomplete",
                        "File kosong atau tidak utuh; tidak disimpan"))
                }
            } catch (t: Throwable) {
                outFile.delete()
                throw t
            }
            MediaScannerConnection.scanFile(ctx, arrayOf(outFile.absolutePath), arrayOf(effectiveMime), null)
            val uri = runCatching {
                FileProvider.getUriForFile(ctx, "${ctx.packageName}.fileprovider", outFile)
            }.getOrNull()
            SavedDownloadResult(
                filename = outFile.name,
                mimeType = effectiveMime,
                openUri = uri,
                publicDownloads = true,
                fallbackDir = publicDir,
                locationLabel = locationLabel,
                bytes = writtenPublic,
            )
        }
        if (tryPublic.isSuccess) return tryPublic.getOrThrow()
        // Stream sudah terkonsumsi sebagian: jangan tulis ulang ke fallback
        // (hasilnya file terpotong yang dilaporkan sukses).
        if (writerStarted) throw tryPublic.exceptionOrNull()
            ?: IllegalStateException("Download failed")

        val fallbackRoot = ctx.getExternalFilesDir(publicBase)
            ?: File(ctx.filesDir, "Download")
        val fallbackDir = if (subfolder.isEmpty()) fallbackRoot else File(fallbackRoot, subfolder)
        if (!fallbackDir.exists()) fallbackDir.mkdirs()
        val fallbackFile = createUniqueFile(fallbackDir, effectiveName)
        val writtenFallback: Long
        try {
            writtenFallback = FileOutputStream(fallbackFile).use { out -> writer(out) }
            if (writtenFallback <= 0L || fallbackFile.length() != writtenFallback) {
                throw IllegalStateException(AccountSessionLanguage.text(
                    "文件为空或不完整", "File is empty or incomplete",
                    "File kosong atau tidak utuh; tidak disimpan"))
            }
        } catch (t: Throwable) {
            fallbackFile.delete()
            throw t
        }
        if (kind != DownloadKind.OTHER) {
            MediaScannerConnection.scanFile(
                ctx, arrayOf(fallbackFile.absolutePath), arrayOf(effectiveMime), null,
            )
        }
        return SavedDownloadResult(
            filename = fallbackFile.name,
            mimeType = effectiveMime,
            openUri = null,
            publicDownloads = false,
            fallbackDir = fallbackDir,
            bytes = writtenFallback,
        )
    }


    /**
     * Simpan ke folder SAF pilihan pengguna. Null = izin/folder tidak
     * tersedia sebelum writer dikonsumsi (caller fallback ke Galeri);
     * sesudah writer mulai, kegagalan dilempar jujur + file parsial dihapus.
     */
    private fun saveToSafFolder(
        ctx: android.content.Context,
        filename: String,
        mimeType: String,
        subfolder: String,
        writer: (OutputStream) -> Long,
    ): SavedDownloadResult? {
        val treeUri = NativeSecurityPrefs.downloadTreeUri(ctx)?.let { Uri.parse(it) } ?: return null
        val resolver = ctx.contentResolver
        val hasPerm = resolver.persistedUriPermissions.any {
            it.uri == treeUri && it.isWritePermission
        }
        if (!hasPerm) return null
        var parentDocId = runCatching { DocumentsContract.getTreeDocumentId(treeUri) }
            .getOrNull() ?: return null
        // Buat/cari subfolder bertingkat di dalam tree.
        for (segment in subfolder.split('/').filter { it.isNotEmpty() }) {
            val childrenUri = DocumentsContract.buildChildDocumentsUriUsingTree(treeUri, parentDocId)
            var found: String? = null
            runCatching {
                resolver.query(childrenUri, arrayOf(
                    DocumentsContract.Document.COLUMN_DOCUMENT_ID,
                    DocumentsContract.Document.COLUMN_DISPLAY_NAME,
                    DocumentsContract.Document.COLUMN_MIME_TYPE,
                ), null, null, null)?.use { c ->
                    while (c.moveToNext()) {
                        if (c.getString(1) == segment &&
                            c.getString(2) == DocumentsContract.Document.MIME_TYPE_DIR) {
                            found = c.getString(0); break
                        }
                    }
                }
            }
            parentDocId = found ?: run {
                val parentUri = DocumentsContract.buildDocumentUriUsingTree(treeUri, parentDocId)
                val created = runCatching {
                    DocumentsContract.createDocument(
                        resolver, parentUri,
                        DocumentsContract.Document.MIME_TYPE_DIR, segment)
                }.getOrNull() ?: return null
                runCatching { DocumentsContract.getDocumentId(created) }.getOrNull() ?: return null
            }
        }
        val parentUri = DocumentsContract.buildDocumentUriUsingTree(treeUri, parentDocId)
        val docUri = runCatching {
            DocumentsContract.createDocument(resolver, parentUri, mimeType, filename)
        }.getOrNull() ?: return null
        // openOutputStream gagal SEBELUM writer dikonsumsi: hapus dokumen
        // kosong dan return null agar caller fallback ke Galeri (writer
        // masih utuh). Sesudah writer jalan, kegagalan dilempar jujur.
        val safOut = runCatching { resolver.openOutputStream(docUri, "w") }.getOrNull()
        if (safOut == null) {
            runCatching { DocumentsContract.deleteDocument(resolver, docUri) }
            return null
        }
        try {
            val written = safOut.use { out -> writer(out) }
            if (written <= 0L) throw IllegalStateException(AccountSessionLanguage.text(
                "文件为空（0 字节）", "File is empty (0 bytes)",
                "File kosong (0 byte); tidak disimpan"))
            var actualName = filename
            var storedSize = -1L
            runCatching {
                resolver.query(docUri, arrayOf(
                    OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE,
                ), null, null, null)?.use { c ->
                    if (c.moveToFirst()) {
                        c.getString(0)?.takeIf { it.isNotBlank() }?.let { actualName = it }
                        if (!c.isNull(1)) storedSize = c.getLong(1)
                    }
                }
            }
            // Sama seperti MediaStore: SIZE 0/null dari provider SAF
            // sesaat sesudah menulis bukan alasan menghapus file utuh.
            if (storedSize <= 0L) {
                Log.w("SwitchQuicklyDl",
                    "SAF SIZE=$storedSize sesudah menulis $written byte ($actualName); file dipertahankan")
            }
            val label = NativeSecurityPrefs.downloadTreeLabel(ctx).ifBlank { "Folder pilihan" }
            return SavedDownloadResult(
                filename = actualName,
                mimeType = mimeType,
                openUri = docUri,
                publicDownloads = true,
                fallbackDir = null,
                locationLabel = if (subfolder.isEmpty()) label else "$label/$subfolder",
                bytes = written,
            )
        } catch (t: Throwable) {
            runCatching { DocumentsContract.deleteDocument(resolver, docUri) }
            throw t
        }
    }

    private fun createUniqueFile(dir: File, filename: String): File {
        var candidate = File(dir, filename)
        if (!candidate.exists()) return candidate
        val dot = filename.lastIndexOf('.')
        val stem = if (dot > 0) filename.substring(0, dot) else filename
        val ext = if (dot > 0) filename.substring(dot) else ""
        var counter = 1
        while (candidate.exists() && counter < 1000) {
            candidate = File(dir, "$stem ($counter)$ext")
            counter += 1
        }
        return candidate
    }

    private fun onDownloadCompleted(sessionGen: Long, saved: SavedDownloadResult) {
        uiHandler.post {
            if (isFinishing || isDestroyed || sessionGen != activeSessionGeneration.get()) return@post
            lastDownloadedUri = saved.openUri
            lastDownloadedMime = saved.mimeType
            lastDownloadedFallbackDir = saved.fallbackDir
            val prefix = when {
                saved.locationLabel.startsWith("Pictures/") -> AccountSessionLanguage.text(
                    "已保存到相册（${saved.locationLabel}）：",
                    "Saved to Gallery (${saved.locationLabel}): ",
                    "Tersimpan di Galeri (${saved.locationLabel}): ",
                )
                saved.locationLabel.startsWith("Movies/") -> AccountSessionLanguage.text(
                    "已保存到相册（${saved.locationLabel}）：",
                    "Saved to Gallery (${saved.locationLabel}): ",
                    "Tersimpan di Galeri (${saved.locationLabel}): ",
                )
                saved.publicDownloads -> AccountSessionLanguage.text(
                    "已保存到（${saved.locationLabel}）：",
                    "Saved to (${saved.locationLabel}): ",
                    "Tersimpan di (${saved.locationLabel}): ",
                )
                else -> AccountSessionLanguage.text(
                    "已保存（应用下载目录）：",
                    "Saved to app downloads: ",
                    "Tersimpan di unduhan aplikasi: ",
                )
            }
            showDownloadStatus(
                text = "$prefix${saved.filename} (${formatBytes(saved.bytes)})",
                canOpen = saved.openUri != null,
                // Tombol folder hanya untuk Downloads; media dibuka lewat
                // tombol Buka/Bagikan (tidak ada intent folder Galeri yang andal).
                showDir = saved.publicDownloads && saved.locationLabel.startsWith("Downloads"),
                isError = false,
                autoHide = true,
                showShare = saved.openUri != null,
            )
        }
    }

    private fun onDownloadFailed(sessionGen: Long, reason: String, failedUrl: String? = null) {
        uiHandler.post {
            if (isFinishing || isDestroyed || sessionGen != activeSessionGeneration.get()) return@post
            lastDownloadedUri = null
            lastFailedDownloadUrl = failedUrl?.takeIf {
                it.startsWith("https://", true) || it.startsWith("http://", true)
            }
            showDownloadStatus(
                text = AccountSessionLanguage.text("下载失败：$reason", "Download failed: $reason", "Unduhan gagal: $reason"),
                canOpen = false,
                showDir = false,
                isError = true,
                autoHide = true,
                showBrowser = lastFailedDownloadUrl != null,
            )
        }
    }

    private fun showDownloadStatus(
        text: String,
        canOpen: Boolean,
        showDir: Boolean,
        isError: Boolean,
        autoHide: Boolean,
        showShare: Boolean = false,
        showBrowser: Boolean = false,
    ) {
        cancelDownloadBannerTimer()
        downloadBannerText.text = text
        downloadBannerText.setTextColor(
            Color.parseColor(if (isError) "#B91C1C" else "#111827")
        )
        downloadOpenBtn.visibility = if (canOpen) View.VISIBLE else View.GONE
        downloadShareBtn.visibility = if (showShare) View.VISIBLE else View.GONE
        downloadBrowserBtn.visibility = if (showBrowser) View.VISIBLE else View.GONE
        downloadDirBtn.visibility = if (showDir) View.VISIBLE else View.GONE
        downloadBannerRoot.visibility = View.VISIBLE
        if (autoHide) {
            val task = Runnable { hideDownloadBanner() }
            downloadBannerHideRunnable = task
            uiHandler.postDelayed(task, 10_000L)
        }
    }

    private fun cancelDownloadBannerTimer() {
        downloadBannerHideRunnable?.let { uiHandler.removeCallbacks(it) }
        downloadBannerHideRunnable = null
    }

    private fun hideDownloadBanner() {
        cancelDownloadBannerTimer()
        downloadBannerRoot.visibility = View.GONE
    }

    private fun openLastDownloadedFile() {
        val uri = lastDownloadedUri ?: return
        val intent = Intent(Intent.ACTION_VIEW).apply {
            setDataAndType(uri, lastDownloadedMime)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        try {
            startActivity(intent)
        } catch (_: ActivityNotFoundException) {
            val generic = Intent(Intent.ACTION_VIEW).apply {
                setDataAndType(uri, "*/*")
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            }
            if (runCatching { startActivity(generic) }.isFailure) {
                showDownloadStatus(
                    text = AccountSessionLanguage.text(
                        AccountSessionLanguage.text("暂无可直接打开此格式的应用，请点「下载目录」查看", "No app can open this file type. Find it in Downloads.", "Tidak ada aplikasi yang bisa membuka format ini. Lihat di Unduhan."),
                        "No app can open this file type. Find it in Downloads.",
                        "Tidak ada aplikasi yang bisa membuka format ini. Lihat di Unduhan.",
                    ),
                    canOpen = false,
                    showDir = true,
                    isError = false,
                    autoHide = true,
                )
            }
        } catch (_: Throwable) {
            openDownloadsFolder()
        }
    }

    private fun shareLastDownloadedFile() {
        val uri = lastDownloadedUri ?: return
        val intent = Intent(Intent.ACTION_SEND).apply {
            type = lastDownloadedMime
            putExtra(Intent.EXTRA_STREAM, uri)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        runCatching { startActivity(Intent.createChooser(intent, null)) }
    }

    private fun openDownloadsFolder() {
        val openedDownloads = runCatching {
            startActivity(Intent(DownloadManager.ACTION_VIEW_DOWNLOADS))
        }.isSuccess
        if (openedDownloads) return

        val openedDoc = runCatching {
            val docIntent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                addCategory(Intent.CATEGORY_OPENABLE)
                type = "*/*"
            }
            startActivity(docIntent)
        }.isSuccess
        if (!openedDoc) {
            val hint = lastDownloadedFallbackDir?.absolutePath
                ?: AccountSessionLanguage.text("系统「文件管理 -> 下载」", "Files → Downloads", "File → Unduhan")
            showDownloadStatus(
                text = AccountSessionLanguage.text("请前往 $hint 查看已下载文件", "Find downloaded files in $hint", "Lihat file unduhan di $hint"),
                canOpen = lastDownloadedUri != null,
                showDir = false,
                isError = false,
                autoHide = true,
            )
        }
    }
}
