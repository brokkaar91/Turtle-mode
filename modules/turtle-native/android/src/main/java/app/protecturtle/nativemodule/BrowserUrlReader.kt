package app.protecturtle.nativemodule

import android.view.accessibility.AccessibilityNodeInfo

/**
 * Closed websites: the rabbit holes, the back door, gambling and 18+ sites, and
 * Browser AI.
 *
 * Reads the HOST out of the browser's address bar, and nothing else: not the
 * page, not the tab list, and not what someone is typing there. Only the
 * browsers listed here are ever looked at, and only while a website is closed.
 */
object BrowserUrlReader {

  private val URL_BAR_IDS: Map<String, List<String>> = mapOf(
    "com.android.chrome" to listOf("com.android.chrome:id/url_bar"),
    "com.sec.android.app.sbrowser" to listOf(
      "com.sec.android.app.sbrowser:id/location_bar_edit_text",
    ),
    "org.mozilla.firefox" to listOf(
      "org.mozilla.firefox:id/mozac_browser_toolbar_url_view",
    ),
    "com.brave.browser" to listOf("com.brave.browser:id/url_bar"),
    "com.microsoft.emmx" to listOf("com.microsoft.emmx:id/url_bar"),
  )

  fun isBrowser(packageName: String): Boolean = URL_BAR_IDS.containsKey(packageName)

  /** Chrome's page for a new tab has a search box instead of an address bar. */
  private const val NEW_TAB_BOX = ":id/search_box_text"

  /**
   * The host in the address bar. Empty when there is none: a new tab, a search.
   * Null when nothing can be said: no bar on screen (a video over the whole
   * screen), or someone is typing in it. That is not a page they are on yet, and
   * a browser fills in "reddit.com" after three letters.
   */
  fun readHost(root: AccessibilityNodeInfo, packageName: String): String? {
    val ids = URL_BAR_IDS[packageName] ?: return null
    for (id in ids) {
      val nodes = root.findAccessibilityNodeInfosByViewId(id)
      try {
        if (nodes.any { it.isFocused }) return null
        if (nodes.isNotEmpty()) return nodes.firstNotNullOfOrNull { hostOf(it.text?.toString().orEmpty()) }.orEmpty()
      } finally {
        @Suppress("DEPRECATION")
        nodes.forEach { it.recycle() }
      }
    }
    val box = root.findAccessibilityNodeInfosByViewId(packageName + NEW_TAB_BOX)
    @Suppress("DEPRECATION")
    box.forEach { it.recycle() }
    return if (box.isEmpty()) null else ""
  }

  /**
   * Pull a host out of whatever the URL bar shows. Browsers display anything
   * from "chatgpt.com" to the full URL to a search phrase, so a value we cannot
   * read as a host is simply discarded.
   */
  internal fun hostOf(raw: String): String? {
    var value = raw.trim()
    if (value.isEmpty() || value.contains(' ')) return null

    value = value.removePrefix("https://").removePrefix("http://")
    value = value.substringBefore('/').substringBefore('?').substringBefore('#')
    value = value.substringAfter('@', value)
    value = value.substringBefore(':')
    value = value.removePrefix("www.").lowercase()

    // A host has at least one dot and no characters that cannot be in one.
    if (!value.contains('.')) return null
    if (value.any { !(it.isLetterOrDigit() || it == '.' || it == '-') }) return null
    return value
  }
}
