/*
 * Whether the site may move by itself. The visitor's system setting decides first, and the
 * "Pause motion" button can stop it too. Styles read <html data-motion="off">.
 */

const EVENT = 'motionchange'
const KEY = 'motion'
const system = () => window.matchMedia('(prefers-reduced-motion: reduce)')

export const systemReduces = () => system().matches
export const motionAllowed = () => document.documentElement.dataset.motion !== 'off' && !systemReduces()

export function setMotion(on: boolean) {
  document.documentElement.dataset.motion = on ? 'on' : 'off'
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off')
  } catch {
    // Private windows may refuse storage: the choice then lasts for this page.
  }
  document.dispatchEvent(new CustomEvent(EVENT))
}

export function onMotion(listener: (allowed: boolean) => void) {
  const handle = () => listener(motionAllowed())
  document.addEventListener(EVENT, handle)
  const media = system()
  media.addEventListener('change', handle)
  return () => {
    document.removeEventListener(EVENT, handle)
    media.removeEventListener('change', handle)
  }
}
