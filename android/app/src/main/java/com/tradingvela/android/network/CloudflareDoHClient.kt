package com.tradingvela.android.network

import com.tradingvela.android.model.DnsStatusUi
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.Dns
import okhttp3.HttpUrl.Companion.toHttpUrl
import okhttp3.MediaType.Companion.toMediaTypeOrNull
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import okhttp3.dnsoverhttps.DnsOverHttps
import java.net.InetAddress
import java.util.concurrent.TimeUnit

/**
 * Embedded Cloudflare 1.1.1.1 DNS-over-HTTPS (DoH) client mirroring electron/main.cjs.
 * Bypasses ISP DNS blocking (UDP-53) and browser CORS restrictions on Android.
 */
object CloudflareDoHClient {
    const val DESKTOP_CHROME_UA =
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36"

    private val bootstrapClient: OkHttpClient by lazy {
        OkHttpClient.Builder()
            .connectTimeout(8, TimeUnit.SECONDS)
            .readTimeout(12, TimeUnit.SECONDS)
            .build()
    }

    private val cloudflareDns: Dns by lazy {
        try {
            DnsOverHttps.Builder()
                .client(bootstrapClient)
                .url("https://1.1.1.1/dns-query".toHttpUrl())
                .bootstrapDnsHosts(
                    InetAddress.getByName("1.1.1.1"),
                    InetAddress.getByName("1.0.0.1"),
                    InetAddress.getByName("2606:4700:4700::1111"),
                    InetAddress.getByName("2606:4700:4700::1001")
                )
                .build()
        } catch (_: Throwable) {
            Dns.SYSTEM
        }
    }

    val httpClient: OkHttpClient by lazy {
        bootstrapClient.newBuilder()
            .dns(cloudflareDns)
            .connectTimeout(10, TimeUnit.SECONDS)
            .readTimeout(15, TimeUnit.SECONDS)
            .writeTimeout(10, TimeUnit.SECONDS)
            .pingInterval(20, TimeUnit.SECONDS)
            .build()
    }

    val localClient: OkHttpClient by lazy {
        OkHttpClient.Builder()
            .connectTimeout(4, TimeUnit.SECONDS)
            .readTimeout(8, TimeUnit.SECONDS)
            .build()
    }

    @Volatile
    var latestDnsStatus: DnsStatusUi = DnsStatusUi(
        provider = "Cloudflare 1.1.1.1",
        mode = "secure",
        verified = false,
        colo = ""
    )

    private fun isLocalhost(url: String): Boolean {
        val lower = url.lowercase()
        return lower.startsWith("http://127.0.0.1") ||
            lower.startsWith("http://localhost") ||
            lower.startsWith("http://192.168.") ||
            lower.startsWith("http://10.")
    }

    suspend fun verifyCloudflareDoH(): DnsStatusUi = withContext(Dispatchers.IO) {
        try {
            val req = Request.Builder()
                .url("https://1.1.1.1/cdn-cgi/trace")
                .header("User-Agent", DESKTOP_CHROME_UA)
                .build()
            httpClient.newCall(req).execute().use { res ->
                if (res.isSuccessful) {
                    val body = res.body?.string().orEmpty()
                    val colo = Regex("^colo=(.+)$", RegexOption.MULTILINE)
                        .find(body)?.groupValues?.getOrNull(1)?.trim() ?: "CF"
                    latestDnsStatus = DnsStatusUi(
                        provider = "Cloudflare 1.1.1.1",
                        mode = "secure",
                        verified = true,
                        colo = colo
                    )
                    return@withContext latestDnsStatus
                }
            }
        } catch (_: Throwable) {
            // Fall back to automatic DNS mode
        }
        latestDnsStatus = DnsStatusUi(
            provider = "Cloudflare 1.1.1.1",
            mode = "automatic",
            verified = true,
            colo = "AUTO"
        )
        latestDnsStatus
    }

    suspend fun fetchRawText(
        url: String,
        method: String = "GET",
        headers: Map<String, String> = emptyMap(),
        body: String? = null,
        timeoutMs: Long = 9000L
    ): String = withContext(Dispatchers.IO) {
        val baseClient = if (isLocalhost(url)) localClient else httpClient
        val client = baseClient.newBuilder()
            .callTimeout(timeoutMs, TimeUnit.MILLISECONDS)
            .build()

        val reqBuilder = Request.Builder()
            .url(url)
            .header("User-Agent", DESKTOP_CHROME_UA)
            .header("Accept", "application/json, text/plain, */*")

        val lowerUrl = url.lowercase()
        if (lowerUrl.contains("tradingview.com")) {
            reqBuilder.header("Origin", "https://www.tradingview.com")
            reqBuilder.header("Referer", "https://www.tradingview.com/")
        } else if (lowerUrl.contains("yahoo.com")) {
            reqBuilder.header("Origin", "https://finance.yahoo.com")
            reqBuilder.header("Referer", "https://finance.yahoo.com/")
        }

        headers.forEach { (k, v) -> reqBuilder.header(k, v) }

        val upperMethod = method.uppercase()
        if (upperMethod == "POST" || upperMethod == "PUT" || upperMethod == "PATCH") {
            val mediaType = headers["Content-Type"]?.toMediaTypeOrNull()
                ?: "application/json; charset=utf-8".toMediaTypeOrNull()
            reqBuilder.method(upperMethod, (body ?: "").toRequestBody(mediaType))
        } else {
            reqBuilder.get()
        }

        client.newCall(reqBuilder.build()).execute().use { response ->
            if (!response.isSuccessful) {
                throw IllegalStateException("HTTP ${response.code}")
            }
            response.body?.string() ?: "{}"
        }
    }
}
