// A stale deployment gets one reload per URL. If persistence is unavailable,
// leave the error uncancelled so the page's loading fallback can handle it.
export function recoverPreload(event) {
  try {
    const key = 'lft-preload-reload'
    const url = window.location.href
    if (window.sessionStorage.getItem(key) === url) return
    window.sessionStorage.setItem(key, url)
  } catch { return }
  event.preventDefault()
  // The page fails to draw before the new one arrives. Its message stays hidden
  // meanwhile (base.css), unless the reload takes longer than ten seconds.
  const root = window.document.documentElement
  root.classList.add('reloading')
  window.setTimeout(() => root.classList.remove('reloading'), 10000)
  window.location.reload()
}
