package com.fery.switchquickly

import android.content.Context
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.Uri
import app.tauri.plugin.Channel
import app.tauri.plugin.JSObject
import java.lang.ref.WeakReference
import java.util.concurrent.atomic.AtomicLong

data class AndroidAccountSessionSpec(
    val providerId: String,
    val providerName: String,
    val uuid: String,
    val alias: String,
    val autoAlias: Boolean,
    val entryUrl: String,
    val allowedHosts: List<String>,
    val timezone: String? = null,
    val timezoneInitScript: String? = null,
    val webviewTheme: String? = null,
    val proxyUrl: String? = null,
    val switchSeq: Long,
    val viewInstanceId: Long,
    val isColdStart: Boolean,
)

/**
 * Preferensi keamanan yang harus dibaca native (AccountWebActivity) tanpa
 * WebView pengelola. Frontend menyinkronkannya lewat payload command yang
 * sudah ada (android_extras_action: flag-secure / update-widget), karena
 * sumber aslinya (localStorage: maam_tp_vpn_required_v1, sq073_prefs_v1)
 * tidak bisa dibaca Kotlin.
 */
internal object NativeSecurityPrefs {
    const val PREFS = "native_security"
    const val KEY_VPN_REQUIRED = "vpn_required"
    const val KEY_VPN_BYPASS = "vpn_bypass_once"
    const val KEY_VPN_BYPASS_UNTIL = "vpn_bypass_until_ms"
    const val KEY_FLAG_SECURE = "flag_secure"
    const val KEY_DOWNLOAD_GALLERY = "download_gallery"
    const val KEY_AUTO_APPROVE = "auto_approve"
    const val KEY_AUTO_APPROVE_UNKNOWN = "auto_approve_unknown"
    const val KEY_DOWNLOAD_FOLDER_MODE = "download_folder_mode"
    const val KEY_DOWNLOAD_SUBFOLDER = "download_subfolder"
    const val KEY_DOWNLOAD_TREE_URI = "download_tree_uri"
    const val KEY_DOWNLOAD_TREE_LABEL = "download_tree_label"
    const val DEFAULT_DOWNLOAD_SUBFOLDER = "Switch Quickly"

    private fun prefs(context: Context) =
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    fun vpnRequired(context: Context): Boolean =
        prefs(context).getBoolean(KEY_VPN_REQUIRED, false)

    /** Bypass sekali kedaluwarsa di native juga (regresi 0.7.6 #2). */
    fun vpnBypass(context: Context): Boolean {
        val until = prefs(context).getLong(KEY_VPN_BYPASS_UNTIL, 0L)
        return prefs(context).getBoolean(KEY_VPN_BYPASS, false) &&
            until > System.currentTimeMillis()
    }

    fun flagSecure(context: Context): Boolean =
        prefs(context).getBoolean(KEY_FLAG_SECURE, false)

    /** Foto/video ke Galeri (default aktif); mati = semua ke Unduhan. */
    fun downloadGallery(context: Context): Boolean =
        prefs(context).getBoolean(KEY_DOWNLOAD_GALLERY, true)

    /** Auto approve izin di WebView akun (default mati, opt-in pengguna). */
    fun autoApprove(context: Context): Boolean =
        prefs(context).getBoolean(KEY_AUTO_APPROVE, false)

    fun autoApproveUnknown(context: Context): Boolean =
        prefs(context).getBoolean(KEY_AUTO_APPROVE_UNKNOWN, false)

    /** Tujuan folder unduhan WebView: gallery (default) | downloads | custom (SAF). */
    fun downloadFolderMode(context: Context): String {
        val mode = prefs(context).getString(KEY_DOWNLOAD_FOLDER_MODE, null)
        if (mode == "gallery" || mode == "downloads" || mode == "custom") return mode
        return if (downloadGallery(context)) "gallery" else "downloads"
    }

    /** Subfolder custom tersanitasi; kosong = tanpa subfolder. */
    fun downloadSubfolder(context: Context): String =
        sanitizeDownloadSubfolder(
            prefs(context).getString(KEY_DOWNLOAD_SUBFOLDER, DEFAULT_DOWNLOAD_SUBFOLDER)
        )

    fun downloadTreeUri(context: Context): String? =
        prefs(context).getString(KEY_DOWNLOAD_TREE_URI, null)?.takeIf { it.isNotBlank() }

    fun downloadTreeLabel(context: Context): String =
        prefs(context).getString(KEY_DOWNLOAD_TREE_LABEL, "") ?: ""

