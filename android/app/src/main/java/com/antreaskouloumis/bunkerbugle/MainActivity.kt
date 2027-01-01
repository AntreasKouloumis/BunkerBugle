package com.antreaskouloumis.bunkerbugle

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.app.ActivityOptions
import android.app.AlertDialog
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.graphics.Outline
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.view.Gravity
import android.view.View
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.ViewOutlineProvider
import android.view.WindowInsets
import android.webkit.JavascriptInterface
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.widget.FrameLayout
import android.widget.Toast
import com.google.mlkit.vision.barcode.common.Barcode
import com.google.mlkit.vision.codescanner.GmsBarcodeScannerOptions
import com.google.mlkit.vision.codescanner.GmsBarcodeScanning
import org.json.JSONArray
import org.json.JSONObject
import java.net.URL
import java.util.concurrent.FutureTask
import javax.net.ssl.HttpsURLConnection
import kotlin.concurrent.thread

/** Shows the page packed in the APK, and fetches its news. */
open class MainActivity : Activity() {
    /** A sheet over another app instead of a full screen. */
    protected open val floating = false
    private lateinit var web: WebView
    private var askedOverlay = false
    @Volatile private var bar = 0 // the navigation bar, in the units of the page

    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        val frame = Frame()
        web = page()
        frame.addView(web, FrameLayout.LayoutParams(MATCH_PARENT, MATCH_PARENT, Gravity.BOTTOM))
        if (floating) {
            frame.setOnClickListener { finish() }
            web.clipToOutline = true
            web.outlineProvider = object : ViewOutlineProvider() {
                override fun getOutline(view: View, outline: Outline) =
                    outline.setRoundRect(0, 0, view.width, view.height + dp(24), dp(24).toFloat())
            }
        } else frame.setBackgroundColor(getColor(R.color.room))
        keepClearOfBars(frame)
        setContentView(frame)
        screens += this
        if (floating) window.setDimAmount(0.6f)
        if (state == null) firstQuestions()
        if (state == null && !floating) opened(intent)
    }

    override fun onStart() {
        super.onStart()
        Store.screens++
        Link.hold(this, this)
        BubbleService.refresh()
        Nags.clear(this)
        Nags.schedule(this)
        web.resumeTimers()
        web.onResume()
    }

    override fun onResume() {
        super.onResume()
        if (askedOverlay) {
            askedOverlay = false
            if (Settings.canDrawOverlays(this)) turnBubble(true)
        } else BubbleService.start(this)
        askAboutNotices()
    }

    override fun onStop() {
        web.onPause()
        Store.screens--
        Link.release(this)
        BubbleService.refresh()
        super.onStop()
    }

    /** A closed panel waits behind the other apps with its page ready, so the next tap on the bubble shows it at once. */
    override fun finish() {
        if (!floating || !moveTaskToBack(true)) super.finish()
    }

    override fun onDestroy() {
        screens -= this
        web.destroy()
        super.onDestroy()
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        web.evaluateJavascript("!!(window.BunkerBugle && BunkerBugle.back())") {
            if (it != "true") if (floating) finish() else moveTaskToBack(true)
        }
    }

    // ---------- the page ----------

    /** A sheet covers most of the screen, or all that the keyboard leaves. The same size in all eight apps. */
    @SuppressLint("ViewConstructor") // only made in code
    private inner class Frame : FrameLayout(this) {
        override fun onMeasure(wide: Int, high: Int) {
            val room = MeasureSpec.getSize(high) - paddingTop - paddingBottom
            web.layoutParams.height = if (floating) minOf(room, (resources.displayMetrics.heightPixels * 0.86).toInt()) else room
            super.onMeasure(wide, high)
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun page() = WebView(this).apply {
        setBackgroundColor(getColor(R.color.room))
        isVerticalScrollBarEnabled = false
        overScrollMode = View.OVER_SCROLL_NEVER
        // Android's own long press would select or drag what is on the paper
        setOnLongClickListener { true }
        isHapticFeedbackEnabled = false
        settings.javaScriptEnabled = true
        settings.domStorageEnabled = true
        settings.mediaPlaybackRequiresUserGesture = false
        settings.allowFileAccess = false
        settings.allowContentAccess = false
        // The layout fills exactly one screen, so the system's text size cannot stretch it
        settings.textZoom = 100
        webViewClient = object : Files(applicationContext) {
            override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean { recreate(); return true }

            // Stories and the author's site open in the browser. The feeds come from outside, so nothing but a web address gets through.
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                if (request.url.scheme == "https" || request.url.scheme == "http") runCatching { startActivity(Intent(Intent.ACTION_VIEW, request.url)) }
                return true
            }
        }
        addJavascriptInterface(Screen(), "BunkerBugleApp")
        loadUrl(Link.HOME + "index.html")
    }

    /** What only a page with a screen can ask. */
    private inner class Screen : Bridge(applicationContext) {
        private val app = applicationContext

        @JavascriptInterface
        fun bar() = bar

        @JavascriptInterface
        fun nags() = Store.has(app, "nags", true) && allowed()

        @JavascriptInterface
        fun setBubble(on: Boolean) = runOnUiThread {
            turnBubble(on)
            if (on && !allowed() && Settings.canDrawOverlays(app)) askNotices()
        }

        @JavascriptInterface
        fun setNags(on: Boolean) = runOnUiThread {
            Store.set(app, "nags", on)
            Nags.schedule(app)
            if (on && !allowed()) askNotices()
            redraw()
        }

        /** Gets the feeds for the page, which may not read other sites itself. One that fails comes back empty. */
        @JavascriptInterface
        fun fetch(list: String) {
            val feeds = JSONArray(list).let { all -> List(all.length()) { all.getJSONObject(it) } }
            thread {
                val texts = feeds.map { feed -> FutureTask { read(feed.getString("url")) }.also { thread { it.run() } } }
                val raw = JSONObject()
                feeds.zip(texts).forEach { (feed, text) -> raw.put(feed.getString("id"), text.get()) }
                runOnUiThread { if (this@MainActivity in screens) web.evaluateJavascript("BunkerBugle.feeds($raw)", null) }
            }
        }

        /** Hands a take or a theory to the app the user picks. */
        @JavascriptInterface
        fun share(text: String) = runOnUiThread {
            startActivity(Intent.createChooser(Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text), null))
        }

        @JavascriptInterface
        fun scan() = runOnUiThread { scanCode() }

        @JavascriptInterface
        fun forget() = runOnUiThread { unpair() }
    }

    private fun read(url: String): String = runCatching {
        val line = URL(url).openConnection() as HttpsURLConnection
        try {
            line.connectTimeout = 8000
            line.readTimeout = 8000
            line.setRequestProperty("User-Agent", "BunkerBugle/0.1")
            if (line.responseCode == 200) line.inputStream.bufferedReader().use { it.readText() } else ""
        } finally { line.disconnect() }
    }.getOrDefault("")

    // ---------- the PC ----------

    private fun scanCode() {
        val options = GmsBarcodeScannerOptions.Builder().setBarcodeFormats(Barcode.FORMAT_QR_CODE).build()
        GmsBarcodeScanning.getClient(this, options).startScan()
            .addOnSuccessListener { Link.pair(this, it.rawValue.orEmpty()) }
            .addOnFailureListener { Toast.makeText(this, getString(R.string.scan_failed, it.message), Toast.LENGTH_LONG).show() }
    }

    private fun unpair() {
        AlertDialog.Builder(this).setMessage(R.string.unpair_ask)
            .setPositiveButton(R.string.unpair) { _, _ -> Link.forget(this) }
            .setNegativeButton(R.string.cancel, null).show()
    }

    /** A code read by another app: ask first, because any page could open such a link. */
    private fun opened(intent: Intent?) {
        val code = intent?.dataString?.takeIf { it.startsWith("bunkerbugle://") } ?: return
        AlertDialog.Builder(this).setMessage(R.string.pair_ask)
            .setPositiveButton(R.string.pair) { _, _ -> Link.pair(this, code) }
            .setNegativeButton(R.string.not_now, null).show()
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        opened(intent)
    }

    // ---------- permissions ----------

    private fun allowed() = Build.VERSION.SDK_INT < 33 || checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED

    private fun askNotices() {
        if (Build.VERSION.SDK_INT >= 33) requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 1)
    }

    /** Answered on this phone. The time of the install is part of the name, because a backup brings back the answer from before a reinstall. */
    private fun asked() = "asked" + packageManager.getPackageInfo(packageName, 0).firstInstallTime

    /** Once after every install, on the first screen, also when the hub opened it: the notifications, then the bubble. */
    private fun firstQuestions() {
        if (Store.has(this, asked())) return
        // An update of an app that has its bubble already
        if (Store.has(this, "bubble") && (Settings.canDrawOverlays(this) || Door.covered(this))) return Store.set(this, asked(), true)
        if (allowed()) offerBubble() else askNotices()
    }

    override fun onRequestPermissionsResult(code: Int, names: Array<String>, results: IntArray) {
        redraw()
        // The running bubble's notification appears only when it is posted again
        if (allowed()) BubbleService.start(this)
        if (results.isEmpty()) return
        if (!Store.has(this, asked())) offerBubble()
        else if (!allowed()) Toast.makeText(this, R.string.nags_blocked, Toast.LENGTH_LONG).show()
    }

    /** Once more when the bubble is on without its notification, because that is also where it turns off. */
    private fun askAboutNotices() {
        if (allowed() || !Store.has(this, "bubble") || Store.has(this, "toldNotices") || !Store.has(this, asked())) return
        Store.set(this, "toldNotices", true)
        AlertDialog.Builder(this).setMessage(R.string.notices_ask)
            .setPositiveButton(R.string.allow) { _, _ -> openNotices() }
            .setNegativeButton(R.string.not_now, null).show()
    }

    /** Android shows its own question only twice, its settings always work. */
    private fun openNotices() {
        if (shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS)) askNotices()
        else startActivity(Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, packageName))
    }

    private fun offerBubble() {
        AlertDialog.Builder(this).setMessage(R.string.bubble_offer).setCancelable(false)
            .setPositiveButton(R.string.turn_on) { _, _ -> Store.set(this, asked(), true); turnBubble(true) }
            .setNegativeButton(R.string.not_now) { _, _ -> Store.set(this, asked(), true); turnBubble(false) }.show()
    }

    private fun turnBubble(on: Boolean) {
        Store.set(this, "bubble", on)
        if (!on) stopService(Intent(this, BubbleService::class.java))
        else if (Door.covered(this)) { BubbleService.start(this); Toast.makeText(this, R.string.in_hub, Toast.LENGTH_LONG).show() }
        else if (Settings.canDrawOverlays(this)) BubbleService.start(this)
        else {
            askedOverlay = true
            startActivity(Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:$packageName")))
        }
        redraw()
    }

    private fun redraw() = web.evaluateJavascript("window.BunkerBugle && BunkerBugle.drawPhone()", null)

    // ---------- small helpers ----------

    private fun keepClearOfBars(frame: View) {
        if (Build.VERSION.SDK_INT < 30) return
        window.setDecorFitsSystemWindows(false)
        window.navigationBarColor = Color.TRANSPARENT
        window.isNavigationBarContrastEnforced = false
        frame.setOnApplyWindowInsetsListener { v, insets ->
            val bars = insets.getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout())
            val keyboard = insets.getInsets(WindowInsets.Type.ime()).bottom
            v.setPadding(bars.left, bars.top, bars.right, keyboard)
            // The page runs on behind the navigation bar, as in all eight apps. It only keeps its content above it.
            bar = if (keyboard > 0) 0 else (bars.bottom / resources.displayMetrics.density).toInt()
            web.evaluateJavascript("document.documentElement.style.setProperty('--bar', '${bar}px'); dispatchEvent(new Event('resize'))", null)
            WindowInsets.CONSUMED
        }
    }

    private fun dp(value: Int) = (value * resources.displayMetrics.density).toInt()

    companion object {
        private val screens = mutableSetOf<MainActivity>()

        /** The link changed, so the menu's words do too. */
        fun redrawAll() = screens.forEach { it.redraw() }

        /** Nobody looks, so the clocks of all pages stop until a screen or the link needs them. */
        fun restAll() { if (Store.screens == 0) screens.firstOrNull()?.web?.pauseTimers() }
    }
}

/** The same page in a sheet over the app you are in. A tap above it, or Back, closes it. */
class PanelActivity : MainActivity() {
    override val floating = true

    companion object {
        fun intent(context: Context): Intent = Intent(context, PanelActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)

        /** The quick slide up from the bubble. */
        fun motion(context: Context): Bundle? = ActivityOptions.makeCustomAnimation(context, R.anim.panel_in, 0).toBundle()
    }
}
