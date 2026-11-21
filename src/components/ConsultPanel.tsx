import { SmartLink } from '@/components/SmartLink'
import { useCopy } from '@/lib/useSiteContent'
import styles from './ConsultPanel.module.css'

/**
 * The one-off consultation call offer: pitch and bullets on the left, price
 * and booking button on the right. Closes both /services and /content, and
 * reads the same `services.consult.*` copy in both, so one edit in /admin
 * changes it everywhere.
 */
export function ConsultPanel() {
  const copy = useCopy()
  return (
    <section className={styles.consult}>
      <div className={styles.panel}>
        <div className={styles.body}>
          <div className={`eyebrow ${styles.eyebrow}`}>{copy('services.consult.eyebrow')}</div>
          <h2 className={styles.title}>{copy('services.consult.title')}</h2>
          <p className={styles.text}>{copy('services.consult.text')}</p>
          <div className={styles.bullets}>
            {copy('services.consult.bullets')
              .split('\n')
              .map((line) => line.trim())
              .filter(Boolean)
              .map((line) => (
                <div key={line} className={styles.bullet}>
                  <span className={styles.arrow}>&rarr;</span> {line}
                </div>
              ))}
          </div>
        </div>
        <div className={styles.priceCol}>
          <div className={styles.priceRow}>
            <div className={styles.price}>{copy('services.consult.price')}</div>
            <div className={styles.per}>{copy('services.consult.per')}</div>
          </div>
          <div className={styles.priceNote}>{copy('services.consult.price_note')}</div>
          <SmartLink to={copy('services.consult.book_href')} className={styles.book}>
            {copy('services.consult.book_label')}
          </SmartLink>
        </div>
      </div>
    </section>
  )
}