    fun setDownloadTree(context: Context, uri: String, label: String) {
        prefs(context).edit()
            .putString(KEY_DOWNLOAD_TREE_URI, uri)
            .putString(KEY_DOWNLOAD_TREE_LABEL, label)
            .putString(KEY_DOWNLOAD_FOLDER_MODE, "custom")
            .apply()
    }

    /** Cegah path traversal / karakter ilegal dari input subfolder. */
    fun sanitizeDownloadSubfolder(raw: String?): String =
        (raw ?: "").replace('\\', '/').split('/')
            .map { it.trim().replace(Regex("[<>:\"|?*\u0000-\u001f]"), "").trim('.', ' ') }
            .filter { it.isNotEmpty() && it != "." && it != ".." }
            .take(4).joinToString("/") { it.take(60) }

    /** Simpan hanya field yang benar-benar dikirim frontend (null = jangan ubah). */
    fun sync(context: Context, vpnRequired: Boolean?, vpnBypass: Boolean?, flagSecure: Boolean?,
             vpnBypassUntilMs: Long? = null, downloadGallery: Boolean? = null,
             autoApprove: Boolean? = null, autoApproveUnknown: Boolean? = null,
             downloadFolderMode: String? = null, downloadSubfolder: String? = null) {
        if (vpnRequired == null && vpnBypass == null && flagSecure == null && vpnBypassUntilMs == null && downloadGallery == null && autoApprove == null && autoApproveUnknown == null && downloadFolderMode == null && downloadSubfolder == null) return
        prefs(context).edit().apply {
            if (vpnRequired != null) putBoolean(KEY_VPN_REQUIRED, vpnRequired)
            if (vpnBypass != null) {
                putBoolean(KEY_VPN_BYPASS, vpnBypass)
                if (!vpnBypass) putLong(KEY_VPN_BYPASS_UNTIL, 0L)
            }
            if (vpnBypassUntilMs != null) {
                val cap = System.currentTimeMillis() + 10 * 60_000L
                putLong(KEY_VPN_BYPASS_UNTIL, minOf(vpnBypassUntilMs, cap))
            }
            if (flagSecure != null) putBoolean(KEY_FLAG_SECURE, flagSecure)
            if (downloadGallery != null) putBoolean(KEY_DOWNLOAD_GALLERY, downloadGallery)
            if (autoApprove != null) putBoolean(KEY_AUTO_APPROVE, autoApprove)
            if (autoApproveUnknown != null) putBoolean(KEY_AUTO_APPROVE_UNKNOWN, autoApproveUnknown)
            if (downloadFolderMode == "gallery" || downloadFolderMode == "downloads" || downloadFolderMode == "custom") {
                putString(KEY_DOWNLOAD_FOLDER_MODE, downloadFolderMode)
                putBoolean(KEY_DOWNLOAD_GALLERY, downloadFolderMode == "gallery")
            }
            if (downloadSubfolder != null) putString(KEY_DOWNLOAD_SUBFOLDER, sanitizeDownloadSubfolder(downloadSubfolder))
        }.apply()
    }

    /**
     * VPN aktif UNTUK APLIKASI INI: hanya jaringan default (activeNetwork).
     * Jangan scan allNetworks — VPN split-tunnel yang mengecualikan aplikasi
     * ini tetap muncul di sana padahal trafik kita direct (audit item 3).
     */
    fun isVpnActiveForApp(context: Context): Boolean = try {
        val cm = context.getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager
        val active = cm?.activeNetwork
        val caps = active?.let { cm.getNetworkCapabilities(it) }
        caps?.hasTransport(NetworkCapabilities.TRANSPORT_VPN) == true &&
            !caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_NOT_VPN)
    } catch (_: Throwable) {
        false
    }

    /** Gerbang wajib-VPN terpenuhi (tidak wajib, di-bypass sekali, atau VPN nyala). */
    fun vpnGateSatisfied(context: Context): Boolean =
        !vpnRequired(context) || vpnBypass(context) || isVpnActiveForApp(context)
}

object AccountSessionCoordinator {
    private val lock = Any()
    private val localViewBump = AtomicLong(1_000_000L)

    @Volatile
    private var pluginInitialized: Boolean = false
    private var eventChannel: Channel? = null
    private var pendingOAuthCallbackUrl: String? = null
    private var latestSwitchSeq: Long = 0L
    private var activeSpec: AndroidAccountSessionSpec? = null
    private var committedSpec: AndroidAccountSessionSpec? = null
    private var activityRef: WeakReference<AccountWebActivity>? = null

