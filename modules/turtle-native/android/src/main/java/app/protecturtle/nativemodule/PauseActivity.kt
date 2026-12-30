package app.protecturtle.nativemodule

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.provider.Browser
import android.util.Log

/**
 * The pause launcher.
 *
 * The pause UI itself is React Native, inside the app's own main activity, so
 * this activity exists only to bring that UI to the front over whatever app the
 * user just opened, and to hand back control afterwards. It is a separate task
 * excluded from recents, so it never leaves a card the user has to dismiss.
 *
 * "Let it go" sends the user HOME. It never force-stops the other app: we show a
 * screen and get out of the way (CLAUDE.md rule 5).
 */
class PauseActivity : Activity() {

  companion object {
    const val EXTRA_PACKAGE = "package"
    const val EXTRA_ROUTE = "route"

    /** Set while a pause is on screen, so we never stack two. */
    @Volatile
    var isShowing: Boolean = false
      private set

    /**
     * Bring the app's pause UI to the front. Returns false when the main
     * activity cannot be found, which means the app was killed and there is
     * nothing to show.
     *
     * Not hidden from the recent apps: Android throws away screens that were
     * started that way as soon as another app is opened ("recent-task-trimmed"
     * in its log, 2026-12-30), and then every shield waits for new ones.
     */
    fun show(context: Context, packageName: String, route: String): Boolean {
      val launch = context.packageManager.getLaunchIntentForPackage(context.packageName)
      if (launch == null) {
        Log.w(ForegroundBus.TAG, "No launch intent for our own package")
        return false
      }
      launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_REORDER_TO_FRONT)
      launch.putExtra(EXTRA_PACKAGE, packageName)
      launch.putExtra(EXTRA_ROUTE, route)
      isShowing = true
      context.startActivity(launch)
      return true
    }

    fun goHome(context: Context) {
      isShowing = false
      val home = Intent(Intent.ACTION_MAIN).apply {
        addCategory(Intent.CATEGORY_HOME)
        flags = Intent.FLAG_ACTIVITY_NEW_TASK
      }
      context.startActivity(home)
    }

    /**
     * "New tab" on the shield over a website: an empty page in that browser. The
     * closed site stays behind in its own tab, untouched; without this it is the
     * first thing there again with every opening of the browser. Our own id goes
     * along, so the browser uses the same empty tab the next time. False when
     * this browser will not open one.
     */
    fun openEmptyTab(context: Context, browser: String): Boolean {
      val page = if (browser == FIREFOX) FIREFOX_HOME else "about:blank"
      val intent = Intent(Intent.ACTION_VIEW, Uri.parse(page)).apply {
        setPackage(browser)
        flags = Intent.FLAG_ACTIVITY_NEW_TASK
        putExtra(Browser.EXTRA_APPLICATION_ID, context.packageName)
      }
      return try {
        context.startActivity(intent)
        isShowing = false
        true
      } catch (t: Throwable) {
        Log.w(ForegroundBus.TAG, "No empty tab in $browser: ${t.message}")
        false
      }
    }

    private const val FIREFOX = "org.mozilla.firefox"

    /** Firefox does not take an empty page from another app; this is its own address for its start page. */
    private const val FIREFOX_HOME = "fenix://home"

    /**
     * Close the pause and leave the user where they were — which, since we
     * never closed the other app, means simply stepping out of the way.
     */
    fun dismiss(activity: Activity?) {
      isShowing = false
      activity?.moveTaskToBack(true)
    }

    fun markClosed() {
      isShowing = false
    }
  }

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    // Nothing is drawn here; the React Native UI owns the pause. If this
    // activity is ever reached directly, hand straight over to it.
    val target = intent.getStringExtra(EXTRA_PACKAGE).orEmpty()
    val route = intent.getStringExtra(EXTRA_ROUTE) ?: "pause"
    show(this, target, route)
    finish()
  }

  override fun onDestroy() {
    markClosed()
    super.onDestroy()
  }
}
