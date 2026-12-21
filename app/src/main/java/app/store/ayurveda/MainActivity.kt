package app.store.ayurveda

import android.annotation.SuppressLint
import android.content.ActivityNotFoundException
import android.content.Intent
import android.graphics.Bitmap
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.Uri
import android.os.Bundle
import android.view.View
import android.webkit.CookieManager
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.ProgressBar
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import androidx.swiperefreshlayout.widget.SwipeRefreshLayout
import com.google.android.material.bottomnavigation.BottomNavigationView

/**
 * The store app: a native shell (splash, bottom navigation, offline screen, pull to refresh)
 * around the Shopify storefront. Store pages, cart and checkout all load inside the app;
 * UPI, phone, email, WhatsApp and social links open in their own apps.
 */
class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private lateinit var refresh: SwipeRefreshLayout
    private lateinit var progress: ProgressBar
    private lateinit var nav: BottomNavigationView
    private var showingOffline = false
    private var lastFailedUrl: String? = null

    private val storeUrl: String = BuildConfig.STORE_URL.trimEnd('/')

    // Tabs in the bottom bar -> store paths
    private val tabPaths = mapOf(
        R.id.tab_home to "/",
        R.id.tab_kit to "/products/couples-kit",
        R.id.tab_story to "/pages/our-story",
        R.id.tab_cart to "/cart",
        R.id.tab_account to "/account"
    )

    // Hosts that should open in their own app, not inside the store
    private val externalHosts = listOf(
        "wa.me", "api.whatsapp.com", "whatsapp.com",
        "instagram.com", "facebook.com", "youtube.com", "youtu.be", "x.com", "twitter.com",
        "play.google.com", "maps.google.com"
    )

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        installSplashScreen()
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        webView = findViewById(R.id.web_view)
        refresh = findViewById(R.id.refresh)
        progress = findViewById(R.id.progress)
        nav = findViewById(R.id.bottom_nav)

        with(webView.settings) {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            loadWithOverviewMode = true
            useWideViewPort = true
            mediaPlaybackRequiresUserGesture = true
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            setSupportMultipleWindows(false)
            userAgentString = "$userAgentString StoreApp/${BuildConfig.VERSION_NAME}"
        }
        CookieManager.getInstance().apply {
            setAcceptCookie(true)
            setAcceptThirdPartyCookies(webView, true) // needed by checkout and payment pages
        }

        webView.webViewClient = StoreClient()
        webView.webChromeClient = object : WebChromeClient() {
            override fun onProgressChanged(view: WebView, newProgress: Int) {
                progress.progress = newProgress
                progress.visibility = if (newProgress < 100) View.VISIBLE else View.GONE
            }
        }

        refresh.setColorSchemeResources(R.color.forest)
        refresh.setOnRefreshListener {
            if (showingOffline) retry() else webView.reload()
        }
        // Only allow pull-to-refresh when the page is scrolled to the top
        webView.viewTreeObserver.addOnScrollChangedListener {
            refresh.isEnabled = webView.scrollY == 0
        }

        nav.setOnItemSelectedListener { item ->
            tabPaths[item.itemId]?.let { path -> loadStore(path) }
            true
        }
        nav.setOnItemReselectedListener { item ->
            tabPaths[item.itemId]?.let { path -> loadStore(path) }
        }

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (webView.canGoBack() && !showingOffline) webView.goBack()
                else { isEnabled = false; onBackPressedDispatcher.onBackPressed() }
            }
        })

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState)
        } else {
            handleIncoming(intent) ?: loadStore("/")
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        handleIncoming(intent)
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        webView.saveState(outState)
    }

    /** Opens a link the app was launched with (e.g. from a notification), if it is a store link. */
    private fun handleIncoming(intent: Intent?): Unit? {
        val data = intent?.data ?: return null
        if (data.scheme == "https" || data.scheme == "http") {
            webView.loadUrl(data.toString())
            return Unit
        }
        return null
    }

    private fun loadStore(path: String) {
        if (!isOnline()) { showOffline(storeUrl + path); return }
        showingOffline = false
        webView.loadUrl(storeUrl + path)
    }

    private fun retry() {
        val target = lastFailedUrl ?: (storeUrl + "/")
        refresh.isRefreshing = false
        if (isOnline()) { showingOffline = false; webView.loadUrl(target) } else showOffline(target)
    }

    private fun showOffline(failedUrl: String) {
        lastFailedUrl = failedUrl
        showingOffline = true
        webView.loadUrl("file:///android_asset/offline.html")
    }

    private fun isOnline(): Boolean {
        val cm = getSystemService(ConnectivityManager::class.java) ?: return true
        val caps = cm.getNetworkCapabilities(cm.activeNetwork) ?: return false
        return caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
    }

    /** Highlights the bottom tab that matches the page being shown. */
    private fun syncTab(url: String) {
        val path = Uri.parse(url).path ?: "/"
        val match = when {
            path == "/" || path.isEmpty() -> R.id.tab_home
            path.startsWith("/products") -> R.id.tab_kit
            path.startsWith("/pages/our-story") -> R.id.tab_story
            path.startsWith("/cart") -> R.id.tab_cart
            path.startsWith("/account") -> R.id.tab_account
            else -> null
        }
        if (match != null && nav.selectedItemId != match) {
            nav.menu.findItem(match)?.isChecked = true
        }
    }

    private fun openExternally(uri: Uri): Boolean = try {
        startActivity(Intent(Intent.ACTION_VIEW, uri).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        true
    } catch (e: ActivityNotFoundException) {
        false
    }

    private inner class StoreClient : WebViewClient() {

        override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
            val uri = request.url
            val scheme = uri.scheme?.lowercase() ?: return false

            // Offline page "Try again" button
            if (scheme == "app" && uri.host == "retry") { retry(); return true }

            when (scheme) {
                "http", "https" -> {
                    val host = uri.host?.lowercase() ?: return false
                    val external = externalHosts.any { host == it || host.endsWith(".$it") }
                    return if (external) openExternally(uri) else false
                }
                "intent" -> {
                    // Payment pages often use intent:// links to open UPI apps
                    return try {
                        val intent = Intent.parseUri(uri.toString(), Intent.URI_INTENT_SCHEME)
                        intent.addCategory(Intent.CATEGORY_BROWSABLE)
                        intent.component = null
                        intent.selector = null
                        try {
                            startActivity(intent)
                        } catch (e: ActivityNotFoundException) {
                            intent.getStringExtra("browser_fallback_url")?.let { view.loadUrl(it) }
                        }
                        true
                    } catch (e: Exception) {
                        true
                    }
                }
                // upi://, tel:, mailto:, whatsapp:// and anything else: hand to the right app
                else -> {
                    openExternally(uri)
                    return true
                }
            }
        }

        override fun onPageStarted(view: WebView, url: String, favicon: Bitmap?) {
            if (!url.startsWith("file:")) syncTab(url)
        }

        override fun onPageFinished(view: WebView, url: String) {
            refresh.isRefreshing = false
        }

        override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
            if (request.isForMainFrame) {
                showOffline(request.url.toString())
            }
        }
    }
}