    fun setEventChannel(channel: Channel) {
        val queuedUrl: String?
        synchronized(lock) {
            pluginInitialized = true
            eventChannel = channel
            queuedUrl = pendingOAuthCallbackUrl
            pendingOAuthCallbackUrl = null
        }
        if (!queuedUrl.isNullOrEmpty()) {
            channel.send(
                JSObject().apply {
                    put("kind", "oauthCallback")
                    put("url", queuedUrl)
                },
            )
        }
    }

    fun attachActivity(activity: AccountWebActivity) {
        synchronized(lock) {
            activityRef = WeakReference(activity)
        }
    }

    fun currentActivity(): AccountWebActivity? = synchronized(lock) { activityRef?.get() }

    fun detachActivity(activity: AccountWebActivity) {
        synchronized(lock) {
            if (activityRef?.get() === activity) {
                activityRef = null
            }
        }
    }

    fun beginSession(spec: AndroidAccountSessionSpec): AccountWebActivity? {
        synchronized(lock) {
            if (spec.switchSeq < latestSwitchSeq) return null
            latestSwitchSeq = spec.switchSeq
            activeSpec = spec
            return activityRef?.get()
        }
    }

    fun currentActiveSpec(): AndroidAccountSessionSpec? {
        synchronized(lock) {
            return activeSpec
        }
    }

    fun recoverSpecOnActivityRecreate(): AndroidAccountSessionSpec? {
        synchronized(lock) {
            if (!pluginInitialized) {
                return null
            }
            val base = committedSpec ?: return null
            if (latestSwitchSeq != base.switchSeq) {
                emitRecreateRequestedLocked(latestSwitchSeq)
                return null
            }
            val refreshed = base.copy(viewInstanceId = localViewBump.incrementAndGet())
            activeSpec = refreshed
            committedSpec = refreshed
            return refreshed
        }
    }

    fun isCurrent(switchSeq: Long, viewInstanceId: Long): Boolean {
        synchronized(lock) {
            val cur = activeSpec ?: return false
            return latestSwitchSeq == switchSeq &&
                cur.switchSeq == switchSeq &&
                cur.viewInstanceId == viewInstanceId
        }
    }

    fun markCommittedAndReveal(switchSeq: Long, title: String) {
        val targetActivity: AccountWebActivity?
        val specSnapshot: AndroidAccountSessionSpec?
        synchronized(lock) {
            val cur = activeSpec
            if (cur == null || latestSwitchSeq != switchSeq || cur.switchSeq != switchSeq) {
                return
            }
            committedSpec = cur
            specSnapshot = cur
            targetActivity = activityRef?.get()
        }
        if (specSnapshot != null) {
            targetActivity?.revealCommittedSession(
                specSnapshot.switchSeq,
                specSnapshot.viewInstanceId,
                title,
            )
        }
    }

    fun invalidateAndClose(nextSeq: Long): AccountWebActivity? {
        synchronized(lock) {
            if (nextSeq < latestSwitchSeq) return null
            latestSwitchSeq = nextSeq
            activeSpec = null
            return activityRef?.get()
        }
    }

    fun isUuidActive(uuid: String): Boolean {
        synchronized(lock) {
            return activeSpec?.uuid == uuid
        }
    }

    fun hostMatchesAllowed(uri: Uri?, allowedHosts: List<String>): Boolean {
        if (uri == null || !uri.scheme.equals("https", ignoreCase = true)) {
            return false
        }
        val host = uri.host?.lowercase() ?: return false
        if (allowedHosts.any { it == "*" }) {
            return true
        }
        return allowedHosts.any { allowed ->
            val clean = allowed.lowercase()
            host == clean || host.endsWith(".$clean")
        }
    }

    fun isGoogleOAuthHost(uri: Uri?): Boolean {
        if (uri == null) return false
        val host = uri.host?.lowercase() ?: return false
        return host == "accounts.google.com" || host.endsWith(".accounts.google.com")
    }

    fun emitPageCommitVisible(spec: AndroidAccountSessionSpec, url: String) {
        val ch = synchronized(lock) {
            if (!isCurrent(spec.switchSeq, spec.viewInstanceId)) return
            eventChannel
        } ?: return

        val obj = JSObject().apply {
            put("kind", "pageCommitVisible")
            put("providerId", spec.providerId)
            put("uuid", spec.uuid)
            put("switchSeq", spec.switchSeq)
            put("viewInstanceId", spec.viewInstanceId)
            put("url", url)
        }
        ch.send(obj)
    }

