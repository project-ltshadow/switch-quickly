package com.fery.switchquickly

import android.app.Activity
import android.content.ClipData
import android.content.ClipDescription
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.PersistableBundle
import android.os.Process
import android.provider.DocumentsContract
import android.provider.OpenableColumns
import android.provider.Settings
import android.view.View
import android.view.ViewGroup
import android.webkit.WebView
import androidx.browser.customtabs.CustomTabsClient
import androidx.browser.customtabs.CustomTabsIntent
import androidx.core.content.FileProvider
import androidx.webkit.ProfileStore
import androidx.webkit.WebViewFeature
import androidx.activity.result.ActivityResult
import app.tauri.annotation.ActivityCallback
import app.tauri.annotation.Command
import app.tauri.annotation.InvokeArg
import app.tauri.annotation.TauriPlugin
import app.tauri.plugin.Channel
import app.tauri.plugin.Invoke
import app.tauri.plugin.JSArray
import app.tauri.plugin.JSObject
import app.tauri.plugin.Plugin
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest
import java.util.Locale
import java.util.concurrent.atomic.AtomicInteger
import kotlin.concurrent.thread

internal object AccountSessionLanguage {
    @Volatile
    var language: String = when (Locale.getDefault().language) {
        "zh" -> "zh-CN"
        "id", "in" -> "id"
        else -> "en"
    }

    val english: Boolean get() = language != "zh-CN"

    fun text(chinese: String, english: String, indonesian: String = english): String =
        when (language) {
            "id" -> indonesian
            "zh-CN" -> chinese
            else -> english
        }
}

@InvokeArg
class UiLanguageArgs {
    var english: Boolean = false
    var language: String? = null
}

@InvokeArg
class SubscribeEventsArgs {
    lateinit var channel: Channel
}

@InvokeArg
class OpenSessionArgs {
    var providerId: String = ""
    var providerName: String = ""
    var uuid: String = ""
    var alias: String = ""
    var autoAlias: Boolean = false
    var entryUrl: String = ""
    var allowedHosts: Array<String> = emptyArray()
    var proxyUrl: String? = null
    var timezone: String? = null
    var timezoneInitScript: String? = null
    var webviewTheme: String? = null
    var switchSeq: Long = 0L
    var viewInstanceId: Long = 0L
    var isColdStart: Boolean = false
}

@InvokeArg
class UpdateTitleArgs {
    var switchSeq: Long = 0L
    var title: String = ""
}

@InvokeArg
class CloseSessionArgs {
    var switchSeq: Long = 0L
}

@InvokeArg
class DeleteProfileArgs {
    var uuid: String = ""
}

@InvokeArg
class CopyProfileCookieArgs {
    var uuid: String = ""
    var url: String = ""
    var text: String? = null
}

@InvokeArg
class MobileCookieSpecArg {
    var name: String = ""
    var value: String = ""
    var domain: String = ""
    var path: String = "/"
    var secure: Boolean = true
    var httpOnly: Boolean = false
    var sameSite: String? = null
    var maxAgeSecs: Long? = null
}

@InvokeArg
class ImportProfileCookiesArgs {
    var uuid: String = ""
    var url: String = ""
    var cookies: Array<String> = emptyArray()
    var cookieSpecs: Array<MobileCookieSpecArg> = emptyArray()
}

@InvokeArg
class ExportProfileCookiesArgs {
    var uuid: String = ""
    var allowedHosts: Array<String> = emptyArray()
    var urls: Array<String> = emptyArray()
}

@InvokeArg
class OpenExternalUrlArgs {
    var url: String = ""
}

@InvokeArg
class FetchTextArgs {
    var url: String = ""
    var userAgent: String = ""
    var accept: String? = null
}

@InvokeArg
class HttpRequestArgs {
    var method: String = "GET"
    var url: String = ""
    var headers: Map<String, String>? = null
    var body: String? = null
}

@InvokeArg
class DownloadApkArgs {
    var url: String = ""
    var sha256: String? = null
    var filename: String = ""
    var userAgent: String = ""
}


@InvokeArg
class AndroidExtrasArgs {
    var text: String = ""
    var enabled: Boolean = false
    var title: String = ""
    var subtitle: String = ""
    // Sinkron preferensi gerbang ke native (null = tidak diubah). Frontend
    // mengirimnya di payload flag-secure/update-widget yang sudah ada.
    var vpnRequired: Boolean? = null
    var vpnBypass: Boolean? = null
    var vpnBypassUntilMs: Long? = null
    var downloadGallery: Boolean? = null
    var autoApprove: Boolean? = null
    var autoApproveUnknown: Boolean? = null
    var downloadFolderMode: String? = null
    var downloadSubfolder: String? = null
}

@InvokeArg
class OverlayBubbleArgs {
    var accountsJson: String = "[]"
    var vpnText: String = ""
    var quotaText: String = ""
    var opacity: Double = 1.0
    var sizeDp: Int = 56
    // true hanya saat pengguna eksplisit menyalakan dari pengaturan; payload
    // sinkron berkala tidak boleh menghidupkan bubble yang dimatikan pengguna.
    var userEnable: Boolean = false
}

@InvokeArg
class WireGuardImportArgs {
    var name: String = ""
    var config: String = ""
}

@TauriPlugin
class AccountSessionPlugin(private val activity: Activity) : Plugin(activity) {
    @Volatile
    private var lastDownloadedUrl: String? = null

    @Volatile
    private var lastDownloadedPath: String? = null

    @Command
    fun setUiLanguage(invoke: Invoke) {
        val args = invoke.parseArgs(UiLanguageArgs::class.java)
        AccountSessionLanguage.language =
            args.language ?: if (args.english) "en" else "zh-CN"
        invoke.resolve(JSObject())
    }

    @Command
    fun subscribeEvents(invoke: Invoke) {
        val args = invoke.parseArgs(SubscribeEventsArgs::class.java)
        AccountSessionCoordinator.setEventChannel(args.channel)
        invoke.resolve(JSObject())
    }

    @Command
    fun checkCapabilities(invoke: Invoke) {
        activity.runOnUiThread {
            try {
                val supported = WebViewFeature.isFeatureSupported(WebViewFeature.MULTI_PROFILE)
                val profiles = JSArray()
                if (supported) {
                    for (name in ProfileStore.getInstance().allProfileNames) {
                        profiles.put(name)
                    }
                }
                val ret = JSObject().apply {
                    put("multiProfileSupported", supported)
                    put("profileNames", profiles)
                }
                invoke.resolve(ret)
            } catch (t: Throwable) {
                invoke.reject(t.message ?: AccountSessionLanguage.text("检测 Android WebView 能力异常", "Failed to check Android WebView capabilities", "Gagal memeriksa kemampuan WebView Android"))
            }
        }
    }

