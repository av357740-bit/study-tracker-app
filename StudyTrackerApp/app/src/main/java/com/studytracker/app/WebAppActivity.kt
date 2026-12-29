package com.studytracker.app

import android.annotation.SuppressLint
import android.content.ClipData
import android.content.ClipboardManager
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.media.RingtoneManager
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.provider.MediaStore
import android.provider.OpenableColumns
import android.util.Base64
import android.view.HapticFeedbackConstants
import android.view.View
import android.webkit.CookieManager
import android.webkit.JavascriptInterface
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import org.json.JSONArray
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.swiperefreshlayout.widget.SwipeRefreshLayout
import java.io.File

/** Shows your website full screen (no URL bar), with file import + export working. */
class WebAppActivity : AppCompatActivity() {

    private lateinit var web: WebView
    private lateinit var swipe: SwipeRefreshLayout

    /** True when the page itself can still scroll up - keeps pull-to-refresh honest. */
    @Volatile private var pageCanScrollUp = false

    inner class ScrollState {
        @JavascriptInterface
        fun setUp(canScrollUp: Boolean) { pageCanScrollUp = canScrollUp }
    }
    private var fileCallback: ValueCallback<Array<Uri>>? = null
    private var pageUrl: String = ""

    /**
     * The page a widget asked us to open (deep link). Empty for a normal launch.
     * It is consumed once, right after the page has finished loading.
     */
    private var pendingTab: String = ""
    private var pendingSubTab: String = ""
    private var pendingItemId: String = ""

    /** Throttle for the "a change was made inside the app" widget refresh. */
    @Volatile private var lastWidgetPush = 0L
    @Volatile private var lastSnapshotPush = 0L

    private var pendingToneCallbackId: String = ""

