package app.protecturtle.nativemodule

import android.app.Activity
import android.graphics.Rect
import android.os.Handler
import android.os.Looper
import android.view.View
import android.view.ViewTreeObserver

/**
 * Where the keyboard begins, every time that changes while it is up. React
 * Native tells it once, when the keyboard comes. Someone who then looks up an
 * emoji gets a higher one, over what they type.
 */
class KeyboardWatch(private val tell: (Double) -> Unit) : ViewTreeObserver.OnGlobalLayoutListener {

  private val main = Handler(Looper.getMainLooper())
  private val seen = Rect()
  private var root: View? = null
  private var last = -1

  fun start(activity: Activity?) {
    main.post {
      letGo()
      val view = activity?.window?.decorView ?: return@post
      root = view
      view.viewTreeObserver.addOnGlobalLayoutListener(this)
      onGlobalLayout()
    }
  }

  fun stop() {
    main.post { letGo() }
  }

  /** The same measure as React Native takes: the last line of the window that nothing covers. */
  override fun onGlobalLayout() {
    val view = root ?: return
    view.getWindowVisibleDisplayFrame(seen)
    if (seen.bottom == last) return
    last = seen.bottom
    tell(seen.bottom / view.resources.displayMetrics.density.toDouble())
  }

  private fun letGo() {
    root?.viewTreeObserver?.takeIf { it.isAlive }?.removeOnGlobalLayoutListener(this)
    root = null
    last = -1
  }
}
