import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useCopy, useSiteContent } from '@/lib/useSiteContent'
import styles from './ScrollHint.module.css'

/** Scrolled further than this and the visitor has clearly found the scroll. */
const HIDE_AFTER_PX = 40
/** Less page than this below the fold isn't worth pointing at. */
const MIN_ROOM_PX = 120

/**
 * Bouncing chevron pinned to the bottom of the screen on phones, saying
 * "there's more below". It shows only while the visitor is at the top of a
 * page that actually scrolls, and leaves as soon as they scroll. The CSS keeps
 * it to small screens.
 */
export function ScrollHint() {
  const { ready } = useSiteContent()
  const { pathname } = useLocation()
  const copy = useCopy()
  const [show, setShow] = useState(false)

  useEffect(() => {
    if (!ready) {
      setShow(false)
      return
    }
    const update = () => {
      const room = document.documentElement.scrollHeight - window.innerHeight
      setShow(room > MIN_ROOM_PX && window.scrollY < HIDE_AFTER_PX)
    }
    update()
    // Images and late layout can grow the page after the first measure.
    const observer = new ResizeObserver(update)
    observer.observe(document.body)
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [ready, pathname])

  return (
    <button
      type="button"
      className={styles.hint}
      data-show={show || undefined}
      aria-hidden={!show}
      tabIndex={show ? 0 : -1}
      aria-label={copy('scroll_hint.label')}
      onClick={() => window.scrollBy({ top: window.innerHeight * 0.75, behavior: 'smooth' })}
    >
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
        <path
          d="m6 9.5 6 6 6-6"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  )
}