    @Command
    fun openAccountSession(invoke: Invoke) {
        try {
            val args = invoke.parseArgs(OpenSessionArgs::class.java)
            activity.runOnUiThread {
                try {
                    if (!WebViewFeature.isFeatureSupported(WebViewFeature.MULTI_PROFILE)) {
                        invoke.reject(AccountSessionLanguage.text("系统 WebView 不支持 MULTI_PROFILE", "System WebView does not support MULTI_PROFILE", "WebView sistem tidak mendukung MULTI_PROFILE"))
                        return@runOnUiThread
                    }
                    if (args.isColdStart) {
                        val allNames = ProfileStore.getInstance().allProfileNames
                        if (!allNames.contains(args.uuid)) {
                            invoke.reject(AccountSessionLanguage.text("已提交账号的 Profile 不存在", "Submitted account profile does not exist", "Profil akun yang dikirim tidak ada"))
                            return@runOnUiThread
                        }
                    }

                    val spec = AndroidAccountSessionSpec(
                        providerId = args.providerId,
                        providerName = args.providerName,
                        uuid = args.uuid,
                        alias = args.alias,
                        autoAlias = args.autoAlias,
                        entryUrl = args.entryUrl,
                        allowedHosts = args.allowedHosts.toList(),
                        timezone = args.timezone,
                        timezoneInitScript = args.timezoneInitScript,
                        webviewTheme = args.webviewTheme,
                        proxyUrl = args.proxyUrl,
                        switchSeq = args.switchSeq,
                        viewInstanceId = args.viewInstanceId,
                        isColdStart = args.isColdStart,
                    )

                    val existing = AccountSessionCoordinator.beginSession(spec)
                    if (!AccountSessionCoordinator.isCurrent(spec.switchSeq, spec.viewInstanceId)) {
                        invoke.reject(AccountSessionLanguage.text("切换请求已过期", "Switch request expired", "Permintaan pindah kedaluwarsa"))
                        return@runOnUiThread
                    }
                    if (existing != null && !existing.isFinishing && !existing.isDestroyed) {
                        existing.bindSessionSpec(spec)
                    } else {
                        val intent = Intent(activity, AccountWebActivity::class.java).apply {
                            addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP)
                        }
                        activity.startActivity(intent)
                    }
                    invoke.resolve(JSObject())
                } catch (t: Throwable) {
                    invoke.reject(AccountSessionLanguage.text("打开账号会话失败: ${t.message ?: t.javaClass.simpleName}", "Failed to open account session: ${t.message ?: t.javaClass.simpleName}", "Gagal membuka sesi akun: ${t.message ?: t.javaClass.simpleName}"))
                }
            }
        } catch (t: Throwable) {
            invoke.reject(AccountSessionLanguage.text("打开账号会话失败: ${t.message ?: t.javaClass.simpleName}", "Failed to open account session: ${t.message ?: t.javaClass.simpleName}", "Gagal membuka sesi akun: ${t.message ?: t.javaClass.simpleName}"))
        }
    }

    @Command
    fun updateAccountTitle(invoke: Invoke) {
        val args = invoke.parseArgs(UpdateTitleArgs::class.java)
        activity.runOnUiThread {
            AccountSessionCoordinator.markCommittedAndReveal(args.switchSeq, args.title)
            invoke.resolve(JSObject())
        }
    }

    @Command
    fun closeActiveSession(invoke: Invoke) {
        val args = invoke.parseArgs(CloseSessionArgs::class.java)
        activity.runOnUiThread {
            val previous = AccountSessionCoordinator.currentActiveSpec()
            val act = AccountSessionCoordinator.invalidateAndClose(args.switchSeq)
            act?.closeAndFinishFromManager(keepPage = previous != null && args.switchSeq > previous.switchSeq)
            invoke.resolve(JSObject())
        }
    }

    @Command
    fun deleteProfile(invoke: Invoke) {
        val args = invoke.parseArgs(DeleteProfileArgs::class.java)
        activity.runOnUiThread {
            try {
                if (!WebViewFeature.isFeatureSupported(WebViewFeature.MULTI_PROFILE)) {
                    invoke.resolve(JSObject())
                    return@runOnUiThread
                }
                if (AccountSessionCoordinator.isUuidActive(args.uuid)) {
                    invoke.reject(AccountSessionLanguage.text("目标 Profile 视图尚未销毁", "Target profile view not yet destroyed", "Tampilan profil tujuan belum dihancurkan"))
                    return@runOnUiThread
                }
                RecentAccountPages.discardProfile(args.uuid)
                val store = ProfileStore.getInstance()
                if (store.allProfileNames.contains(args.uuid)) {
                    val deleted = store.deleteProfile(args.uuid)
                    if (!deleted) {
                        invoke.reject(AccountSessionLanguage.text("系统 Profile 正在被占用，待下次启动重试", "System profile is in use; retry on next launch", "Profil sistem sedang dipakai; coba lagi saat aplikasi dibuka berikutnya"))
                        return@runOnUiThread
                    }
                }
                invoke.resolve(JSObject())
            } catch (t: Throwable) {
                invoke.reject(t.message ?: AccountSessionLanguage.text("删除 Android Profile 失败", "Failed to delete Android profile", "Gagal menghapus profil Android"))
            }
        }
    }

    @Command
    fun copyProfileCookie(invoke: Invoke) {
        val args = invoke.parseArgs(CopyProfileCookieArgs::class.java)
        activity.runOnUiThread {
            try {
                val cookies = if (!args.text.isNullOrEmpty()) {
                    args.text!!
                } else {
                    if (!WebViewFeature.isFeatureSupported(WebViewFeature.MULTI_PROFILE)) {
                        invoke.reject(AccountSessionLanguage.text("系统 WebView 不支持 MULTI_PROFILE", "System WebView does not support MULTI_PROFILE", "WebView sistem tidak mendukung MULTI_PROFILE"))
                        return@runOnUiThread
                    }
                    ProfileStore.getInstance().getProfile(args.uuid)
                        ?.cookieManager?.getCookie(args.url)
                }
                if (cookies.isNullOrEmpty()) {
                    invoke.reject(AccountSessionLanguage.text("该账号暂无可复制的 Cookie，请先登录", "No cookie to copy for this account; sign in first", "Belum ada cookie untuk disalin; masuk dulu"))
                    return@runOnUiThread
                }
                val clipboard = activity.getSystemService(ClipboardManager::class.java)
                if (clipboard == null) {
                    invoke.reject(AccountSessionLanguage.text("无法写入系统剪贴板，请重试", "Cannot write to clipboard; retry", "Tidak bisa menulis ke clipboard; coba lagi"))
                    return@runOnUiThread
                }
                val clip = ClipData.newPlainText("Cookie", cookies)
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                    clip.description.extras = PersistableBundle().apply {
                        putBoolean(ClipDescription.EXTRA_IS_SENSITIVE, true)
                    }
                }
                clipboard.setPrimaryClip(clip)
                invoke.resolve(JSObject())
            } catch (error: Exception) {
                invoke.reject(AccountSessionLanguage.text("复制 Cookie 失败，请稍后重试", "Failed to copy cookie; retry later", "Gagal menyalin cookie; coba lagi nanti"))
            }
        }
    }

    @Command
    fun importProfileCookies(invoke: Invoke) {
        val args = invoke.parseArgs(ImportProfileCookiesArgs::class.java)
        activity.runOnUiThread {
            try {
                if (!WebViewFeature.isFeatureSupported(WebViewFeature.MULTI_PROFILE)) {
                    invoke.reject(AccountSessionLanguage.text("系统 WebView 不支持 MULTI_PROFILE", "System WebView does not support MULTI_PROFILE", "WebView sistem tidak mendukung MULTI_PROFILE"))
                    return@runOnUiThread
                }
                val cookieManager = ProfileStore.getInstance().getOrCreateProfile(args.uuid).cookieManager
                cookieManager.setAcceptCookie(true)
                val pairs = ArrayList<Pair<String, String>>()
                if (args.cookieSpecs.isNotEmpty()) {
                    for (spec in args.cookieSpecs) {
                        val name = spec.name.trim()
                        if (name.isEmpty()) continue
                        val rawDom = spec.domain.trim().lowercase()
                        val bareHost = rawDom.trimStart('.')
                        val targetUrl = if (bareHost.isNotEmpty() && !bareHost.contains('/') && !bareHost.contains(' ')) {
                            "https://$bareHost/"
                        } else {
                            args.url
                        }
                        val path = spec.path.ifBlank { "/" }
                        val maxAge = (spec.maxAgeSecs ?: 604800L).coerceIn(60L, 365L * 86400L)
                        val sb = StringBuilder()
                        sb.append(name).append('=').append(spec.value)
                        if (!name.startsWith("__Host-") && rawDom.startsWith(".")) {
                            sb.append("; Domain=").append(rawDom)
                        }
                        sb.append("; Path=").append(path)
                        sb.append("; Max-Age=").append(maxAge)
                        if (spec.secure) sb.append("; Secure")
                        if (spec.httpOnly) sb.append("; HttpOnly")
                        when (spec.sameSite?.trim()?.lowercase()) {
                            "lax" -> sb.append("; SameSite=Lax")
                            "strict" -> sb.append("; SameSite=Strict")
                            "none", "no_restriction" -> sb.append("; SameSite=None")
                        }
                        pairs.add(Pair(targetUrl, sb.toString()))
                    }
                } else {
                    for (header in args.cookies) {
                        if (header.isNotBlank()) {
                            val targetUrl = resolveCookieTargetUrl(header, args.url)
                            pairs.add(Pair(targetUrl, header))
                        }
                    }
                }
                if (pairs.isEmpty()) {
                    invoke.reject(AccountSessionLanguage.text("未生成可写入 Android 容器的 Cookie，请检查格式", "No cookie could be written; check the format", "Tidak ada cookie yang bisa ditulis; periksa formatnya"))
                    return@runOnUiThread
                }
                RecentAccountPages.discardProfile(args.uuid)
                val remaining = AtomicInteger(pairs.size)
                for ((targetUrl, header) in pairs) {
                    cookieManager.setCookie(targetUrl, header) {
                        if (remaining.decrementAndGet() == 0) {
                            cookieManager.flush()
                            invoke.resolve(JSObject())
                        }
                    }
                }
            } catch (error: Exception) {
                invoke.reject(AccountSessionLanguage.text("导入 Cookie 失败，请检查格式后重试", "Failed to import cookie; check format and retry", "Gagal mengimpor cookie; periksa format lalu coba lagi"))
            }
        }
    }

    private fun resolveCookieTargetUrl(header: String, fallbackUrl: String): String {
        val parts = header.split(';')
        for (i in 1 until parts.size) {
            val kv = parts[i].trim()
            if (kv.startsWith("domain=", ignoreCase = true)) {
                val rawDomain = kv.substring(7).trim().trim('.', ' ', '"')
                if (rawDomain.isNotEmpty() && !rawDomain.contains('/') && !rawDomain.contains(' ')) {
                    return "https://$rawDomain/"
                }
            }
        }
        return fallbackUrl
    }

    @Command
    fun exportProfileCookies(invoke: Invoke) {
        val args = invoke.parseArgs(ExportProfileCookiesArgs::class.java)
        activity.runOnUiThread {
            try {
                if (!WebViewFeature.isFeatureSupported(WebViewFeature.MULTI_PROFILE)) {
                    invoke.reject(AccountSessionLanguage.text("系统 WebView 不支持 MULTI_PROFILE", "System WebView does not support MULTI_PROFILE", "WebView sistem tidak mendukung MULTI_PROFILE"))
                    return@runOnUiThread
                }
                val cookieManager = ProfileStore.getInstance().getProfile(args.uuid)?.cookieManager
                val arr = JSArray()
                val allowedSet = args.allowedHosts
                    .map { it.trim().trimStart('.').lowercase() }
                    .filter { it.isNotEmpty() }
                    .toSet()
                if (cookieManager != null) {
                    val seen = HashSet<String>()
                    for (rawUrl in args.urls) {
                        val u = rawUrl.trim()
                        if (u.isEmpty()) continue
                        val host = try {
                            Uri.parse(u).host?.lowercase()?.trimStart('.') ?: ""
                        } catch (_: Exception) {
                            ""
                        }
                        if (host.isEmpty()) continue
                        val rawCookie = cookieManager.getCookie(u) ?: continue
                        for (pair in rawCookie.split(';')) {
                            val trimmed = pair.trim()
                            val eqIdx = trimmed.indexOf('=')
                            if (eqIdx <= 0) continue
                            val name = trimmed.substring(0, eqIdx).trim()
                            val value = trimmed.substring(eqIdx + 1).trim()
                            if (name.isEmpty()) continue
                            val dedupKey = "$host|$name"
                            if (!seen.add(dedupKey)) continue
                            val exportedDomain = if (!name.startsWith("__Host-") && allowedSet.contains(host)) {
                                ".$host"
                            } else {
                                host
                            }
                            val item = JSObject().apply {
                                put("name", name)
                                put("value", value)
                                put("domain", exportedDomain)
                                put("path", "/")
                                put("secure", u.startsWith("https://", ignoreCase = true))
                                put("httpOnly", false)
                                put("maxAgeSecs", 604800L)
                            }
                            arr.put(item)
                        }
                    }
                }
                val ret = JSObject().apply {
                    put("cookies", arr)
                }
                invoke.resolve(ret)
            } catch (error: Exception) {
                invoke.reject(AccountSessionLanguage.text("导出 Cookie 失败，请稍后重试", "Failed to export cookie; retry later", "Gagal mengekspor cookie; coba lagi nanti"))
            }
        }
    }

    @Command
    fun openExternalUrl(invoke: Invoke) {
        val args = invoke.parseArgs(OpenExternalUrlArgs::class.java)
        activity.runOnUiThread {
            try {
                val uri = Uri.parse(args.url)
                val scheme = uri.scheme?.lowercase() ?: ""
                if (scheme != "http" && scheme != "https") {
                    invoke.reject(AccountSessionLanguage.text("仅允许打开 http/https 外部链接", "Only http/https external links are allowed", "Hanya tautan eksternal http/https yang diizinkan"))
                    return@runOnUiThread
                }
                val intent = Intent(Intent.ACTION_VIEW, uri).apply {
                    addCategory(Intent.CATEGORY_BROWSABLE)
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                activity.startActivity(intent)
                invoke.resolve(JSObject())
            } catch (t: Throwable) {
                invoke.reject(t.message ?: AccountSessionLanguage.text("无法调用系统浏览器打开链接", "Cannot open link in system browser", "Tidak bisa membuka tautan di browser sistem"))
            }
        }
    }

    @Command
    fun openAuthTab(invoke: Invoke) {
        val args = invoke.parseArgs(OpenExternalUrlArgs::class.java)
        activity.runOnUiThread {
            try {
                val uri = Uri.parse(args.url)
                val scheme = uri.scheme?.lowercase() ?: ""
                if (scheme != "http" && scheme != "https") {
                    invoke.reject(AccountSessionLanguage.text("仅允许打开 http/https 授权链接", "Only http/https sign-in links are allowed", "Hanya tautan masuk http/https yang diizinkan"))
                    return@runOnUiThread
                }
                val customTabPkg = runCatching {
                    CustomTabsClient.getPackageName(activity, null)
                }.getOrNull()
                val customTabsIntent = CustomTabsIntent.Builder()
                    .setShowTitle(true)
                    .setShareState(CustomTabsIntent.SHARE_STATE_OFF)
                    .setInstantAppsEnabled(false)
                    .build()
                if (!customTabPkg.isNullOrBlank()) {
                    customTabsIntent.intent.`package` = customTabPkg
                }
                try {
                    customTabsIntent.launchUrl(activity, uri)
                } catch (_: Throwable) {
                    val fallback = Intent(Intent.ACTION_VIEW, uri).apply {
                        addCategory(Intent.CATEGORY_BROWSABLE)
                    }
                    activity.startActivity(fallback)
                }
                invoke.resolve(JSObject())
            } catch (t: Throwable) {
                invoke.reject(t.message ?: AccountSessionLanguage.text("无法打开授权弹窗", "Cannot open sign-in popup", "Tidak bisa membuka popup masuk"))
            }
        }
    }

    @Command
    fun fetchText(invoke: Invoke) {
        val args = invoke.parseArgs(FetchTextArgs::class.java)
        thread(name = "maam-update-fetch") {
            var conn: HttpURLConnection? = null
            try {
                conn = openHttpConnection(args.url, args.userAgent, args.accept, 20_000)
                val status = conn.responseCode
                val stream = if (status in 200..299) conn.inputStream else conn.errorStream
                val body = if (stream != null) {
                    stream.use { input ->
                        val out = ByteArrayOutputStream()
                        val buf = ByteArray(8192)
                        var totalRead = 0
                        while (true) {
                            val n = input.read(buf)
                            if (n <= 0) break
                            totalRead += n
                            if (totalRead > 2 * 1024 * 1024) {
                                throw IllegalStateException(AccountSessionLanguage.text("响应内容过大", "Response too large", "Respons terlalu besar"))
                            }
                            out.write(buf, 0, n)
                        }
                        out.toString(Charsets.UTF_8.name())
                    }
                } else {
                    ""
                }
                val ret = JSObject().apply {
                    put("status", status)
                    put("body", body)
                }
                invoke.resolve(ret)
            } catch (t: Throwable) {
                invoke.reject(t.message ?: AccountSessionLanguage.text("网络请求失败", "Network request failed", "Permintaan jaringan gagal"))
            } finally {
                conn?.disconnect()
            }
        }
    }

    @Command
    fun httpRequest(invoke: Invoke) {
        val args = invoke.parseArgs(HttpRequestArgs::class.java)
        thread(name = "maam-relay-http") {
            var conn: HttpURLConnection? = null
            try {
                val method = args.method.uppercase()
                if (method !in setOf("GET", "POST", "PUT", "DELETE", "HEAD", "OPTIONS")) {
                    throw IllegalArgumentException(AccountSessionLanguage.text("不支持的 HTTP 方法", "Unsupported HTTP method", "Metode HTTP tidak didukung"))
                }
                val parsed = URL(args.url)
                val allowLocalHttp =
                    parsed.protocol.equals("http", ignoreCase = true) && isPrivateOrLocalHost(parsed.host ?: "")
                if (!parsed.protocol.equals("https", ignoreCase = true) && !allowLocalHttp) {
                    throw IllegalArgumentException(AccountSessionLanguage.text("仅允许 HTTPS 或局域网内网 WebDAV 地址", "Only HTTPS or LAN WebDAV addresses are allowed", "Hanya alamat WebDAV HTTPS atau jaringan lokal yang diizinkan"))
                }
                conn = (parsed.openConnection() as HttpURLConnection).apply {
                    instanceFollowRedirects = false
                    connectTimeout = 15_000
                    readTimeout = 30_000
                    requestMethod = method
                    useCaches = false
                    args.headers?.forEach { (k, v) ->
                        setRequestProperty(k, v)
                    }
                    if (args.body != null && (method == "POST" || method == "PUT")) {
                        doOutput = true
                        val bytes = args.body!!.toByteArray(Charsets.UTF_8)
                        setFixedLengthStreamingMode(bytes.size)
                        outputStream.use { it.write(bytes) }
                    }
                }
                val status = conn.responseCode
                val stream = if (status in 200..299) conn.inputStream else conn.errorStream
                val body = if (stream != null) {
                    stream.use { input ->
                        val out = ByteArrayOutputStream()
                        val buf = ByteArray(8192)
                        var totalRead = 0
                        while (true) {
                            val n = input.read(buf)
                            if (n <= 0) break
                            totalRead += n
                            if (totalRead > 16 * 1024 * 1024) {
                                throw IllegalStateException(AccountSessionLanguage.text("响应内容过大", "Response too large", "Respons terlalu besar"))
                            }
                            out.write(buf, 0, n)
                        }
                        out.toString(Charsets.UTF_8.name())
                    }
                } else {
                    ""
                }
                val ret = JSObject().apply {
                    put("status", status)
                    put("body", body)
                }
                invoke.resolve(ret)
            } catch (t: Throwable) {
                invoke.reject(t.message ?: AccountSessionLanguage.text("网络请求失败", "Network request failed", "Permintaan jaringan gagal"))
            } finally {
                conn?.disconnect()
            }
        }
    }

    private fun isPrivateOrLocalHost(host: String): Boolean {
        val lower = host.trim().lowercase()
        if (lower == "localhost" || lower.endsWith(".local") || lower == "127.0.0.1" || lower == "::1" || lower == "[::1]") {
            return true
        }
        val parts = lower.split(".").mapNotNull { it.toIntOrNull() }
        if (parts.size != 4 || parts.any { it !in 0..255 }) {
            return false
        }
        if (parts[0] == 10 || parts[0] == 127) return true
        if (parts[0] == 192 && parts[1] == 168) return true
        if (parts[0] == 172 && parts[1] in 16..31) return true
        if (parts[0] == 169 && parts[1] == 254) return true
        return false
    }

    @Command
    fun downloadAndInstallApk(invoke: Invoke) {
        val args = invoke.parseArgs(DownloadApkArgs::class.java)
        thread(name = "maam-update-apk") {
            var conn: HttpURLConnection? = null
            val rawName = args.filename.substringAfterLast('/').substringAfterLast('\\').trim()
            val safeName = rawName
                .replace(Regex("""[^A-Za-z0-9._-]"""), "_")
                .trimStart('.')
                .ifEmpty { "update.apk" }
                .let { if (it.endsWith(".apk", ignoreCase = true)) it else "$it.apk" }
            val updatesDir = File(activity.cacheDir, "updates").apply { mkdirs() }
            val targetFile = File(updatesDir, safeName)
            val partFile = File(updatesDir, "$safeName.part")
            val expectedSha = args.sha256?.trim()?.lowercase()?.takeIf { it.isNotEmpty() }

            try {
                val canReuse = targetFile.exists() && targetFile.length() > 0L && (
                    (expectedSha != null && computeSha256Hex(targetFile) == expectedSha) ||
                        (expectedSha == null && lastDownloadedUrl == args.url && lastDownloadedPath == targetFile.absolutePath)
                )

                if (!canReuse) {
                    AccountSessionCoordinator.emitUpdateProgress(
                        stage = "downloading",
                        downloaded = 0L,
                        total = null,
                        percent = 0,
                        message = AccountSessionLanguage.text("正在连接下载服务器...", "Connecting to download server...", "Menghubungkan ke server unduhan..."),
                    )
                    conn = openHttpConnection(args.url, args.userAgent, null, 60_000)
                    val status = conn.responseCode
                    if (status !in 200..299) {
                        throw IllegalStateException(AccountSessionLanguage.text("下载更新包失败（HTTP $status）", "Failed to download update package (HTTP $status)", "Gagal mengunduh paket pembaruan (HTTP $status)"))
                    }
                    val totalBytes = conn.contentLengthLong.takeIf { it > 0L }
                    val digest = MessageDigest.getInstance("SHA-256")
                    var downloaded = 0L
                    var lastEmitTime = 0L
                    var lastEmitPercent = -1

                    if (partFile.exists()) {
                        partFile.delete()
                    }
                    conn.inputStream.use { input ->
                        FileOutputStream(partFile).use { output ->
                            val buf = ByteArray(16 * 1024)
                            while (true) {
                                val n = input.read(buf)
                                if (n <= 0) break
                                output.write(buf, 0, n)
                                digest.update(buf, 0, n)
                                downloaded += n
                                val pct = totalBytes?.let { ((downloaded * 100L) / it).toInt().coerceIn(0, 100) }
                                val now = System.currentTimeMillis()
                                if (now - lastEmitTime >= 150L || (pct != null && pct != lastEmitPercent)) {
                                    lastEmitTime = now
                                    if (pct != null) lastEmitPercent = pct
                                    AccountSessionCoordinator.emitUpdateProgress(
                                        stage = "downloading",
                                        downloaded = downloaded,
                                        total = totalBytes,
                                        percent = pct,
                                        message = AccountSessionLanguage.text("正在下载安装包...", "Downloading installer...", "Mengunduh paket instalasi..."),
                                    )
                                }
                            }
                            output.fd.sync()
                        }
                    }

                    AccountSessionCoordinator.emitUpdateProgress(
                        stage = "verifying",
                        downloaded = downloaded,
                        total = totalBytes,
                        percent = 100,
                        message = AccountSessionLanguage.text("正在校验安装包完整性...", "Verifying installer integrity...", "Memverifikasi integritas paket instalasi..."),
                    )
                    val actualSha = digest.digest().joinToString("") { "%02x".format(it) }
                    if (expectedSha != null && actualSha != expectedSha) {
                        partFile.delete()
                        throw IllegalStateException(AccountSessionLanguage.text("安装包 SHA-256 校验失败，请重试", "Installer SHA-256 verification failed; retry", "Verifikasi SHA-256 paket instalasi gagal; coba lagi"))
                    }

                    if (targetFile.exists()) {
                        targetFile.delete()
                    }
                    if (!partFile.renameTo(targetFile)) {
                        FileInputStream(partFile).use { input ->
                            FileOutputStream(targetFile).use { output ->
                                input.copyTo(output)
                                output.fd.sync()
                            }
                        }
                        partFile.delete()
                    }

                    updatesDir.listFiles()?.forEach { f ->
                        if (f.name != targetFile.name) {
                            f.delete()
                        }
                    }
                    lastDownloadedUrl = args.url
                    lastDownloadedPath = targetFile.absolutePath
                }

                activity.runOnUiThread {
                    try {
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !activity.packageManager.canRequestPackageInstalls()) {
                            val permIntent = Intent(
                                Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                                Uri.parse("package:${activity.packageName}"),
                            ).apply {
                                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                            }
                            activity.startActivity(permIntent)
                            val msg = AccountSessionLanguage.text("请先开启“允许安装未知来源应用”，开启后返回再次点击安装", "Allow installing unknown apps first, then return and tap install again", "Izinkan instalasi aplikasi tidak dikenal dulu, lalu kembali dan ketuk instal lagi")
                            AccountSessionCoordinator.emitUpdateProgress(
                                stage = "needs_permission",
                                downloaded = targetFile.length(),
                                total = targetFile.length(),
                                percent = 100,
                                message = msg,
                            )
                            val ret = JSObject().apply {
                                put("status", "needs_permission")
                                put("message", msg)
                            }
                            invoke.resolve(ret)
                            return@runOnUiThread
                        }

                        val apkUri = FileProvider.getUriForFile(
                            activity,
                            "${activity.packageName}.fileprovider",
                            targetFile,
                        )
                        val installIntent = Intent(Intent.ACTION_VIEW).apply {
                            setDataAndType(apkUri, "application/vnd.android.package-archive")
                            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_GRANT_READ_URI_PERMISSION)
                        }
                        activity.startActivity(installIntent)
                        val msg = AccountSessionLanguage.text("已调起系统安装器，请按提示完成覆盖更新", "System installer opened; follow the prompts to update", "Penginstal sistem dibuka; ikuti petunjuk untuk memperbarui")
                        AccountSessionCoordinator.emitUpdateProgress(
                            stage = "ready",
                            downloaded = targetFile.length(),
                            total = targetFile.length(),
                            percent = 100,
                            message = msg,
                        )
                        val ret = JSObject().apply {
                            put("status", "installer_launched")
                            put("message", msg)
                        }
                        invoke.resolve(ret)
                    } catch (t: Throwable) {
                        val err = t.message ?: AccountSessionLanguage.text("调起系统安装器失败", "Failed to open system installer", "Gagal membuka penginstal sistem")
                        AccountSessionCoordinator.emitUpdateProgress("error", 0L, null, null, err)
                        invoke.reject(err)
                    }
                }
            } catch (t: Throwable) {
                if (partFile.exists()) {
                    partFile.delete()
                }
                val err = t.message ?: AccountSessionLanguage.text("下载更新包失败", "Failed to download update package", "Gagal mengunduh paket pembaruan")
                AccountSessionCoordinator.emitUpdateProgress("error", 0L, null, null, err)
                invoke.reject(err)
            } finally {
                conn?.disconnect()
            }
        }
    }

    private fun openHttpConnection(
        rawUrl: String,
        userAgent: String,
        accept: String?,
        readTimeoutMs: Int,
    ): HttpURLConnection {
        var currentUrl = URL(rawUrl)
        if (!currentUrl.protocol.equals("https", ignoreCase = true)) {
            throw IllegalArgumentException(AccountSessionLanguage.text("仅允许 HTTPS 更新地址", "Only HTTPS update URLs are allowed", "Hanya URL pembaruan HTTPS yang diizinkan"))
        }
        for (hop in 0 until 10) {
            val conn = (currentUrl.openConnection() as HttpURLConnection).apply {
                connectTimeout = 15_000
                readTimeout = readTimeoutMs
                instanceFollowRedirects = false
                if (userAgent.isNotEmpty()) {
                    setRequestProperty("User-Agent", userAgent)
                }
                if (!accept.isNullOrEmpty()) {
                    setRequestProperty("Accept", accept)
                }
            }
            val code = conn.responseCode
            if (code == HttpURLConnection.HTTP_MOVED_PERM ||
                code == HttpURLConnection.HTTP_MOVED_TEMP ||
                code == HttpURLConnection.HTTP_SEE_OTHER ||
                code == 307 ||
                code == 308
            ) {
                val location = conn.getHeaderField("Location")
                conn.disconnect()
                if (location.isNullOrEmpty()) {
                    throw IllegalStateException(AccountSessionLanguage.text("重定向缺少 Location 头", "Redirect missing Location header", "Pengalihan tanpa header Location"))
                }
                val nextUrl = URL(currentUrl, location)
                if (!nextUrl.protocol.equals("https", ignoreCase = true)) {
                    throw IllegalStateException(AccountSessionLanguage.text("重定向到非 HTTPS 地址已被拒绝", "Redirect to non-HTTPS address rejected", "Pengalihan ke alamat non-HTTPS ditolak"))
                }
                currentUrl = nextUrl
                continue
            }
            return conn
        }
        throw IllegalStateException(AccountSessionLanguage.text("网络重定向次数过多", "Too many network redirects", "Terlalu banyak pengalihan jaringan"))
    }

    @Command
    fun scanQrCode(invoke: Invoke) {
        activity.runOnUiThread {
            try {
                QrScannerBridge.setCallback { content, cancelled, error ->
                    if (error != null) {
                        invoke.reject(error)
                    } else {
                        val ret = JSObject().apply {
                            put("content", content ?: "")
                            put("cancelled", cancelled)
                        }
                        invoke.resolve(ret)
                    }
                }
                val intent = Intent(activity, QrScannerActivity::class.java)
                activity.startActivity(intent)
            } catch (t: Throwable) {
                invoke.reject(t.message ?: AccountSessionLanguage.text("无法打开扫码界面", "Could not open the QR scanner", "Tidak bisa membuka pemindai QR"))
            }
        }
    }

    // --- WireGuard bawaan ---

    private fun wireGuardStatusObject(): JSObject {
        val (name, endpoint) = WireGuardManager.meta(activity)
        val running = WireGuardManager.isRunning(activity)
        return JSObject().apply {
            put("supported", true)
            put("hasConfig", WireGuardManager.hasConfig(activity))
            put("name", name)
            put("endpoint", endpoint)
            put("state", if (running) "connected" else WireGuardManager.state)
            put("error", WireGuardManager.lastError ?: "")
        }
    }

    @Command
    fun wireGuardStatus(invoke: Invoke) {
        thread { invoke.resolve(wireGuardStatusObject()) }
    }

    @Command
    fun wireGuardImport(invoke: Invoke) {
        val args = invoke.parseArgs(WireGuardImportArgs::class.java)
        thread {
            try {
                WireGuardManager.importConfig(activity, args.name, args.config)
                invoke.resolve(wireGuardStatusObject())
            } catch (t: Throwable) {
                invoke.reject(t.message ?: "Konfigurasi WireGuard tidak valid")
            }
        }
    }

    @Command
    fun wireGuardConnect(invoke: Invoke) {
        activity.runOnUiThread {
            try {
                val prepare = WireGuardManager.prepareIntent(activity)
                if (prepare != null) {
                    // Minta izin VPN Android dulu; lanjut di callback.
                    startActivityForResult(invoke, prepare, "wireGuardPermissionResult")
                } else {
                    thread {
                        try {
                            WireGuardManager.connect(activity)
                            invoke.resolve(wireGuardStatusObject())
                        } catch (t: Throwable) {
                            invoke.reject(t.message ?: "Gagal menghubungkan WireGuard")
                        }
                    }
                }
            } catch (t: Throwable) {
                invoke.reject(t.message ?: "Gagal menghubungkan WireGuard")
            }
        }
    }

    @ActivityCallback
    fun wireGuardPermissionResult(invoke: Invoke, result: ActivityResult) {
        if (result.resultCode != Activity.RESULT_OK) {
            invoke.reject("Izin VPN ditolak")
            return
        }
        thread {
            try {
                WireGuardManager.connect(activity)
                invoke.resolve(wireGuardStatusObject())
            } catch (t: Throwable) {
                invoke.reject(t.message ?: "Gagal menghubungkan WireGuard")
            }
        }
    }

    @Command
    fun wireGuardDisconnect(invoke: Invoke) {
        thread {
            WireGuardManager.disconnect(activity)
            invoke.resolve(wireGuardStatusObject())
        }
    }

    @Command
    fun wireGuardDelete(invoke: Invoke) {
        thread {
            WireGuardManager.deleteConfig(activity)
            invoke.resolve(wireGuardStatusObject())
        }
    }

    // --- Deteksi VPN pihak ketiga (mis. Ninja VPN) ---
    // Android hanya memberi tahu ada transport VPN aktif atau tidak; nama aplikasi
    // VPN-nya tidak bisa diketahui. WireGuard bawaan juga transport VPN, jadi
    // dibedakan lewat status tunnel sendiri (Android hanya mengizinkan satu VPN).

    private fun thirdPartyVpnStatusObject(): JSObject {
        // Hanya jaringan default aplikasi ini; VPN split-tunnel yang
        // mengecualikan Switch Quickly tidak dihitung (audit item 3).
        val vpnActive = NativeSecurityPrefs.isVpnActiveForApp(activity)
        val ownRunning = try { WireGuardManager.isRunning(activity) } catch (_: Throwable) { false }
        return JSObject().apply {
            put("supported", true)
            put("vpnActive", vpnActive)
            put("ownWireGuardRunning", ownRunning)
            put("thirdPartyActive", vpnActive && !ownRunning)
        }
    }

    @Command
    fun thirdPartyVpnStatus(invoke: Invoke) {
        thread { invoke.resolve(thirdPartyVpnStatusObject()) }
    }

    @Command
    fun openAndroidVpnSettings(invoke: Invoke) {
        activity.runOnUiThread {
            val actions = listOf(
                Settings.ACTION_VPN_SETTINGS,
                Settings.ACTION_WIRELESS_SETTINGS,
                Settings.ACTION_SETTINGS,
            )
            var opened = false
            for (action in actions) {
                try {
                    activity.startActivity(Intent(action).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
                    opened = true
                    break
                } catch (_: Throwable) {
                    // Coba aksi berikutnya.
                }
            }
            if (opened) invoke.resolve(thirdPartyVpnStatusObject())
            else invoke.reject(AccountSessionLanguage.text("无法打开 VPN 设置", "Could not open VPN settings", "Tidak bisa membuka pengaturan VPN"))
        }
    }

    // --- Bubble melayang sistem (di atas aplikasi lain) ---
    private fun overlayStatusObject(): JSObject {
        val prefs = activity.getSharedPreferences(OverlayBubbleService.PREFS, Context.MODE_PRIVATE)
        return JSObject().apply {
            put("supported", true)
            put("canDrawOverlays", Settings.canDrawOverlays(activity))
            put("running", prefs.getBoolean(OverlayBubbleService.KEY_RUNNING, false) &&
                !prefs.getBoolean(OverlayBubbleService.KEY_USER_DISABLED, false))
            put("userDisabled", prefs.getBoolean(OverlayBubbleService.KEY_USER_DISABLED, false))
            put("pendingAction", prefs.getString(OverlayBubbleService.KEY_PENDING, "") ?: "")
        }
    }

    @Command
    fun overlayBubbleStatus(invoke: Invoke) { invoke.resolve(overlayStatusObject()) }

    @Command
    fun overlayBubbleRequestPermission(invoke: Invoke) {
        activity.runOnUiThread {
            try {
                activity.getSharedPreferences(OverlayBubbleService.PREFS, Context.MODE_PRIVATE)
                    .edit().putBoolean(OverlayBubbleService.KEY_USER_DISABLED, false).apply()
                requestNotificationPermissionIfNeeded()
                if (!Settings.canDrawOverlays(activity)) {
                    val intent = Intent(
                        Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                        Uri.parse("package:" + activity.packageName)
                    ).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    activity.startActivity(intent)
                }
                invoke.resolve(overlayStatusObject())
            } catch (t: Throwable) {
                invoke.reject(t.message ?: "Tidak bisa membuka izin tampil di atas aplikasi lain")
            }
        }
    }

    @Command
    fun overlayBubbleStart(invoke: Invoke) {
        val args = invoke.parseArgs(OverlayBubbleArgs::class.java)
        activity.runOnUiThread {
            try {
                val bubblePrefs = activity.getSharedPreferences(OverlayBubbleService.PREFS, Context.MODE_PRIVATE)
                // Dimatikan pengguna (dari panel overlay/pengaturan): payload
                // sinkron berkala tidak menghidupkan lagi. Hanya penyalaan
                // eksplisit (userEnable) yang membersihkan tanda ini.
                if (bubblePrefs.getBoolean(OverlayBubbleService.KEY_USER_DISABLED, false) && !args.userEnable) {
                    invoke.resolve(overlayStatusObject())
                    return@runOnUiThread
                }
                if (!Settings.canDrawOverlays(activity)) {
                    // Izin dicabut/belum ada: tandai mati permanen supaya sinkron
                    // 2,5 detik tidak retry senyap terus-menerus. Pengguna
                    // menyalakan lagi lewat pengaturan (request-permission
                    // membersihkan tanda ini).
                    bubblePrefs.edit()
                        .putBoolean(OverlayBubbleService.KEY_USER_DISABLED, true)
                        .putBoolean(OverlayBubbleService.KEY_RUNNING, false)
                        .apply()
                    invoke.resolve(overlayStatusObject())
                    return@runOnUiThread
                }
                if (args.userEnable) {
                    bubblePrefs.edit()
                        .putBoolean(OverlayBubbleService.KEY_USER_DISABLED, false).apply()
                    requestNotificationPermissionIfNeeded()
                }
                bubblePrefs
                    .edit()
                    // Aplikasi hidup lagi: cabut penahan Paksa berhenti agar
                    // bubble boleh jalan (dan START_STICKY normal lagi).
                    .putBoolean(OverlayBubbleService.KEY_FORCE_STOPPED, false)
                    .putString(OverlayBubbleService.KEY_ACCOUNTS, args.accountsJson)
                    .putString(OverlayBubbleService.KEY_VPN_TEXT, args.vpnText)
                    .putString(OverlayBubbleService.KEY_QUOTA_TEXT, args.quotaText)
                    .putFloat(OverlayBubbleService.KEY_OPACITY, args.opacity.toFloat())
                    .putInt(OverlayBubbleService.KEY_SIZE_DP, args.sizeDp)
                    .apply()
                val intent = Intent(activity, OverlayBubbleService::class.java)
                if (Build.VERSION.SDK_INT >= 26) activity.startForegroundService(intent)
                else activity.startService(intent)
                invoke.resolve(overlayStatusObject())
            } catch (t: Throwable) {
                invoke.reject(t.message ?: "Gagal menyalakan bubble melayang")
            }
        }
    }

    // Paksa berhenti: matikan bubble overlay + WireGuard bawaan, hapus task
    // dari recents, lalu bunuh proses. Ini benar-benar menutup aplikasi
    // (bukan sekadar minimize/back), termasuk WebView akun yang parkir.
    @Command
    fun forceStopApp(invoke: Invoke) {
        activity.runOnUiThread {
            try {
                // Flag overlay ditulis commit() (sinkron ke disk), bukan
                // apply(): proses dibunuh sesaat lagi, tulisan async bisa
                // hilang dan bubble START_STICKY bangkit sendiri.
                // KEY_FORCE_STOPPED menahan kebangkitan itu sampai aplikasi
                // dibuka lagi (dibersihkan overlayBubbleStart).
                try {
                    activity.getSharedPreferences(OverlayBubbleService.PREFS, Context.MODE_PRIVATE)
                        .edit()
                        .putBoolean(OverlayBubbleService.KEY_RUNNING, false)
                        .putBoolean(OverlayBubbleService.KEY_FORCE_STOPPED, true)
                        .commit()
                } catch (_: Throwable) {}
                try { activity.stopService(Intent(activity, OverlayBubbleService::class.java)) } catch (_: Throwable) {}
                // Flush cookie SEBELUM kill: akun yang baru saja login bisa
                // kehilangan sesi bila cookie belum ter-commit Chromium,
                // padahal dialog menjanjikan sesi tetap tersimpan. Semua
                // profil akun + profil default. WebStorage tidak punya API
                // flush publik (android.webkit.WebStorage), jadi DOM storage
                // mengandalkan commit berkala Chromium sendiri.
                try { android.webkit.CookieManager.getInstance().flush() } catch (_: Throwable) {}
                try {
                    if (WebViewFeature.isFeatureSupported(WebViewFeature.MULTI_PROFILE)) {
                        val store = ProfileStore.getInstance()
                        for (name in store.allProfileNames) {
                            runCatching { store.getProfile(name)?.cookieManager?.flush() }
                        }
                    }
                } catch (_: Throwable) {}
                try { WireGuardManager.disconnect(activity) } catch (_: Throwable) {}
                invoke.resolve(JSObject().apply { put("stopped", true) })
            } catch (_: Throwable) {
            } finally {
                try {
                    if (Build.VERSION.SDK_INT >= 21) activity.finishAndRemoveTask()
                    else activity.finish()
                } catch (_: Throwable) {}
                // Jeda agar resolve/finish terkirim dan flush cookie sempat
                // menulis, lalu bunuh proses supaya tidak ada sisa.
                android.os.Handler(android.os.Looper.getMainLooper()).postDelayed({
                    try { Process.killProcess(Process.myPid()) } catch (_: Throwable) {}
                    kotlin.system.exitProcess(0)
                }, 700)
            }
        }
    }

    @Command
    fun overlayBubbleStop(invoke: Invoke) {
        activity.runOnUiThread {
            try {
                activity.stopService(Intent(activity, OverlayBubbleService::class.java))
                activity.getSharedPreferences(OverlayBubbleService.PREFS, Context.MODE_PRIVATE)
                    .edit()
                    .putBoolean(OverlayBubbleService.KEY_RUNNING, false)
                    .putBoolean(OverlayBubbleService.KEY_USER_DISABLED, true)
                    .apply()
                invoke.resolve(overlayStatusObject())
            } catch (t: Throwable) {
                invoke.reject(t.message ?: "Gagal mematikan bubble melayang")
            }
        }
    }

    @Command
    fun overlayBubbleConsumePending(invoke: Invoke) {
        val prefs = activity.getSharedPreferences(OverlayBubbleService.PREFS, Context.MODE_PRIVATE)
        val pending = prefs.getString(OverlayBubbleService.KEY_PENDING, "") ?: ""
        prefs.edit().putString(OverlayBubbleService.KEY_PENDING, "").apply()
        invoke.resolve(JSObject().apply { put("pendingAction", pending) })
    }


    /** POST_NOTIFICATIONS (Android 13+): minta saat bubble dinyalakan eksplisit,
     *  karena notifikasi foreground-service-nya butuh izin itu. Sekali saja
     *  per penyalaan eksplisit; tidak pernah dari sinkron berkala. */
    private fun requestNotificationPermissionIfNeeded() {
        if (Build.VERSION.SDK_INT < 33) return
        try {
            if (activity.checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) !=
                android.content.pm.PackageManager.PERMISSION_GRANTED
            ) {
                activity.requestPermissions(
                    arrayOf(android.Manifest.permission.POST_NOTIFICATIONS), 7302)
            }
        } catch (_: Throwable) {
            // Aktivitas host menolak: bubble tetap jalan tanpa notifikasi terlihat.
        }
    }

    // --- 0.7.3: widget kuota, blokir screenshot, sidik jari ---
    @Command
    fun androidExtrasUpdateWidget(invoke: Invoke) {
        val args = invoke.parseArgs(AndroidExtrasArgs::class.java)
        NativeSecurityPrefs.sync(activity, args.vpnRequired, args.vpnBypass, null, args.vpnBypassUntilMs, args.downloadGallery, args.autoApprove, args.autoApproveUnknown, args.downloadFolderMode, args.downloadSubfolder)
        val widgetPrefs = activity.getSharedPreferences(QuotaWidgetProvider.PREFS, Context.MODE_PRIVATE)
        val changed = widgetPrefs.getString(QuotaWidgetProvider.KEY_TEXT, "") != args.text
        widgetPrefs.edit()
            .putString(QuotaWidgetProvider.KEY_TEXT, args.text)
            .putLong(QuotaWidgetProvider.KEY_UPDATED_AT, System.currentTimeMillis())
            .apply()
        // Sinkron tiap render: jangan spam IPC widget bila teks sama.
        if (changed) QuotaWidgetProvider.refreshAll(activity)
        invoke.resolve(JSObject().apply { put("supported", true) })
    }

    @Command
    fun androidExtrasFlagSecure(invoke: Invoke) {
        val args = invoke.parseArgs(AndroidExtrasArgs::class.java)
        // Persist supaya AccountWebActivity (jendela akun) ikut menerapkannya,
        // bukan hanya jendela pengelola (audit item 10).
        NativeSecurityPrefs.sync(activity, args.vpnRequired, args.vpnBypass, args.enabled, args.vpnBypassUntilMs, args.downloadGallery, args.autoApprove, args.autoApproveUnknown, args.downloadFolderMode, args.downloadSubfolder)
        activity.runOnUiThread {
            try {
                if (args.enabled) {
                    activity.window.addFlags(android.view.WindowManager.LayoutParams.FLAG_SECURE)
                } else {
                    activity.window.clearFlags(android.view.WindowManager.LayoutParams.FLAG_SECURE)
                }
                AccountSessionCoordinator.currentActivity()?.applyFlagSecurePref()
                AccountSessionCoordinator.currentActivity()?.applyAutoApprovePref()
                invoke.resolve(JSObject().apply {
                    put("supported", true); put("enabled", args.enabled)
                })
            } catch (t: Throwable) {
                invoke.reject(t.message ?: "Gagal mengatur blokir screenshot")
            }
        }
    }

    /** Status folder unduhan (mode/subfolder/label SAF) untuk modal pengaturan. */
    @Command
    fun androidExtrasDownloadFolderStatus(invoke: Invoke) {
        val args = invoke.parseArgs(AndroidExtrasArgs::class.java)
        NativeSecurityPrefs.sync(activity, args.vpnRequired, args.vpnBypass, null, args.vpnBypassUntilMs, args.downloadGallery, args.autoApprove, args.autoApproveUnknown, args.downloadFolderMode, args.downloadSubfolder)
        invoke.resolve(JSObject().apply {
            put("supported", true)
            put("mode", NativeSecurityPrefs.downloadFolderMode(activity))
            put("subfolder", NativeSecurityPrefs.downloadSubfolder(activity))
            put("label", NativeSecurityPrefs.downloadTreeLabel(activity))
            put("hasTree", NativeSecurityPrefs.downloadTreeUri(activity) != null)
        })
    }

    /** SAF picker folder unduhan custom (ACTION_OPEN_DOCUMENT_TREE). */
    @Command
    fun androidExtrasDownloadFolderPick(invoke: Invoke) {
        val args = invoke.parseArgs(AndroidExtrasArgs::class.java)
        NativeSecurityPrefs.sync(activity, args.vpnRequired, args.vpnBypass, null, args.vpnBypassUntilMs, args.downloadGallery, args.autoApprove, args.autoApproveUnknown, null, args.downloadSubfolder)
        activity.runOnUiThread {
            try {
                val intent = Intent(Intent.ACTION_OPEN_DOCUMENT_TREE).apply {
                    addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or
                        Intent.FLAG_GRANT_WRITE_URI_PERMISSION or
                        Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION or
                        Intent.FLAG_GRANT_PREFIX_URI_PERMISSION)
                }
                startActivityForResult(invoke, intent, "downloadFolderPickResult")
            } catch (t: Throwable) {
                invoke.reject(t.message ?: "Pemilih folder tidak tersedia di perangkat ini")
            }
        }
    }

    @ActivityCallback
    fun downloadFolderPickResult(invoke: Invoke, result: ActivityResult) {
        val uri = result.data?.data
        if (result.resultCode != Activity.RESULT_OK || uri == null) {
            invoke.resolve(JSObject().apply {
                put("supported", true); put("picked", false)
                put("mode", NativeSecurityPrefs.downloadFolderMode(activity))
                put("label", NativeSecurityPrefs.downloadTreeLabel(activity))
            })
            return
        }
        try {
            val flags = (result.data?.flags ?: 0) and
                (Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION)
            val oldTreeUri = NativeSecurityPrefs.downloadTreeUri(activity)
            activity.contentResolver.takePersistableUriPermission(uri, flags)
            // Lepas izin tree lama sesudah yang baru berhasil diambil:
            // Android membatasi izin persisten (128), pick berulang tanpa
            // melepas lama akhirnya gagal menyimpan izin baru.
            if (!oldTreeUri.isNullOrBlank() && oldTreeUri != uri.toString()) {
                runCatching {
                    val oldUri = Uri.parse(oldTreeUri)
                    val persisted = activity.contentResolver.persistedUriPermissions
                        .firstOrNull { it.uri == oldUri }
                    if (persisted != null) {
                        var modeFlags = 0
                        if (persisted.isReadPermission) {
                            modeFlags = modeFlags or Intent.FLAG_GRANT_READ_URI_PERMISSION
                        }
                        if (persisted.isWritePermission) {
                            modeFlags = modeFlags or Intent.FLAG_GRANT_WRITE_URI_PERMISSION
                        }
                        if (modeFlags != 0) {
                            activity.contentResolver
                                .releasePersistableUriPermission(oldUri, modeFlags)
                        }
                    }
                }
            }
            var label = ""
            runCatching {
                val docUri = DocumentsContract.buildDocumentUriUsingTree(
                    uri, DocumentsContract.getTreeDocumentId(uri))
                activity.contentResolver.query(
                    docUri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null,
                )?.use { c -> if (c.moveToFirst()) label = c.getString(0) ?: "" }
            }
            if (label.isBlank()) label = uri.lastPathSegment ?: "Folder pilihan"
            NativeSecurityPrefs.setDownloadTree(activity, uri.toString(), label)
            invoke.resolve(JSObject().apply {
                put("supported", true); put("picked", true)
                put("mode", "custom"); put("label", label)
            })
        } catch (t: Throwable) {
            invoke.reject(t.message ?: "Izin folder tidak bisa disimpan")
        }
    }

    /**
     * Trim RAM manual dari pengelola (android_extras_action "trim-ram"):
     * hancurkan halaman akun yang diparkir, bersihkan cache+riwayat WebView
     * akun aktif, dan cache WebView pengelola. Cookie/session/DOM storage
     * tidak disentuh di mana pun, jadi login akun tidak hilang. Riwayat
     * pengelola sengaja tidak dibersihkan (routing SPA/tombol kembali).
     */
    @Command
    fun androidExtrasTrimRam(invoke: Invoke) {
        val args = invoke.parseArgs(AndroidExtrasArgs::class.java)
        NativeSecurityPrefs.sync(activity, args.vpnRequired, args.vpnBypass, null, args.vpnBypassUntilMs)
        activity.runOnUiThread {
            try {
                val parkedCleared = RecentAccountPages.trimAllParked()
                val accountCleared =
                    AccountSessionCoordinator.currentActivity()?.trimRamCache() ?: false
                var managerCleared = 0
                val stack = ArrayDeque<View>()
                activity.window?.decorView?.let { stack.addLast(it) }
                while (stack.isNotEmpty()) {
                    val view = stack.removeLast()
                    if (view is WebView) {
                        runCatching { view.clearCache(true) }
                        managerCleared += 1
                    }
                    if (view is ViewGroup) {
                        for (i in 0 until view.childCount) {
                            stack.addLast(view.getChildAt(i))
                        }
                    }
                }
                invoke.resolve(JSObject().apply {
                    put("supported", true)
                    put("parkedPagesCleared", parkedCleared)
                    put("accountWebViewCleared", accountCleared)
                    put("managerWebViewsCleared", managerCleared)
                })
            } catch (t: Throwable) {
                invoke.reject(t.message ?: "Gagal membersihkan RAM")
            }
        }
    }

    @Command
    fun androidExtrasBiometricAuth(invoke: Invoke) {
        val args = invoke.parseArgs(AndroidExtrasArgs::class.java)
        if (Build.VERSION.SDK_INT < 28) {
            invoke.resolve(JSObject().apply {
                put("supported", false); put("authenticated", false)
            })
            return
        }
        activity.runOnUiThread {
            try {
                val prompt = android.hardware.biometrics.BiometricPrompt.Builder(activity)
                    .setTitle(args.title.ifBlank { "Switch Quickly" })
                    .setSubtitle(args.subtitle)
                    .setNegativeButton("Batal", activity.mainExecutor) { _, _ ->
                        invoke.resolve(JSObject().apply {
                            put("supported", true); put("authenticated", false)
                        })
                    }
                    .build()
                prompt.authenticate(
                    android.os.CancellationSignal(),
                    activity.mainExecutor,
                    object : android.hardware.biometrics.BiometricPrompt.AuthenticationCallback() {
                        override fun onAuthenticationSucceeded(
                            result: android.hardware.biometrics.BiometricPrompt.AuthenticationResult?
                        ) {
                            invoke.resolve(JSObject().apply {
                                put("supported", true); put("authenticated", true)
                            })
                        }
                        override fun onAuthenticationError(errorCode: Int, errString: CharSequence?) {
                            invoke.resolve(JSObject().apply {
                                put("supported", true); put("authenticated", false)
                                put("error", errString?.toString() ?: "")
                            })
                        }
                    }
                )
            } catch (t: Throwable) {
                invoke.resolve(JSObject().apply {
                    put("supported", false); put("authenticated", false)
                    put("error", t.message ?: "")
                })
            }
        }
    }

    private fun computeSha256Hex(file: File): String {
        val digest = MessageDigest.getInstance("SHA-256")
        FileInputStream(file).use { input ->
            val buf = ByteArray(16 * 1024)
            while (true) {
                val n = input.read(buf)
                if (n <= 0) break
                digest.update(buf, 0, n)
            }
        }
        return digest.digest().joinToString("") { "%02x".format(it) }
    }
}
