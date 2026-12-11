package com.fery.switchquickly

import android.app.Activity
import android.content.Context
import android.net.VpnService
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import com.wireguard.android.backend.GoBackend
import com.wireguard.android.backend.Tunnel
import com.wireguard.config.Config
import java.io.BufferedReader
import java.io.File
import java.io.StringReader
import java.security.KeyStore
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

/**
 * WireGuard bawaan (Android): memakai library tunnel resmi WireGuard
 * (com.wireguard.android:tunnel, GoBackend + VpnService dari AAR-nya).
 * Konfigurasi .conf disimpan terenkripsi AES-256-GCM dengan kunci
 * AndroidKeyStore di penyimpanan privat aplikasi — private key tidak
 * pernah ditulis sebagai teks biasa.
 */
object WireGuardManager {
    private const val TUNNEL_NAME = "switchquickly"
    private const val KEY_ALIAS = "switchquickly_wireguard_config"
    private const val CONFIG_FILE = "wireguard-config.enc"
    private const val META_FILE = "wireguard-meta.txt"

    @Volatile
    var state: String = "off" // off | connecting | connected | failed
        private set

    @Volatile
    var lastError: String? = null
        private set

    private var backend: GoBackend? = null

    private val tunnel = object : Tunnel {
        override fun getName(): String = TUNNEL_NAME
        override fun onStateChange(newState: Tunnel.State) {
            state = when (newState) {
                Tunnel.State.UP -> "connected"
                Tunnel.State.DOWN -> "off"
                else -> state
            }
        }
    }

    private fun backend(context: Context): GoBackend =
        backend ?: GoBackend(context.applicationContext).also { backend = it }

    fun hasConfig(context: Context): Boolean =
        File(context.filesDir, CONFIG_FILE).exists()

    /** Nama + endpoint dari meta (tanpa private key), untuk ditampilkan di UI. */
    fun meta(context: Context): Pair<String, String> {
        val f = File(context.filesDir, META_FILE)
        if (!f.exists()) return "" to ""
        val lines = f.readText().lines()
        return (lines.getOrNull(0) ?: "") to (lines.getOrNull(1) ?: "")
    }

    /** Parse + validasi .conf, lalu simpan terenkripsi. Mengembalikan endpoint. */
    fun importConfig(context: Context, name: String, configText: String): String {
        val config = Config.parse(BufferedReader(StringReader(configText)))
        val endpoint = config.peers.firstOrNull()?.endpoint?.map { it.toString() }?.orElse("") ?: ""
        require(config.peers.isNotEmpty()) { "Konfigurasi tidak punya [Peer]" }
        val encrypted = encrypt(configText.toByteArray(Charsets.UTF_8))
        File(context.filesDir, CONFIG_FILE).writeText(encrypted)
        val safeName = name.ifBlank { "WireGuard" }.replace("\n", " ").take(80)
        File(context.filesDir, META_FILE).writeText("$safeName\n$endpoint")
        return endpoint
    }

    fun deleteConfig(context: Context) {
        disconnect(context)
        File(context.filesDir, CONFIG_FILE).delete()
        File(context.filesDir, META_FILE).delete()
    }

    /** Intent izin VPN bila belum diberikan; null bila sudah boleh. */
    fun prepareIntent(activity: Activity) = VpnService.prepare(activity)

    fun connect(context: Context) {
        val enc = File(context.filesDir, CONFIG_FILE)
        require(enc.exists()) { "Belum ada konfigurasi WireGuard yang diimpor" }
        val configText = String(decrypt(enc.readText()), Charsets.UTF_8)
        val config = Config.parse(BufferedReader(StringReader(configText)))
        state = "connecting"
        lastError = null
        try {
            backend(context).setState(tunnel, Tunnel.State.UP, config)
            state = "connected"
        } catch (t: Throwable) {
            state = "failed"
            lastError = t.message ?: t.javaClass.simpleName
            throw t
        }
    }

    fun disconnect(context: Context) {
        try {
            backend(context).setState(tunnel, Tunnel.State.DOWN, null)
        } catch (_: Throwable) {
            // Tunnel memang belum naik; abaikan.
        }
        state = "off"
    }

    fun isRunning(context: Context): Boolean =
        try {
            backend(context).getState(tunnel) == Tunnel.State.UP
        } catch (_: Throwable) {
            false
        }

    // --- Enkripsi at-rest dengan AndroidKeyStore ---

    private fun secretKey(): SecretKey {
        val ks = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
        (ks.getEntry(KEY_ALIAS, null) as? KeyStore.SecretKeyEntry)?.let { return it.secretKey }
        val generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore")
        generator.init(
            KeyGenParameterSpec.Builder(
                KEY_ALIAS,
                KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT
            )
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setKeySize(256)
                .build()
        )
        return generator.generateKey()
    }

    private fun encrypt(plain: ByteArray): String {
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.ENCRYPT_MODE, secretKey())
        val iv = cipher.iv
        val body = cipher.doFinal(plain)
        return Base64.encodeToString(iv, Base64.NO_WRAP) + ":" +
            Base64.encodeToString(body, Base64.NO_WRAP)
    }

    private fun decrypt(stored: String): ByteArray {
        val parts = stored.trim().split(":", limit = 2)
        require(parts.size == 2) { "Data konfigurasi rusak" }
        val iv = Base64.decode(parts[0], Base64.NO_WRAP)
        val body = Base64.decode(parts[1], Base64.NO_WRAP)
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.DECRYPT_MODE, secretKey(), GCMParameterSpec(128, iv))
        return cipher.doFinal(body)
    }
}