    private val pickFile = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        val cb = fileCallback ?: return@registerForActivityResult
        fileCallback = null
        val data = result.data
        cb.onReceiveValue(
            if (result.resultCode == RESULT_OK && data != null)
                WebChromeClient.FileChooserParams.parseResult(result.resultCode, data)
            else null
        )
    }

    private val pickCustomAudio = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        val cbId = pendingToneCallbackId
        pendingToneCallbackId = ""
        if (cbId.isBlank()) return@registerForActivityResult
        val uri = if (result.resultCode == RESULT_OK) result.data?.data else null
        if (uri == null) {
            deliverTonePickToWeb(cbId, "android_mp3", "", "")
            return@registerForActivityResult
        }
        try {
            contentResolver.takePersistableUriPermission(uri, Intent.FLAG_GRANT_READ_URI_PERMISSION)
        } catch (_: Exception) {
        }
        val name = queryDisplayName(uri).ifBlank { "Custom Audio.mp3" }
        deliverTonePickToWeb(cbId, "android_mp3", uri.toString(), name)
    }

    private val pickSystemRingtone = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        val cbId = pendingToneCallbackId
        pendingToneCallbackId = ""
        if (cbId.isBlank()) return@registerForActivityResult
        val uri: Uri? = if (result.resultCode == RESULT_OK) {
            @Suppress("DEPRECATION")
            result.data?.getParcelableExtra(RingtoneManager.EXTRA_RINGTONE_PICKED_URI)
        } else null
        if (uri == null) {
            deliverTonePickToWeb(cbId, "android_ringtone", "", "")
            return@registerForActivityResult
        }
        val name = try {
            RingtoneManager.getRingtone(this, uri)?.getTitle(this).orEmpty().ifBlank { "Phone Ringtone" }
        } catch (_: Exception) {
            "Phone Ringtone"
        }
        deliverTonePickToWeb(cbId, "android_ringtone", uri.toString(), name)
    }

    private fun queryDisplayName(uri: Uri): String {
        return try {
            contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { c ->
                if (c.moveToFirst()) c.getString(0).orEmpty() else ""
            }.orEmpty()
        } catch (_: Exception) {
            ""
        }
    }

    private fun deliverTonePickToWeb(cbId: String, source: String, uri: String, name: String) {
        runOnUiThread {
            try {
                if (!this::web.isInitialized) return@runOnUiThread
                val js = "window.__stOnAndroidTonePicked && window.__stOnAndroidTonePicked(" +
                    org.json.JSONObject.quote(cbId) + "," +
                    org.json.JSONObject.quote(source) + "," +
                    org.json.JSONObject.quote(uri) + "," +
                    org.json.JSONObject.quote(name) + ");"
                web.evaluateJavascript(js, null)
            } catch (_: Exception) {
            }
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_web)

        web = findViewById(R.id.web)
        swipe = findViewById(R.id.swipe)

        // Deep link: a widget or notification tap can ask for a specific page/subtab inside the app.
        try {
            pendingTab = intent?.getStringExtra(EXTRA_TAB).orEmpty()
            pendingSubTab = intent?.getStringExtra(EXTRA_SUBTAB).orEmpty()
            pendingItemId = intent?.getStringExtra(EXTRA_ITEM_ID).orEmpty()
        } catch (e: Exception) {
            pendingTab = ""
            pendingSubTab = ""
            pendingItemId = ""
        }

        // NOTE: the old floating gear icon was removed - it used to land on top
        // of the web app's own "Day N" counter. The widget-settings screen is now
        // opened from the web app's "Widget Settings" button, which navigates to
        // the custom URL scheme stwidget://settings (intercepted in the
        // WebViewClient below), so no in-app control is needed here.

        // No black/white flash: the web area already starts in the splash colour,
        // the same colour the launch theme uses as android:windowBackground.
        web.setBackgroundColor(ContextCompat.getColor(this, R.color.splash_bg))

        web.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true          // needed to serve the app from cache offline
            databaseEnabled = true
            useWideViewPort = true
            loadWithOverviewMode = true
            builtInZoomControls = false
            displayZoomControls = false
            mediaPlaybackRequiresUserGesture = false
            mixedContentMode = WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE
            // offline: with no connection, serve the last cached copy instead of an error
            cacheMode =
                if (isOnline()) WebSettings.LOAD_DEFAULT else WebSettings.LOAD_CACHE_ELSE_NETWORK
        }

        // Smooth hardware-accelerated WebView layer for fast launch & zero scroll jank
        web.setLayerType(View.LAYER_TYPE_HARDWARE, null)

        // v2.18.30: Permanently persist HttpOnly login session cookies across app restarts
        try {
            val cm = CookieManager.getInstance()
            cm.setAcceptCookie(true)
            cm.setAcceptThirdPartyCookies(web, true)
        } catch (_: Exception) {
        }

        // lets the page hand a backup file to Android to save in Downloads
        web.addJavascriptInterface(Saver(), "AndroidSaver")
        web.addJavascriptInterface(ScrollState(), "AndroidScroll")
        // lets the offline page's "Retry" button ask Android to reload
        web.addJavascriptInterface(Reloader(), "AndroidReloader")
        // lets the page hand us the user's sync ID (read from its web storage)
        web.addJavascriptInterface(SyncKeyBridge(), "AndroidSync")
        // TASK 3: lets the page ask Android for a test alarm and for a re-schedule
        // of the native alarms after it saves reminders.
        web.addJavascriptInterface(AlarmBridge(), "AndroidAlarm")
        // v2.18.23: lets the web app copy any link directly to Android Clipboard with a clean toast
        web.addJavascriptInterface(ClipboardBridge(), "AndroidClipboard")
        // v2.18.30 (Optional): lets the web app's Exit Confirmation Popup close the app in 1 tap
        web.addJavascriptInterface(AppBridge(), "AndroidApp")

        // v2.18.23: Native Click & Hold on any web link copies the URL directly to clipboard + toast
        web.isLongClickable = true
        web.setOnLongClickListener { view ->
            try {
                val hit = (view as? WebView)?.hitTestResult
                val hitType = hit?.type ?: WebView.HitTestResult.UNKNOWN_TYPE
                val extra = hit?.extra?.trim().orEmpty()
                if ((hitType == WebView.HitTestResult.SRC_ANCHOR_TYPE ||
                        hitType == WebView.HitTestResult.SRC_IMAGE_ANCHOR_TYPE) &&
                    (extra.startsWith("http://", ignoreCase = true) ||
                        extra.startsWith("https://", ignoreCase = true))
                ) {
                    copyUrlToClipboard(extra)
                    view.performHapticFeedback(HapticFeedbackConstants.LONG_PRESS)
                    return@setOnLongClickListener true
                }
            } catch (_: Exception) {
            }
            false
        }

        web.webViewClient = object : WebViewClient() {
            /**
             * Every tapped link passes through here (see [LinkRouter]):
             *   - stwidget://settings opens the widget-settings screen;
             *   - his own pages and every login / OAuth / auth-callback URL are
             *     loaded INSIDE the WebView;
             *   - the Exam Portal page (/portal) always opens in the browser;
             *   - any other http/https link opens in the phone's DEFAULT BROWSER,
             *     and if no browser is installed it loads in the WebView instead
             *     (no crash, no error page).
             */
            override fun shouldOverrideUrlLoading(
                view: WebView?,
                request: WebResourceRequest?
            ): Boolean {
                val url = request?.url?.toString() ?: return false
                // TASK 1 + TASK 2: one router decides everything.
                //   - his own pages and every login / OAuth / auth-callback URL
                //     stay INSIDE the app;
                //   - the Exam Portal page (/portal) always goes to the browser;
                //   - every other http/https link opens in the phone's DEFAULT
                //     BROWSER (falling back to the WebView when no browser exists).
                return LinkRouter.handle(this@WebAppActivity, view, url)
            }

            /**
             * Old overload, still called by the platform on some paths (and by
             * every "new window"/popup navigation that this WebView turns into a
             * normal load). It uses exactly the same routing rules.
             */
            @Deprecated("Deprecated in Java")
            override fun shouldOverrideUrlLoading(view: WebView?, url: String?): Boolean {
                val u = url ?: return false
                return LinkRouter.handle(this@WebAppActivity, view, u)
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                swipe.isRefreshing = false
                view?.evaluateJavascript(BLOB_PATCH_JS, null)
                view?.evaluateJavascript(SCROLL_TRACK_JS, null)
                // read the sync ID from the page's storage (and re-check after login)
                view?.evaluateJavascript(SYNC_KEY_JS, null)
                // tell Android the moment the page SAVES something, so the widgets
                // update immediately after a change made inside the app
                view?.evaluateJavascript(DATA_WATCH_JS, null)
                // TASK 3: expose the native alarm bridge to the page and ask for a
                // re-schedule once per page load (reminders may have changed)
                view?.evaluateJavascript(ALARM_BRIDGE_JS, null)
                // open the page the widget asked for (deep link), if any
                navigateToTab(view)
            }

            override fun onReceivedError(
                view: WebView?,
                request: WebResourceRequest?,
                error: WebResourceError?
            ) {
                // replace the page only when the MAIN page failed and we are offline
                if (request?.isForMainFrame == true) {
                    swipe.isRefreshing = false
                    if (!isOnline()) showOfflinePage(view)
                }
            }
        }

        web.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(
                view: WebView?,
                callback: ValueCallback<Array<Uri>>?,
                params: FileChooserParams?
            ): Boolean {
                fileCallback?.onReceiveValue(null)
                fileCallback = callback
                return try {
                    pickFile.launch(params!!.createIntent())
                    true
                } catch (e: Exception) {
                    fileCallback = null
                    false
                }
            }
        }

        web.setDownloadListener { url, _, _, _, _ ->
            if (url != null && !url.startsWith("blob:")) {
                try {
                    startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
                } catch (_: Exception) {
                }
            }
        }

        // Pull-to-refresh: flush any pending delete/save to cloud first, then reload cleanly
        swipe.setOnRefreshListener {
            if (isOnline()) {
                try {
                    web.evaluateJavascript(
                        "(function(){try{return (typeof window.__stFlushPendingBeforeReloadV226==='function')?window.__stFlushPendingBeforeReloadV226():'clean';}catch(e){return 'clean';}})();"
                    ) { result ->
                        val isPending = result?.contains("pending", ignoreCase = true) == true
                        if (isPending) {
                            web.postDelayed({ web.reload() }, 450L)
                        } else {
                            web.reload()
                        }
                    }
                } catch (_: Exception) {
                    web.reload()
                }
            } else {
                swipe.isRefreshing = false
                showOfflinePage(web)
            }
        }
        // only pull-to-refresh when the page is scrolled to the very top
        swipe.setOnChildScrollUpCallback { _, _ -> pageCanScrollUp || web.scrollY > 0 }

        // TASK 3: keep every window.open / target=_blank navigation inside this
        // one WebView, so it passes through shouldOverrideUrlLoading above and
        // therefore obeys the same routing rules (no invisible popup windows).
        try {
            web.settings.setSupportMultipleWindows(false)
        } catch (e: Exception) {
        }

        // TASK 3: create the alarm channel and mirror the reminders into native
        // alarms. Both are fully guarded.
        try {
            AlarmNotifier.ensureChannel(this)
        } catch (e: Exception) {
        }
        try {
            Thread {
                try {
                    ReminderScheduler.reschedule(applicationContext)
                } catch (e: Exception) {
                }
            }.start()
        } catch (e: Exception) {
        }

        // TASK 3: ask once for POST_NOTIFICATIONS (Android 13+). If it is denied
        // the app keeps working and the settings screen explains what to allow.
        try {
            if (Build.VERSION.SDK_INT >= 33 && !askedNotifications()) {
                markNotificationsAsked()
                AlarmGuidance.requestNotifications(this)
            }
        } catch (e: Exception) {
        }

        // v2.18.47: Clean Back Button handler:
        // 1) Close open popup/modal/drawer or navigate straight from any non-Home page to Home.
        // 2) On Home, 1st Back shows toast, 2nd Back within 2.5s closes immediately ('exit').
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (this@WebAppActivity::web.isInitialized) {
                    try {
                        web.evaluateJavascript(
                            "(function(){try{if(typeof window.__stHandleNativeBackV230==='function'){return window.__stHandleNativeBackV230();}}catch(e){}return 'nojs';})();"
                        ) { res ->
                            val clean = (res ?: "").replace("\"", "").trim()
                            if (clean.equals("exit", ignoreCase = true)) {
                                exitAppCleanly()
                                return@evaluateJavascript
                            }
                            if (clean.equals("handled", ignoreCase = true) || clean.equals("true", ignoreCase = true)) {
                                return@evaluateJavascript
                            }
                            if (clean.equals("nojs", ignoreCase = true) && web.canGoBack()) {
                                web.goBack()
                                return@evaluateJavascript
                            }
                            handleNativeDoubleBackExit()
                        }
                        return
                    } catch (_: Exception) {
                    }
                }
                handleNativeDoubleBackExit()
            }
        })

        pageUrl = WidgetData.baseUrl(this).ifBlank { getString(R.string.launch_url) }
        web.loadUrl(pageUrl)
    }

    /**
     * Opens the widget-settings screen. Called from [LinkRouter] when the page
     * navigates to the custom scheme stwidget://settings, so the WebView never
     * tries to load that URL (which would show an error page).
     */
    fun openWidgetSettings(): Boolean {
        return try {
            startActivity(Intent(this, SettingsActivity::class.java))
            true
        } catch (e: Exception) {
            // worst case the tap does nothing - never an error page
            true
        }
    }

    /** A widget or notification tap arrives while the app is already open: open the right page. */
    override fun onNewIntent(intent: Intent?) {
        super.onNewIntent(intent)
        try {
            setIntent(intent)
            val tab = intent?.getStringExtra(EXTRA_TAB).orEmpty()
            val subTab = intent?.getStringExtra(EXTRA_SUBTAB).orEmpty()
            val itemId = intent?.getStringExtra(EXTRA_ITEM_ID).orEmpty()
            if (tab.isNotBlank()) {
                pendingTab = tab
                pendingSubTab = subTab
                pendingItemId = itemId
                if (this::web.isInitialized) navigateToTab(web)
            }
        } catch (e: Exception) {
            // never let a deep link crash the app
        }
    }

    /**
     * Language-independent deep-link navigator (works identically in Hindi and English):
     * prefers `window.__stOpenDeepLinkV248(tab, subTab, itemId)` with a short retry loop
     * while page scripts boot, falling back to label clicking only if unavailable.
     */
    private fun navigateToTab(view: WebView?) {
        try {
            val tab = pendingTab
            val subTab = pendingSubTab
            val itemId = pendingItemId
            if (tab.isBlank() || view == null) return
            pendingTab = ""
            pendingSubTab = ""
            pendingItemId = ""
            val labels = tabLabels(tab)
            val qTab = org.json.JSONObject.quote(tab)
            val qSub = org.json.JSONObject.quote(subTab)
            val qItem = org.json.JSONObject.quote(itemId)
            val js = """
                (function(tab, subTab, itemId, labels){
                  var tries = 0;
                  function go(){
                    try {
                      if (typeof window.__stOpenDeepLinkV248 === 'function') {
                        window.__stOpenDeepLinkV248(tab, subTab, itemId);
                        return;
                      }
                    } catch(e){}
                    if (++tries < 10) {
                      setTimeout(go, 250);
                      return;
                    }
                    $NAV_JS_BODY
                  }
                  go();
                })($qTab, $qSub, $qItem, ${JSONArray(labels)});
            """.trimIndent()
            view.evaluateJavascript(js, null)
        } catch (e: Exception) {
            pendingTab = ""
            pendingSubTab = ""
            pendingItemId = ""
        }
    }

    /** The fallback labels (in order of preference) that identify each widget's page. */
    private fun tabLabels(tab: String): List<String> = when (tab.lowercase()) {
        "day", "home" -> listOf("Home", "Day", "Dashboard")
        "exam", "exams", "career" -> listOf("Career", "Exams", "Exam", "Upcoming Exam")
        "recruit", "selected_recruitments", "selected" -> listOf("Career", "Selected", "Recruitment", "Jobs")
        "other", "other_tasks" -> listOf("Other Tasks", "Other Task", "Tasks", "To-Do")
        "progress", "subjects" -> listOf("Progress", "Syllabus", "Subjects")
        "today", "todaytask" -> listOf("Today's Task", "Today's Plan", "Today", "Home")
        "clock" -> listOf("Clock")
        "classmate", "notices" -> listOf("AI ClassMate", "ClassMate", "Notices")
        "mcp" -> listOf("Automation", "ऑटोमेशन", "AI / MCP Connect", "AI/MCP")
        else -> emptyList()
    }

    override fun onResume() {
        super.onResume()
        try {
            if (this::web.isInitialized && isOnline()) {
                web.evaluateJavascript(
                    "try{if(typeof window.__stCheckLiveDeltaOnceV248==='function'){window.__stCheckLiveDeltaOnceV248('android_resume');}}catch(e){}",
                    null
                )
            }
        } catch (_: Exception) {
        }
    }

    override fun onPause() {
        super.onPause()
        try {
            CookieManager.getInstance().flush()
        } catch (_: Exception) {
        }
    }

    override fun onStop() {
        super.onStop()
        try {
            CookieManager.getInstance().flush()
        } catch (_: Exception) {
        }
        // A change made inside the app must reach the widgets straight away, so the
        // widgets are re-fetched when the user leaves the app. Throttled, and fully
        // guarded, so it can never crash the app.
        try {
            val now = System.currentTimeMillis()
            if (now - lastWidgetPush < 5000L) return
            lastWidgetPush = now
            Thread {
                try {
                    WidgetData.refreshAndUpdate(applicationContext)
                } catch (e: Exception) {
                }
            }.start()
        } catch (e: Exception) {
        }
    }

    /** True once we have already shown the Android 13 notification question. */
    private fun askedNotifications(): Boolean {
        return try {
            WidgetData.prefs(this).getBoolean(KEY_NOTIF_ASKED, false)
        } catch (e: Exception) {
            true
        }
    }

    private fun markNotificationsAsked() {
        try {
            WidgetData.prefs(this).edit().putBoolean(KEY_NOTIF_ASKED, true).apply()
        } catch (e: Exception) {
        }
    }

    private fun isOnline(): Boolean {
        return try {
            val cm = getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
            val net = cm.activeNetwork ?: return false
            val caps = cm.getNetworkCapabilities(net) ?: return false
            caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
        } catch (e: Exception) {
            false
        }
    }

    private fun showOfflinePage(view: WebView?) {
        view?.loadDataWithBaseURL(pageUrl, OFFLINE_HTML, "text/html", "utf-8", null)
    }

    /** Saves a base64 file (sent by the page) into the phone's Downloads folder. */
    inner class Saver {
        @JavascriptInterface
        fun save(name: String, mime: String, b64: String) {
            try {
                val bytes = Base64.decode(b64, Base64.DEFAULT)
                val safeName = if (name.isBlank()) "study-tracker-backup.json" else name
                var done = false
                if (Build.VERSION.SDK_INT >= 29) {
                    val values = ContentValues().apply {
                        put(MediaStore.MediaColumns.DISPLAY_NAME, safeName)
                        put(MediaStore.MediaColumns.MIME_TYPE, mime)
                        put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS)
                    }
                    val uri = contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
                    if (uri != null) {
                        contentResolver.openOutputStream(uri)?.use { it.write(bytes) }
                        done = true
                    }
                }
                if (!done) {
                    val dir = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS)
                    File(dir, safeName).writeBytes(bytes)
                }
                runOnUiThread {
                    Toast.makeText(this@WebAppActivity, "Saved to Downloads: $safeName", Toast.LENGTH_LONG).show()
                }
            } catch (e: Exception) {
                runOnUiThread {
                    Toast.makeText(this@WebAppActivity, "Could not save file", Toast.LENGTH_SHORT).show()
                }
            }
        }
    }

    /**
     * Receives the user's sync ID from the page (via JavaScript) and saves it to
     * the widget preferences, so the user never types it. Defensive: a bad or
     * missing value can never crash the app.
     */
    inner class SyncKeyBridge {
        /**
         * Called by the page the instant it SAVES user data, so every widget shows
         * the change immediately - no 30-minute wait.
         */
        @JavascriptInterface
        fun dataSaved() {
            try {
                val now = System.currentTimeMillis()
                if (now - lastWidgetPush < 3000L) return
                lastWidgetPush = now
                Thread {
                    try {
                        WidgetData.refreshAndUpdate(this@WebAppActivity.applicationContext)
                    } catch (e: Exception) {
                    }
                    // TASK 3: a saved reminder must be mirrored into a native alarm
                    try {
                        ReminderScheduler.reschedule(this@WebAppActivity.applicationContext)
                    } catch (e: Exception) {
                    }
                }.start()
            } catch (e: Exception) {
                // a value from the page must never crash the app
            }
        }

        /**
         * v2.18.48: Receives the latest local study snapshot JSON straight from saveData()
         * so Android widgets, Clock alarms, and ClassMate reminders refresh immediately (<200ms)
         * without waiting for a server round-trip.
         */
        @JavascriptInterface
        fun pushSnapshotJson(rawJson: String?) {
            try {
                val payload = rawJson?.trim().orEmpty()
                if (payload.isEmpty()) return
                val now = System.currentTimeMillis()
                if (now - lastSnapshotPush < 400L) return
                lastSnapshotPush = now
                Thread {
                    try {
                        WidgetData.saveLocalSnapshotJson(this@WebAppActivity.applicationContext, payload)
                    } catch (_: Exception) {
                    }
                }.start()
            } catch (_: Exception) {
            }
        }

        @JavascriptInterface
        fun onUserDataSaved(key: String? = null) {
            try {
                val k = key?.trim().orEmpty()
                if (k.isNotEmpty() && k != WidgetData.syncKey(this@WebAppActivity)) {
                    WidgetData.saveSyncKey(this@WebAppActivity, k)
                }
                lastWidgetPush = 0L
                dataSaved()
            } catch (_: Exception) {
            }
        }

        @JavascriptInterface
        fun setKey(key: String?) {
            try {
                val k = key?.trim().orEmpty()
                if (k.isEmpty()) return
                if (k == WidgetData.syncKey(this@WebAppActivity)) return
                WidgetData.saveSyncKey(this@WebAppActivity, k)
                // a new key means the widgets can now fetch data - refresh them
                Thread {
                    try {
                        WidgetData.refreshAndUpdate(this@WebAppActivity.applicationContext)
                    } catch (e: Exception) {
                    }
                }.start()
            } catch (e: Exception) {
                // never let a value from the page crash the app
            }
        }

        /**
         * v2.18.24: Called by Reset App so background widget fetches stop, saved sync key
         * & widget cache are wiped, and WebView HTTP cache + cookies are completely cleared.
         */
        @JavascriptInterface
        fun clearForReset() {
            try {
                lastWidgetPush = System.currentTimeMillis() + 25000L
                Thread {
                    try {
                        WidgetData.clearForReset(this@WebAppActivity.applicationContext)
                    } catch (_: Exception) {
                    }
                }.start()
                runOnUiThread {
                    try {
                        if (this@WebAppActivity::web.isInitialized) {
                            web.clearCache(true)
                        }
                    } catch (_: Exception) {
                    }
                    try {
                        val cm = CookieManager.getInstance()
                        cm.removeAllCookies(null)
                        cm.flush()
                    } catch (_: Exception) {
                    }
                }
            } catch (_: Exception) {
            }
        }
    }

    private fun copyUrlToClipboard(rawText: String) {
        try {
            val clean = rawText.trim().take(2048)
            if (clean.isEmpty()) return
            val cm = getSystemService(Context.CLIPBOARD_SERVICE) as? ClipboardManager ?: return
            cm.setPrimaryClip(ClipData.newPlainText("Study Tracker Link", clean))
            runOnUiThread {
                try {
                    Toast.makeText(this@WebAppActivity, "लिंक कॉपी हो गया", Toast.LENGTH_SHORT).show()
                } catch (_: Exception) {
                }
            }
        } catch (_: Exception) {
        }
    }

    /** v2.18.23: Direct clipboard bridge so long-pressing any link in JS copies cleanly on Android. */
    inner class ClipboardBridge {
        @JavascriptInterface
        fun copy(text: String?) {
            val v = text?.trim().orEmpty()
            if (v.isEmpty()) return
            copyUrlToClipboard(v)
        }
    }

    /**
     * TASK 3 - the native alarm bridge, available to the page as `AndroidAlarm`.
     *
     *   AndroidAlarm.testAlarm()    -> rings a real alarm 10 seconds from now
     *   AndroidAlarm.reschedule()   -> re-reads the reminders and re-schedules
     *                                  every native alarm (call it after saving
     *                                  reminders from the page)
     *   AndroidAlarm.status()       -> a JSON string with the alarm status
     *   AndroidAlarm.reminders()    -> a JSON string with the reminders Android
     *                                  has understood (for debugging)
     *
     * Every method is wrapped: a bad call from the page can never crash the app.
     */
    inner class AlarmBridge {
        @JavascriptInterface
        fun testAlarm() {
            try {
                val ok = ReminderScheduler.testAlarm(this@WebAppActivity)
                runOnUiThread {
                    try {
                        Toast.makeText(
                            this@WebAppActivity,
                            if (ok) getString(R.string.toast_test_alarm_set)
                            else getString(R.string.toast_test_alarm_failed),
                            Toast.LENGTH_LONG
                        ).show()
                    } catch (e: Exception) {
                    }
                }
            } catch (e: Exception) {
            }
        }

        @JavascriptInterface
        fun reschedule() {
            try {
                Thread {
                    try {
                        ReminderScheduler.reschedule(this@WebAppActivity.applicationContext)
                    } catch (e: Exception) {
                    }
                }.start()
            } catch (e: Exception) {
            }
        }

        @JavascriptInterface
        fun status(): String {
            return try {
                ReminderScheduler.statusJson(this@WebAppActivity)
            } catch (e: Exception) {
                "{}"
            }
        }

        @JavascriptInterface
        fun reminders(): String {
            return try {
                val arr = JSONArray()
                val cache = WidgetData.study(this@WebAppActivity)
                for (r in ClassMate.reminders(cache)) {
                    val o = org.json.JSONObject()
                    o.put("id", r.id)
                    o.put("title", r.title)
                    o.put("time", r.time)
                    o.put("date", r.date)
                    o.put("repeat", r.repeat)
                    o.put("enabled", r.enabled)
                    o.put("level", r.level)
                    arr.put(o)
                }
                arr.toString()
            } catch (e: Exception) {
                "[]"
            }
        }

        @JavascriptInterface
        fun scheduleTimer(seconds: Int, title: String?, notes: String?): Boolean {
            return try {
                AlarmNotifier.ensureChannel(this@WebAppActivity)
                val ok = ReminderScheduler.scheduleStudyTimer(
                    this@WebAppActivity,
                    seconds,
                    title.orEmpty(),
                    notes.orEmpty()
                )
                if (ok && seconds > 0) {
                    TimerOverlayService.startOrUpdate(
                        this@WebAppActivity,
                        title.orEmpty().ifBlank { "Study Timer" },
                        seconds,
                        wantOverlay = true
                    )
                }
                ok
            } catch (_: Exception) {
                false
            }
        }

        @JavascriptInterface
        fun cancelTimer(): Boolean {
            return try {
                TimerOverlayService.stop(this@WebAppActivity)
                ReminderScheduler.cancelStudyTimer(this@WebAppActivity)
            } catch (_: Exception) {
                false
            }
        }

        @JavascriptInterface
        fun hasOverlayPermission(): Boolean {
            return try { TimerOverlayService.canDrawOverlays(this@WebAppActivity) } catch (_: Exception) { false }
        }

        @JavascriptInterface
        fun openOverlayPermission(): Boolean {
            return try {
                TimerOverlayService.openOverlayPermissionSettings(this@WebAppActivity)
                true
            } catch (_: Exception) {
                false
            }
        }

        @JavascriptInterface
        fun startFloatingTimerOverlay(seconds: Int, title: String?): Boolean {
            return try {
                if (seconds <= 0) return false
                TimerOverlayService.startOrUpdate(
                    this@WebAppActivity,
                    title.orEmpty().ifBlank { "Study Timer" },
                    seconds,
                    wantOverlay = true
                )
                true
            } catch (_: Exception) {
                false
            }
        }

        @JavascriptInterface
        fun stopFloatingTimerOverlay(): Boolean {
            return try {
                TimerOverlayService.stop(this@WebAppActivity)
                true
            } catch (_: Exception) {
                false
            }
        }

        @JavascriptInterface
        fun syncClockAndNotify(json: String?) {
            val payload = json?.trim().orEmpty()
            if (payload.isEmpty()) return
            Thread {
                try {
                    SmartNotificationEngine.ensureChannels(this@WebAppActivity.applicationContext)
                    SmartNotificationEngine.saveSyncedPayload(this@WebAppActivity.applicationContext, payload)
                } catch (_: Exception) {
                }
            }.start()
        }

        @JavascriptInterface
        fun setTimerTone(toneJson: String?) {
            val raw = toneJson?.trim().orEmpty()
            if (raw.isEmpty()) return
            try {
                SmartNotificationEngine.saveTimerTone(this@WebAppActivity.applicationContext, raw)
            } catch (_: Exception) {
            }
        }

        @JavascriptInterface
        fun sendSmartNotification(category: String?, title: String?, body: String?, tab: String?): Boolean {
            return try {
                SmartNotificationEngine.sendSmartNotification(
                    this@WebAppActivity.applicationContext,
                    category.orEmpty().ifBlank { "morningPlan" },
                    title.orEmpty().ifBlank { "Study Tracker" },
                    body.orEmpty(),
                    tab.orEmpty().ifBlank { "home" },
                    bypassLimits = true
                )
            } catch (_: Exception) {
                false
            }
        }

        @JavascriptInterface
        fun scheduleTestSmartNotification(delaySeconds: Int): Boolean {
            return try {
                val sec = if (delaySeconds in 3..120) delaySeconds else 10
                val ok = SmartNotificationEngine.scheduleTestNotification(this@WebAppActivity.applicationContext, sec)
                runOnUiThread {
                    try {
                        Toast.makeText(
                            this@WebAppActivity,
                            if (ok) "Test set! अब ऐप बंद करें — ${sec}s में notification आएगा।"
                            else "Notification permission पहले allow करें।",
                            Toast.LENGTH_LONG
                        ).show()
                    } catch (_: Exception) {
                    }
                }
                ok
            } catch (_: Exception) {
                false
            }
        }

        @JavascriptInterface
        fun pickAudioFile(callbackId: String?) {
            val cb = callbackId?.trim().orEmpty()
            if (cb.isEmpty()) return
            runOnUiThread {
                try {
                    pendingToneCallbackId = cb
                    val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                        addCategory(Intent.CATEGORY_OPENABLE)
                        type = "audio/*"
                        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION)
                    }
                    pickCustomAudio.launch(intent)
                } catch (_: Exception) {
                    deliverTonePickToWeb(cb, "android_mp3", "", "")
                }
            }
        }

        @JavascriptInterface
        fun pickSystemRingtone(callbackId: String?) {
            val cb = callbackId?.trim().orEmpty()
            if (cb.isEmpty()) return
            runOnUiThread {
                try {
                    pendingToneCallbackId = cb
                    val intent = Intent(RingtoneManager.ACTION_RINGTONE_PICKER).apply {
                        putExtra(RingtoneManager.EXTRA_RINGTONE_TYPE, RingtoneManager.TYPE_ALL)
                        putExtra(RingtoneManager.EXTRA_RINGTONE_SHOW_DEFAULT, true)
                        putExtra(RingtoneManager.EXTRA_RINGTONE_SHOW_SILENT, false)
                        putExtra(RingtoneManager.EXTRA_RINGTONE_TITLE, "Choose Ringtone / Alarm Tone")
                    }
                    pickSystemRingtone.launch(intent)
                } catch (_: Exception) {
                    deliverTonePickToWeb(cb, "android_ringtone", "", "")
                }
            }
        }

        @JavascriptInterface
        fun previewRingtone(uri: String?, source: String?, loop: Boolean) {
            try {
                AlarmAudioPlayer.play(this@WebAppActivity.applicationContext, uri, source, loop)
            } catch (_: Exception) {
            }
        }

        @JavascriptInterface
        fun stopPreview() {
            try {
                AlarmAudioPlayer.stop()
            } catch (_: Exception) {
            }
        }

        @JavascriptInterface
        fun requestNotificationSetup() {
            runOnUiThread {
                try {
                    SmartNotificationEngine.ensureChannels(this@WebAppActivity)
                    AlarmNotifier.ensureChannel(this@WebAppActivity)
                    if (!AlarmGuidance.notificationsEnabled(this@WebAppActivity)) {
                        AlarmGuidance.requestNotifications(this@WebAppActivity)
                        AlarmGuidance.openNotificationSettings(this@WebAppActivity)
                    } else if (!ReminderScheduler.canExact(this@WebAppActivity)) {
                        AlarmGuidance.openExactAlarmSettings(this@WebAppActivity)
                    } else {
                        Toast.makeText(
                            this@WebAppActivity,
                            "Notifications & Alarms are already enabled!",
                            Toast.LENGTH_SHORT
                        ).show()
                    }
                } catch (_: Exception) {
                }
            }
        }
    }

    private var lastNativeBackMs: Long = 0L

    private fun exitAppCleanly() {
        runOnUiThread {
            try {
                finishAffinity()
            } catch (_: Exception) {
                finish()
            }
        }
    }

    /** Fallback double-back exit on Home/offline (zero blocking modal loop). */
    private fun handleNativeDoubleBackExit() {
        val now = System.currentTimeMillis()
        if (now - lastNativeBackMs <= 2500L) {
            lastNativeBackMs = 0L
            exitAppCleanly()
        } else {
            lastNativeBackMs = now
            runOnUiThread {
                try {
                    Toast.makeText(
                        this,
                        "ऐप बंद करने के लिए 1 बार और Back दबाएँ",
                        Toast.LENGTH_SHORT
                    ).show()
                } catch (_: Exception) {
                }
            }
        }
    }

    /** Called by the offline page's "Retry" button. */
    inner class Reloader {
        @JavascriptInterface
        fun retry() {
            runOnUiThread {
                if (isOnline()) {
                    swipe.isRefreshing = true
                    web.loadUrl(pageUrl)
                } else {
                    swipe.isRefreshing = false
                }
            }
        }
    }

    /** v2.18.30 (Optional): Called by the web Exit Confirmation Popup's "Exit" button. */
    inner class AppBridge {
        @JavascriptInterface
        fun exitApp() {
            runOnUiThread {
                try {
                    finishAffinity()
                } catch (_: Exception) {
                    finish()
                }
            }
        }
    }

    companion object {
        /** Extra used by a widget or notification to open a specific page (deep link). */
        const val EXTRA_TAB = "com.studytracker.app.EXTRA_TAB"
        const val EXTRA_SUBTAB = "com.studytracker.app.EXTRA_SUBTAB"
        const val EXTRA_ITEM_ID = "com.studytracker.app.EXTRA_ITEM_ID"

        /** Remembered so the notification question is asked only once. */
        private const val KEY_NOTIF_ASKED = "notif_asked"

        /**
         * Body of the deep-link script: taps the page's own control whose label
         * matches one of the requested labels. Never throws, never navigates away
         * if nothing matches.
         */
        private val NAV_JS_BODY = """
          try{
            function norm(s){ return String(s||'').replace(/[\u2018\u2019]/g,"'")
              .replace(/\s+/g,' ').trim().toLowerCase(); }
            var want=[]; for(var w=0;w<labels.length;w++){ want.push(norm(labels[w])); }
            var els=document.querySelectorAll('a,button,[role="tab"],[role="button"],[data-tab],li,div,span');
            var hit=null;
            for(var i=0;i<els.length;i++){
              var e=els[i], t=norm(e.textContent);
              if(!t || t.length>40) continue;
              if(want.indexOf(t)>=0){ hit=e; break; }
            }
            if(hit){ try{ hit.click(); }catch(e2){} }
          }catch(e){}
        """.trimIndent()

        /**
         * Watches the page's own network calls: as soon as it SAVES the user data
         * (any non-GET call to /api/user-data/), Android is told and every widget
         * is refreshed immediately.
         */
        private val DATA_WATCH_JS = """
        (function(){
          try{
            if (window.__stDataWatch) return; window.__stDataWatch = true;
            function ping(){ try{ if(window.__stResetInProgress) return; if(window.AndroidSync && window.AndroidSync.dataSaved){ window.AndroidSync.dataSaved(); } }catch(e){} }
            function isSave(u,m){ return String(m||'GET').toUpperCase()!=='GET' && String(u||'').indexOf('/api/user-data/')>=0 && String(u||'').indexOf('/reset')<0; }
            var of = window.fetch;
            if (of) {
              window.fetch = function(){
                var args = arguments;
                return of.apply(this, args).then(function(r){
                  try{
                    var u = (args && args[0] && (args[0].url || args[0])) || '';
                    var m = (args && args[1] && args[1].method) || 'GET';
                    if (isSave(u,m)) ping();
                  }catch(e){}
                  return r;
                });
              };
            }
            var oo = XMLHttpRequest.prototype.open, os = XMLHttpRequest.prototype.send;
            XMLHttpRequest.prototype.open = function(m,u){ this.__stUrl=u; this.__stM=m; return oo.apply(this, arguments); };
            XMLHttpRequest.prototype.send = function(){
              var x = this;
              try{
                x.addEventListener('load', function(){
                  try{ if (isSave(x.__stUrl, x.__stM)) ping(); }catch(e){}
                });
              }catch(e){}
              return os.apply(this, arguments);
            };
          }catch(e){}
        })();
        """.trimIndent()

        /**
         * TASK 3 - the JS glue for the native alarm engine.
         *
         * It gives the page a friendly `window.ClassMateAlarm` object and asks
         * Android to re-schedule the alarms once per page load. The page can also
         * call `AndroidAlarm.testAlarm()`, `AndroidAlarm.reschedule()`,
         * `AndroidAlarm.status()` and `AndroidAlarm.reminders()` directly.
         *
         * Everything is wrapped in try/catch: the page must never break.
         */
        private val ALARM_BRIDGE_JS = """
        (function(){
          try {
            function bridge(){ return window.AndroidAlarm || null; }
            window.ClassMateAlarm = {
              // ring a real alarm 10 seconds from now
              test: function(){ try{ if(bridge()) bridge().testAlarm(); }catch(e){} },
              // call this after saving reminders so Android re-schedules them
              reschedule: function(){ try{ if(bridge()) bridge().reschedule(); }catch(e){} },
              // JSON string: scheduled count, next time, permissions, quiet hours
              status: function(){ try{ return bridge() ? bridge().status() : '{}'; }catch(e){ return '{}'; } },
              // JSON string: the reminders Android has understood
              reminders: function(){ try{ return bridge() ? bridge().reminders() : '[]'; }catch(e){ return '[]'; } },
              // schedule / cancel background Study Timer native notification & alarm
              scheduleTimer: function(sec, title, notes){
                try{ return bridge() && bridge().scheduleTimer ? !!bridge().scheduleTimer(Number(sec)||0, String(title||''), String(notes||'')) : false; }catch(e){ return false; }
              },
              cancelTimer: function(){
                try{ return bridge() && bridge().cancelTimer ? !!bridge().cancelTimer() : false; }catch(e){ return false; }
              },
              hasOverlayPermission: function(){
                try{ return bridge() && bridge().hasOverlayPermission ? !!bridge().hasOverlayPermission() : false; }catch(e){ return false; }
              },
              openOverlayPermission: function(){
                try{ return bridge() && bridge().openOverlayPermission ? !!bridge().openOverlayPermission() : false; }catch(e){ return false; }
              },
              startFloatingTimerOverlay: function(sec, title){
                try{ return bridge() && bridge().startFloatingTimerOverlay ? !!bridge().startFloatingTimerOverlay(Number(sec)||0, String(title||'')) : false; }catch(e){ return false; }
              },
              stopFloatingTimerOverlay: function(){
                try{ return bridge() && bridge().stopFloatingTimerOverlay ? !!bridge().stopFloatingTimerOverlay() : false; }catch(e){ return false; }
              }
            };
            // one re-schedule per page load (the reminder list may have changed)
            if (bridge()) { try { bridge().reschedule(); } catch(e){} }
          } catch(e){}
        })();
        """.trimIndent()

        /**
         * v2.18.23: Zero-lag passive scroll tracker for SwipeRefreshLayout.
         * Replaces the old 400ms setInterval + full-DOM querySelectorAll scan with an
         * rAF-coalesced check on actual scroll events only.
         */
        private val SCROLL_TRACK_JS = """
        (function(){
          if (window.__stScrollTrackV223) return; window.__stScrollTrackV223 = true;
          var lastUp = null, rafId = 0, lastTarget = null;
          function compute(){
            rafId = 0;
            var up = false;
            try {
              var d = document.scrollingElement || document.documentElement;
              if ((window.scrollY || d.scrollTop || 0) > 1) up = true;
              if (!up && lastTarget && lastTarget.scrollTop > 1 && lastTarget.scrollHeight > lastTarget.clientHeight + 2) {
                up = true;
              }
              if (!up) {
                var mainEl = document.querySelector('main');
                if (mainEl && mainEl.scrollTop > 1) up = true;
              }
            } catch (e) {}
            if (up !== lastUp) {
              lastUp = up;
              if (window.AndroidScroll) { try { window.AndroidScroll.setUp(up); } catch(e){} }
            }
          }
          function schedule(ev){
            if (ev && ev.target && ev.target !== document && ev.target !== window && typeof ev.target.scrollTop === 'number') {
              lastTarget = ev.target;
            }
            if (!rafId) rafId = window.requestAnimationFrame(compute);
          }
          window.addEventListener('scroll', schedule, { passive: true, capture: true });
          document.addEventListener('scroll', schedule, { passive: true, capture: true });
          compute();
        })();
        """.trimIndent()

        private val BLOB_PATCH_JS = """
        (function(){
          if (window.__stPatch) return; window.__stPatch = true;
          var blobs = {}, origCreate = URL.createObjectURL.bind(URL);
          URL.createObjectURL = function(b){ var u = origCreate(b); blobs[u] = b; return u; };
          var origClick = HTMLAnchorElement.prototype.click;
          HTMLAnchorElement.prototype.click = function(){
            try {
              var href = this.href || '', name = this.getAttribute('download') || '';
              if (href.indexOf('blob:') === 0 && blobs[href]) {
                var b = blobs[href], fr = new FileReader();
                fr.onload = function(){
                  var s = String(fr.result), i = s.indexOf(',');
                  if (window.AndroidSaver) window.AndroidSaver.save(name, b.type || 'application/octet-stream', s.substring(i+1));
                };
                fr.readAsDataURL(b);
                return;
              }
            } catch(e){}
            return origClick.apply(this, arguments);
          };
        })();
        """.trimIndent()

        /**
         * Reads the user's sync ID from the page's own web storage and hands it to
         * Android. The web app stores it as a value like "user_k6ybd5g2smygt8sf";
         * we scan both localStorage and sessionStorage (by value AND by key name)
         * so the exact storage-key name does not matter. It runs once immediately
         * and then re-checks for a while, so it also catches a key that is only
         * set AFTER the user signs in.
         */
        private val SYNC_KEY_JS = """
        (function(){
          try {
            function isLoggedOut(){
              try {
                if (window.localStorage && window.localStorage.getItem('study_tracker_force_login') === 'true') return true;
                var cur = window.localStorage ? (window.localStorage.getItem('study_tracker_mcp_user_id') || '') : '';
                if (cur && cur.indexOf('guest_local_') === 0) return true;
              } catch(e){}
              return false;
            }
            function emit(k){
              if (window.AndroidSync && k && String(k).indexOf('guest_local_') !== 0) {
                try { window.AndroidSync.setKey(String(k)); } catch(e){}
              }
            }
            function fromStore(store){
              try {
                if (!store) return null;
                var direct = '';
                try { direct = store.getItem('study_tracker_mcp_user_id') || ''; } catch(e){}
                if (direct && direct.indexOf('guest_local_') === 0) return null;
                var dm = String(direct).match(/^user_[A-Za-z0-9_\-]+$/);
                if (dm) return dm[0];
                var authRaw = '';
                try { authRaw = store.getItem('study_tracker_auth_user') || ''; } catch(e){}
                if (authRaw) {
                  var am = String(authRaw).match(/user_[A-Za-z0-9_\-]+/);
                  if (am) return am[0];
                }
              } catch(e){}
              return null;
            }
            function scan(){
              if (isLoggedOut()) return false;
              var k = null;
              try { k = fromStore(window.localStorage); } catch(e){}
              if (!k) { try { k = fromStore(window.sessionStorage); } catch(e){} }
              if (k) { emit(k); return true; }
              return false;
            }
            if (!scan()) {
              var tries = 0;
              var t = setInterval(function(){
                try { if (scan()) { clearInterval(t); return; } } catch(e){}
                if (++tries > 15) { clearInterval(t); }
              }, 2000);
            }
          } catch(e){}
        })();
        """.trimIndent()

        /** Friendly page shown when there is no connection and no cached copy. */
        private val OFFLINE_HTML = """
        <!DOCTYPE html><html><head><meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <style>
          html,body{margin:0;height:100%;background:#05041A;color:#E5EAF5;
            font-family:-apple-system,"Segoe UI",Roboto,sans-serif}
          .box{height:100%;display:flex;flex-direction:column;align-items:center;
            justify-content:center;text-align:center;padding:24px;box-sizing:border-box}
          h1{font-size:20px;margin:0 0 10px}
          p{font-size:14px;color:#9FB0CC;line-height:1.5;margin:0 0 20px;max-width:420px}
          button{background:#0EA5E9;color:#ffffff;border:0;border-radius:12px;
            padding:12px 24px;font-size:15px}
        </style></head><body><div class="box">
          <h1>You are offline</h1>
          <p>Study Tracker could not reach the internet. Reconnect and tap Retry.
             If you have opened the app before, your last saved copy will load from the cache.</p>
          <button onclick="if(window.AndroidReloader){AndroidReloader.retry();}">Retry</button>
        </div></body></html>
        """.trimIndent()
    }
}
