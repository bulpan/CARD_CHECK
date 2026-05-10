package com.carrera74.sseumsseum

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.text.TextUtils
import android.view.Gravity
import android.view.WindowInsets
import android.view.ViewGroup
import android.webkit.CookieManager
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast

class MainActivity : Activity() {
    private lateinit var configStore: AppConfigStore
    private lateinit var webView: WebView
    private lateinit var headerTitle: TextView
    private lateinit var headerSubtitle: TextView
    private lateinit var actionPill: TextView

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        configStore = AppConfigStore(this)
        NotificationHelper.createChannel(this)
        buildLayout()
        configureWebView()
        updateConnectionStatus()
        if (configStore.isConnected() && PendingMessageStore(this).count() > 0) {
            SyncJobScheduler.schedule(this)
        }
        webView.loadUrl(configStore.webUrl)
    }

    override fun onBackPressed() {
        if (::webView.isInitialized && webView.canGoBack()) {
            webView.goBack()
        } else {
            super.onBackPressed()
        }
    }

    fun onAndroidConnected() {
        runOnUiThread {
            Toast.makeText(this, "Android 앱 연결이 완료됐어요.", Toast.LENGTH_SHORT).show()
            updateConnectionStatus()
            requestRequiredPermissions()
            SyncJobScheduler.schedule(this)
        }
    }

    fun onAndroidConnectFailed(message: String) {
        runOnUiThread {
            Toast.makeText(this, message, Toast.LENGTH_LONG).show()
            updateConnectionStatus()
        }
    }

    private fun buildLayout() {
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(Color.rgb(247, 250, 248))
        }

        val topBar = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(16), dp(10), dp(14), dp(10))
            minimumHeight = dp(68)
            background = roundedDrawable(Color.WHITE, dp(0), Color.rgb(231, 238, 234), dp(0))
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) elevation = dp(2).toFloat()
            setOnClickListener { openConnectorSettings() }
        }

        val brandMark = TextView(this).apply {
            text = "씀"
            textSize = 13f
            typeface = Typeface.DEFAULT_BOLD
            setTextColor(Color.WHITE)
            gravity = Gravity.CENTER
            background = roundedDrawable(Color.rgb(35, 98, 87), dp(18), Color.TRANSPARENT, 0)
        }

        val copyColumn = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER_VERTICAL
        }

        headerTitle = TextView(this).apply {
            textSize = 14f
            typeface = Typeface.DEFAULT_BOLD
            setTextColor(Color.rgb(25, 39, 36))
            includeFontPadding = false
            maxLines = 1
            ellipsize = TextUtils.TruncateAt.END
        }

        headerSubtitle = TextView(this).apply {
            textSize = 12f
            setTextColor(Color.rgb(95, 112, 106))
            includeFontPadding = false
            maxLines = 1
            ellipsize = TextUtils.TruncateAt.END
        }

        copyColumn.addView(headerTitle, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT))
        copyColumn.addView(headerSubtitle, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply {
            topMargin = dp(5)
        })

        actionPill = TextView(this).apply {
            textSize = 12f
            typeface = Typeface.DEFAULT_BOLD
            gravity = Gravity.CENTER
            minHeight = dp(34)
            setPadding(dp(13), 0, dp(13), 0)
            setOnClickListener {
                if (missingPermissions().isNotEmpty()) {
                    requestRequiredPermissions()
                } else {
                    openConnectorSettings()
                }
            }
        }

        topBar.addView(brandMark, LinearLayout.LayoutParams(dp(36), dp(36)))
        topBar.addView(
            copyColumn,
            LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f).apply {
                marginStart = dp(11)
                marginEnd = dp(12)
            }
        )
        topBar.addView(
            actionPill,
            LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, dp(34))
        )

        webView = WebView(this)
        root.addView(topBar, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT))
        root.addView(webView, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f))
        setContentView(root)
        applySystemBarInsets(root)
    }

    private fun applySystemBarInsets(root: LinearLayout) {
        root.setOnApplyWindowInsetsListener { view, insets ->
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                val systemBars = insets.getInsets(WindowInsets.Type.systemBars())
                view.setPadding(0, systemBars.top, 0, systemBars.bottom)
            } else {
                @Suppress("DEPRECATION")
                view.setPadding(0, insets.systemWindowInsetTop, 0, insets.systemWindowInsetBottom)
            }
            insets
        }
        root.requestApplyInsets()
    }

    private fun configureWebView() {
        CookieManager.getInstance().setAcceptCookie(true)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            CookieManager.getInstance().setAcceptThirdPartyCookies(webView, false)
        }

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            allowFileAccess = false
            allowContentAccess = false
            setSupportMultipleWindows(false)
            mixedContentMode = android.webkit.WebSettings.MIXED_CONTENT_NEVER_ALLOW
        }

        webView.addJavascriptInterface(AndroidBridge(this, configStore), "SseumSseumAndroid")
        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                return handleNavigation(request.url)
            }
        }
    }

    private fun handleNavigation(uri: Uri): Boolean {
        val url = uri.toString()
        if (AppConfig.isAllowedWebUrl(url)) return false
        startActivity(Intent(Intent.ACTION_VIEW, uri))
        return true
    }

    private fun updateConnectionStatus() {
        val missing = missingPermissions()
        val connected = configStore.isConnected()
        headerTitle.text = if (connected) "씀씀이 커넥터" else "Android 앱 연결"
        headerSubtitle.text = when {
            !connected -> "설정 탭에서 이 기기를 연결해 주세요"
            missing.isNotEmpty() -> "문자와 알림 권한이 필요합니다"
            else -> "카드 승인 문자 수신 대기 중"
        }
        actionPill.text = when {
            !connected -> "대기"
            missing.isNotEmpty() -> "권한 허용"
            else -> "설정"
        }
        actionPill.isEnabled = true
        actionPill.alpha = 1f
        actionPill.setTextColor(
            when {
                missing.isNotEmpty() -> Color.WHITE
                connected -> Color.rgb(35, 98, 87)
                else -> Color.rgb(113, 122, 119)
            }
        )
        actionPill.background = when {
            missing.isNotEmpty() -> roundedDrawable(Color.rgb(35, 98, 87), dp(17), Color.TRANSPARENT, 0)
            connected -> roundedDrawable(Color.rgb(226, 246, 238), dp(17), Color.rgb(188, 225, 212), dp(1))
            else -> roundedDrawable(Color.rgb(241, 244, 242), dp(17), Color.rgb(224, 230, 227), dp(1))
        }
    }

    private fun requestRequiredPermissions() {
        val missing = missingPermissions()
        if (missing.isNotEmpty() && Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            requestPermissions(missing, 7401)
        }
    }

    private fun openConnectorSettings() {
        ConnectorSettingsDialog(this, configStore) {
            updateConnectionStatus()
        }.show()
    }

    private fun missingPermissions(): Array<String> {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) return emptyArray()
        val permissions = mutableListOf(Manifest.permission.RECEIVE_SMS)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            permissions.add(Manifest.permission.POST_NOTIFICATIONS)
        }
        return permissions
            .filter { checkSelfPermission(it) != PackageManager.PERMISSION_GRANTED }
            .toTypedArray()
    }

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        updateConnectionStatus()
    }

    private fun dp(value: Int): Int {
        return (value * resources.displayMetrics.density).toInt()
    }

    private fun roundedDrawable(fillColor: Int, radius: Int, strokeColor: Int, strokeWidth: Int): GradientDrawable {
        return GradientDrawable().apply {
            shape = GradientDrawable.RECTANGLE
            cornerRadius = radius.toFloat()
            setColor(fillColor)
            if (strokeWidth > 0) setStroke(strokeWidth, strokeColor)
        }
    }
}
