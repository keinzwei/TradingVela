package com.tradingvela.android

import android.content.ClipData
import android.content.ClipboardManager
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.content.res.Configuration
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.provider.MediaStore
import android.provider.OpenableColumns
import android.util.Base64
import android.view.WindowManager
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.activity.viewModels
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import com.tradingvela.android.bridge.NativeActivityDelegate
import com.tradingvela.android.model.ThemeMode
import com.tradingvela.android.ui.TradingVelaAppScreen
import com.tradingvela.android.viewmodel.TradingVelaViewModel

class MainActivity : ComponentActivity(), NativeActivityDelegate {

    private val viewModel: TradingVelaViewModel by viewModels()

    private var pendingOpenPineCallback: ((String?, String?) -> Unit)? = null
    private var pendingSavePineContent: String = ""
    private var pendingSavePineCallback: ((Boolean) -> Unit)? = null

    private val openPineLauncher =
        registerForActivityResult(ActivityResultContracts.OpenDocument()) { uri: Uri? ->
            val cb = pendingOpenPineCallback
            pendingOpenPineCallback = null
            if (uri == null) {
                cb?.invoke(null, null)
                return@registerForActivityResult
            }
            runCatching {
                val name = queryFileName(uri) ?: "script.pine"
                val content = contentResolver.openInputStream(uri)?.bufferedReader()?.use { it.readText() }
                cb?.invoke(name, content)
            }.onFailure {
                cb?.invoke(null, null)
            }
        }

    private val savePineLauncher =
        registerForActivityResult(ActivityResultContracts.CreateDocument("text/plain")) { uri: Uri? ->
            val cb = pendingSavePineCallback
            pendingSavePineCallback = null
            if (uri == null) {
                cb?.invoke(false)
                return@registerForActivityResult
            }
            val saved = runCatching {
                contentResolver.openOutputStream(uri)?.use { out ->
                    out.write(pendingSavePineContent.toByteArray(Charsets.UTF_8))
                }
                true
            }.getOrDefault(false)
            cb?.invoke(saved)
        }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            window.attributes.layoutInDisplayCutoutMode =
                WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
        }
        val initialLandscape = resources.configuration.orientation == Configuration.ORIENTATION_LANDSCAPE
        viewModel.setFullscreen(initialLandscape, silent = true)
        applySystemBars(viewModel.uiState.value.theme, initialLandscape)

        setContent {
            val state by viewModel.uiState.collectAsState()
            LaunchedEffect(state.theme, state.isFullscreen) {
                applySystemBars(state.theme, state.isFullscreen)
            }
            TradingVelaAppScreen(
                viewModel = viewModel,
                activityDelegate = this
            )
        }
    }

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        val isLandscape = newConfig.orientation == Configuration.ORIENTATION_LANDSCAPE
        viewModel.setFullscreen(isLandscape, silent = true)
    }

    private fun applySystemBars(theme: ThemeMode, fullscreen: Boolean) {
        if (theme == ThemeMode.DARK) {
            enableEdgeToEdge(
                statusBarStyle = SystemBarStyle.dark(Color.BLACK),
                navigationBarStyle = SystemBarStyle.dark(Color.BLACK)
            )
        } else {
            enableEdgeToEdge(
                statusBarStyle = SystemBarStyle.light(Color.WHITE, Color.WHITE),
                navigationBarStyle = SystemBarStyle.light(Color.WHITE, Color.WHITE)
            )
        }
        val controller = WindowCompat.getInsetsController(window, window.decorView)
        if (fullscreen) {
            controller.systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            controller.hide(WindowInsetsCompat.Type.systemBars())
        } else {
            controller.show(WindowInsetsCompat.Type.systemBars())
        }
    }

    private fun queryFileName(uri: Uri): String? {
        contentResolver.query(uri, null, null, null, null)?.use { cursor ->
            val idx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
            if (idx >= 0 && cursor.moveToFirst()) return cursor.getString(idx)
        }
        return uri.lastPathSegment
    }

    override fun onOpenPineFile(callback: (fileName: String?, content: String?) -> Unit) {
        pendingOpenPineCallback = callback
        openPineLauncher.launch(arrayOf("text/*", "application/octet-stream"))
    }

    override fun onSavePineFile(defaultName: String, content: String, callback: (Boolean) -> Unit) {
        pendingSavePineContent = content
        pendingSavePineCallback = callback
        val safe = if (defaultName.endsWith(".pine")) defaultName else "$defaultName.pine"
        savePineLauncher.launch(safe)
    }

    override fun onSaveScreenshot(defaultName: String, dataUrl: String, callback: (Boolean) -> Unit) {
        val saved = runCatching {
            val base64 = dataUrl.substringAfter("base64,", "")
            val bytes = Base64.decode(base64, Base64.DEFAULT)
            val safeName = if (defaultName.endsWith(".png")) defaultName else "$defaultName.png"

            val values = ContentValues().apply {
                put(MediaStore.Images.Media.DISPLAY_NAME, safeName)
                put(MediaStore.Images.Media.MIME_TYPE, "image/png")
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    put(MediaStore.Images.Media.RELATIVE_PATH, "${Environment.DIRECTORY_PICTURES}/TradingVela")
                }
            }
            val uri = contentResolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values)
                ?: return@runCatching false
            contentResolver.openOutputStream(uri)?.use { it.write(bytes) }
            true
        }.getOrDefault(false)
        if (saved) viewModel.showToast("Snapshot disimpan ke Galeri/TradingVela")
        callback(saved)
    }

    override fun onCopyImage(dataUrl: String): Boolean {
        return runCatching {
            val cm = getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
            cm.setPrimaryClip(ClipData.newPlainText("TradingVela Snapshot", dataUrl))
            true
        }.getOrDefault(false)
    }

    override fun onOpenExternal(url: String): Boolean {
        return runCatching {
            if (url.startsWith("http://") || url.startsWith("https://")) {
                startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
                true
            } else false
        }.getOrDefault(false)
    }
}
