package com.studytracker.app

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.webkit.WebView

/**
 * Decides where a tapped link goes.
 *
 * Rule of thumb:
 *   - the app's OWN pages (same site) stay inside the WebView  -> the user keeps
 *     the app experience and his tabs work exactly as before;
 *   - LOGIN / OAuth / auth-callback URLs always stay inside the WebView, because
 *     sending them to the browser would break sign-in;
 *   - the "Exam Portal" page is deliberately sent to the DEFAULT BROWSER even
 *     though it lives on the same site (explicit allow-list entry);
 *   - every other http/https link (bookmarks, recruitment / official-site links,
 *     anything on another site) opens in the phone's DEFAULT BROWSER.
 *
 * If no browser is installed, [openInBrowser] returns false and the caller lets
 * the WebView load the URL instead, so the app never crashes.
 */
object LinkRouter {

    /**
     * Hosts that belong to the sign-in flow. A URL on any of these (or on a
     * sub-domain of any of these) must never leave the app.
     */
    private val AUTH_HOSTS = listOf(
        "accounts.google.com",
        "accounts.youtube.com",
        "accounts.google.co.in",
        "accounts.google.co.uk",
        "identitytoolkit.googleapis.com",
        "securetoken.googleapis.com",
        "oauth2.googleapis.com",
        "firebaseapp.com"
    )

    /** Path pieces that strictly mean Firebase/OAuth sign-in flow (never trap external exam portals like ssc.gov.in/login!). */
    private val AUTH_PATH_MARKERS = listOf(
        "/__/auth",
        "/__/firebase",
        "/auth/handler",
        "/auth/action",
        "/auth/callback"
    )

    /**
     * Same-site paths that must open in the DEFAULT BROWSER anyway
     * (TASK 2: the Exam Portal button).
     */
    private val PORTAL_PATHS = listOf("/portal")

    /** Schemes that are handled inside the app (never handed to a browser). */
    private val INTERNAL_SCHEMES = listOf(
        "http", "https", "about", "data", "blob", "javascript",
        "file", "content", "ws", "wss", "stwidget"
    )

    /** The host of his own site, e.g. "prstudytracker.ai.studio". */
    fun ownHost(ctx: Context): String {
        return try {
            Uri.parse(WidgetData.baseUrl(ctx)).host?.lowercase().orEmpty()
        } catch (e: Exception) {
            ""
        }
    }

    private fun hostMatches(host: String, candidate: String): Boolean {
        if (host.isEmpty() || candidate.isEmpty()) return false
        val h = host.lowercase()
        val c = candidate.lowercase()
        return h == c || h.endsWith("." + c)
    }

    /** True for every login / OAuth / auth-callback URL. */
    fun isAuthUrl(uri: Uri): Boolean {
        return try {
            val host = uri.host?.lowercase().orEmpty()
            val path = uri.path?.lowercase().orEmpty()
            val full = uri.toString().lowercase()

            if (host.isNotEmpty()) {
                for (h in AUTH_HOSTS) {
                    if (hostMatches(host, h)) return true
                }
            }
            if (path.isNotEmpty()) {
                for (m in AUTH_PATH_MARKERS) {
                    if (path.contains(m)) return true
                }
            }
            // Google sign-in popups are often on a blob: URL that carries the
            // original accounts.google.com address in its body - the host check
            // above catches the normal case, this catches the odd ones.
            if (full.contains("accounts.google.com") || full.contains("firebaseapp.com")) return true
            false
        } catch (e: Exception) {
            false
        }
    }

    /** True when the URL is one of his app's own pages. */
    fun isOwnPage(ctx: Context, uri: Uri): Boolean {
        return try {
            val own = ownHost(ctx)
            val host = uri.host?.lowercase().orEmpty()
            if (own.isEmpty() || host.isEmpty()) return false
            if (host == own) return true
            // tolerate the "www." prefix on either side
            if (host == "www.$own" || own == "www.$host") return true
            false
        } catch (e: Exception) {
            false
        }
    }

    /** TASK 2: the Exam Portal page - same site, but always the real browser. */
    fun isPortalUrl(uri: Uri): Boolean {
        return try {
            val path = uri.path?.lowercase().orEmpty()
            if (path.isEmpty()) return false
            for (p in PORTAL_PATHS) {
                if (path == p || path.startsWith("$p/")) return true
            }
            false
        } catch (e: Exception) {
            false
        }
    }

    /** True when this URL must leave the app and open in the default browser. */
    fun shouldOpenExternally(ctx: Context, url: String): Boolean {
        return try {
            if (url.isBlank()) return false
            val uri = Uri.parse(url)
            val scheme = uri.scheme?.lowercase().orEmpty()
            if (scheme != "http" && scheme != "https") return false
            // never send the sign-in flow outside the app
            if (isAuthUrl(uri)) return false
            // the Exam Portal button always goes to the browser
            if (isPortalUrl(uri)) return true
            // his own pages stay inside
            if (isOwnPage(ctx, uri)) return false
            // everything else is external
            true
        } catch (e: Exception) {
            false
        }
    }

    /**
     * Opens [url] with an ACTION_VIEW intent, i.e. the phone's DEFAULT BROWSER.
     * Returns true when the browser was started. Returns false when no browser
     * could handle it - the caller must then let the WebView load the URL, so the
     * user still sees the page instead of an error and the app never crashes.
     */
    fun openInBrowser(web: WebView?, url: String): Boolean {
        if (url.isBlank()) return false
        val ctx = web?.context ?: return false
        return try {
            val intent = Intent(Intent.ACTION_VIEW, Uri.parse(url))
            intent.addCategory(Intent.CATEGORY_BROWSABLE)
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            ctx.startActivity(intent)
            true
        } catch (e: Exception) {
            // ActivityNotFoundException (no browser) or anything else: fall back
            false
        }
    }

    /**
     * One place that decides what happens to a URL tapped inside the WebView.
     * Returns true when the app consumed the URL (the WebView must NOT load it).
     *
     * Used by both shouldOverrideUrlLoading overloads in WebAppActivity.
     */
    fun handle(activity: WebAppActivity, web: WebView?, url: String?): Boolean {
        val u = url?.trim().orEmpty()
        if (u.isEmpty()) return false
        return try {
            // the widget-settings custom scheme is handled by the app itself
            if (u.startsWith("stwidget:", ignoreCase = true)) {
                return activity.openWidgetSettings()
            }
            val scheme = try {
                Uri.parse(u).scheme?.lowercase().orEmpty()
            } catch (e: Exception) {
                ""
            }
            if (scheme.isNotEmpty() && !INTERNAL_SCHEMES.contains(scheme)) {
                // tel:, mailto:, market:, whatsapp:, intent: ... hand to the system
                return try {
                    val intent = Intent(Intent.ACTION_VIEW, Uri.parse(u))
                    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    activity.startActivity(intent)
                    true
                } catch (e: Exception) {
                    false
                }
            }
            if (shouldOpenExternally(activity, u)) {
                openInBrowser(web, u)
            } else {
                false   // his own page / the sign-in flow: keep it inside
            }
        } catch (e: Exception) {
            false
        }
    }
}
