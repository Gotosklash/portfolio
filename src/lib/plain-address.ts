/**
 * Keeps "#about" and the like out of the address bar. Links to a section stay ordinary links, so they
 * work without JavaScript and from other pages. Here the page scrolls there itself.
 */
export function keepAddressPlain() {
  const strip = () => {
    if (location.hash) history.replaceState(history.state, '', location.pathname + location.search)
  }

  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    const link = (event.target as Element).closest<HTMLAnchorElement>('a[href*="#"]')
    if (!link || link.target || link.origin !== location.origin || link.pathname !== location.pathname) return
    const target = document.getElementById(decodeURIComponent(link.hash.slice(1)))
    if (!target) return
    event.preventDefault()
    // Tab carries on from the section, as it does after an ordinary link to one.
    if (!target.hasAttribute('tabindex')) {
      target.tabIndex = -1
      target.addEventListener('blur', () => target.removeAttribute('tabindex'), { once: true })
    }
    target.focus({ preventScroll: true })
    target.scrollIntoView()
  })

  // Arriving from another page, the browser needs the ending until it has scrolled to the section.
  if (document.readyState === 'complete') strip()
  else addEventListener('load', () => requestAnimationFrame(strip), { once: true })
  addEventListener('hashchange', strip)
}