    fun emitIdentityDetected(
        spec: AndroidAccountSessionSpec,
        identity: String,
        avatarUrl: String?,
        quotaText: String?,
        quotaPercent: Int?,
        quotaDetailJson: String?,
    ) {
        val ch = synchronized(lock) {
            if (!isCurrent(spec.switchSeq, spec.viewInstanceId)) return
            if (identity.isNotEmpty() && activeSpec?.autoAlias == true) {
                activeSpec = activeSpec?.copy(autoAlias = false, alias = identity)
                committedSpec = committedSpec?.copy(autoAlias = false, alias = identity)
            }
            eventChannel
        } ?: return

        val obj = JSObject().apply {
            put("kind", "identityDetected")
            put("providerId", spec.providerId)
            put("uuid", spec.uuid)
            put("switchSeq", spec.switchSeq)
            put("viewInstanceId", spec.viewInstanceId)
            put("identity", identity)
            if (!avatarUrl.isNullOrEmpty()) put("avatarUrl", avatarUrl)
            if (!quotaText.isNullOrEmpty()) put("quotaText", quotaText)
            if (quotaPercent != null) put("quotaPercent", quotaPercent)
            if (!quotaDetailJson.isNullOrEmpty()) put("quotaDetailJson", quotaDetailJson)
        }
        ch.send(obj)
    }

    fun emitSessionFailed(switchSeq: Long, viewInstanceId: Long, reason: String) {
        val ch = synchronized(lock) {
            if (activeSpec?.switchSeq == switchSeq && activeSpec?.viewInstanceId == viewInstanceId) {
                activeSpec = null
            }
            eventChannel
        } ?: return

        val obj = JSObject().apply {
            put("kind", "sessionFailed")
            put("switchSeq", switchSeq)
            put("viewInstanceId", viewInstanceId)
            put("reason", reason)
        }
        ch.send(obj)
    }

    fun emitActivityClosed(switchSeq: Long, viewInstanceId: Long) {
        val ch = synchronized(lock) {
            if (activeSpec?.switchSeq == switchSeq && activeSpec?.viewInstanceId == viewInstanceId) {
                activeSpec = null
            }
            eventChannel
        } ?: return

        val obj = JSObject().apply {
            put("kind", "activityClosed")
            put("switchSeq", switchSeq)
            put("viewInstanceId", viewInstanceId)
        }
        ch.send(obj)
    }

    fun emitExternalAuthUnavailable(switchSeq: Long, viewInstanceId: Long, reason: String, url: String? = null) {
        val ch = synchronized(lock) {
            if (!isCurrent(switchSeq, viewInstanceId)) return
            eventChannel
        } ?: return

        val obj = JSObject().apply {
            put("kind", "externalAuthUnavailable")
            put("switchSeq", switchSeq)
            put("viewInstanceId", viewInstanceId)
            put("reason", reason)
            if (!url.isNullOrEmpty()) put("url", url)
        }
        ch.send(obj)
    }

    fun emitOAuthCallback(url: String) {
        if (url.isBlank()) return
        val ch = synchronized(lock) {
            val existing = eventChannel
            if (existing == null) {
                pendingOAuthCallbackUrl = url
            }
            existing
        } ?: return
        ch.send(
            JSObject().apply {
                put("kind", "oauthCallback")
                put("url", url)
            },
        )
    }

    private fun emitRecreateRequestedLocked(previousSwitchSeq: Long) {
        val ch = eventChannel ?: return
        val obj = JSObject().apply {
            put("kind", "recreateRequested")
            put("previousSwitchSeq", previousSwitchSeq)
        }
        ch.send(obj)
    }

    fun emitUpdateProgress(
        stage: String,
        downloaded: Long,
        total: Long?,
        percent: Int?,
        message: String,
    ) {
        val ch = synchronized(lock) { eventChannel } ?: return
        val obj = JSObject().apply {
            put("kind", "updateProgress")
            put("stage", stage)
            put("downloaded", downloaded)
            if (total != null) put("total", total)
            if (percent != null) put("percent", percent)
            put("message", message)
        }
        ch.send(obj)
    }

    fun emitSessionLoggedOut(spec: AndroidAccountSessionSpec) {
        val ch = synchronized(lock) {
            if (!isCurrent(spec.switchSeq, spec.viewInstanceId)) return
            eventChannel
        } ?: return

        val obj = JSObject().apply {
            put("kind", "sessionLoggedOut")
            put("providerId", spec.providerId)
            put("uuid", spec.uuid)
            put("switchSeq", spec.switchSeq)
            put("viewInstanceId", spec.viewInstanceId)
        }
        ch.send(obj)
    }
}
