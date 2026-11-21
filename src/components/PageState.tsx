import { useCopy, useSiteContent } from '@/lib/useSiteContent'
import styles from './PageState.module.css'

/** Error shell for a page whose content failed to load, with a retry. */
export function PageState({ children }: { children: React.ReactNode }) {
  const { refresh } = useSiteContent()
  const copy = useCopy()
  return (
    <div className={styles.wrap} role="status">
      <p className={styles.message}>{children}</p>
      <button type="button" className="btn btn--primary" onClick={refresh}>
        {copy('error.retry')}
      </button>
    </div>
  )
}
