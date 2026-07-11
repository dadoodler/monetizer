package com.example.monetizer

import android.annotation.SuppressLint
import android.content.Context
import android.os.Bundle
import android.provider.Settings
import android.webkit.JavascriptInterface
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.updatePadding
import org.json.JSONObject

class MainActivity : ComponentActivity() {
    private lateinit var webView: WebView

    @SuppressLint("SetJavaScriptEnabled", "RequiresFeature")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        
        webView = WebView(this)
        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            allowFileAccess = true
            databaseEnabled = true
            mixedContentMode = WebSettings.MIXED_CONTENT_ALWAYS_ALLOW
        }
        
        // Handle window insets to add padding for camera punch hole, notch, status bar, and navigation bar
        ViewCompat.setOnApplyWindowInsetsListener(webView) { view, insets ->
            val statusBars = insets.getInsets(WindowInsetsCompat.Type.statusBars())
            val navBars = insets.getInsets(WindowInsetsCompat.Type.navigationBars())
            view.updatePadding(
                left = statusBars.left,
                top = statusBars.top,
                right = statusBars.right,
                bottom = navBars.bottom
            )
            insets
        }
        
        // Add Javascript interface
        webView.addJavascriptInterface(AndroidInterface(this), "AndroidApp")
        
        webView.webViewClient = object : WebViewClient() {
            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
            }
        }
        
        setContentView(webView)
        webView.loadUrl("file:///android_asset/index.html")
    }

    override fun onBackPressed() {
        if (webView.canGoBack()) {
            webView.goBack()
        } else {
            super.onBackPressed()
        }
    }

    inner class AndroidInterface(private val context: Context) {
        @JavascriptInterface
        fun applyTheme(palette: String, style: String, source: String): String {
            try {
                val themeConfig = JSONObject().apply {
                    put("android.theme.customization.system_palette", palette)
                    put("android.theme.customization.theme_style", style)
                    put("android.theme.customization.color_source", source)
                }
                
                val configStr = themeConfig.toString()
                
                val success = Settings.Secure.putString(
                    context.contentResolver,
                    "theme_customization_overlay_packages",
                    configStr
                )
                
                return if (success) {
                    "SUCCESS"
                } else {
                    "FAILED"
                }
            } catch (e: SecurityException) {
                return "PERMISSION_DENIED"
            } catch (e: Exception) {
                return e.message ?: "UNKNOWN_ERROR"
            }
        }

        @JavascriptInterface
        fun resetTheme(): String {
            try {
                val success = Settings.Secure.putString(
                    context.contentResolver,
                    "theme_customization_overlay_packages",
                    null
                )
                return if (success) "SUCCESS" else "FAILED"
            } catch (e: SecurityException) {
                return "PERMISSION_DENIED"
            } catch (e: Exception) {
                return e.message ?: "UNKNOWN_ERROR"
            }
        }

        @JavascriptInterface
        fun checkPermission(): Boolean {
            return try {
                val check = context.checkSelfPermission(android.Manifest.permission.WRITE_SECURE_SETTINGS)
                check == android.content.pm.PackageManager.PERMISSION_GRANTED
            } catch (e: Exception) {
                false
            }
        }
        
        @JavascriptInterface
        fun showToast(message: String) {
            Toast.makeText(context, message, Toast.LENGTH_SHORT).show()
        }
    }
}
