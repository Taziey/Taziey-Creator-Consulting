import { Link, NavLink } from 'react-router-dom'
import { Skeleton } from './Skeleton'
import { useCopy, useSiteContent } from '@/lib/useSiteContent'
import { ThemeToggle } from './ThemeToggle'
import styles from './Nav.module.css'

/** Routes are fixed; only the labels are editable, hence the copy key. */
const NAV = [
  { to: '/', copyKey: 'nav.home' },
  { to: '/content', copyKey: 'nav.content' },
  { to: '/services', copyKey: 'nav.services' },
  { to: '/contact', copyKey: 'nav.contact' },
]

export function Nav() {
  const { ready } = useSiteContent()
  const copy = useCopy()

  return (
    <header className={styles.bar}>
      <nav className={styles.inner}>
        <Link to="/" className={styles.brand}>
          <img className={styles.mark} src="/icon.png" alt="" width={30} height={30} />
          {ready ? (
            <span className={styles.wordmark}>{copy('brand.wordmark')}</span>
          ) : (
            <Skeleton w={64} h={17} />
          )}
        </Link>
        <div className={styles.links}>
          {NAV.map((item) =>
            ready ? (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  isActive ? `${styles.link} ${styles['link--active']}` : styles.link
                }
              >
                {copy(item.copyKey)}
              </NavLink>
            ) : (
              // Same box as a link, so the bar doesn't shift when labels land.
              <span key={item.to} className={styles.link}>
                <Skeleton w={52} h={14} />
              </span>
            ),
          )}
          <ThemeToggle />
        </div>
      </nav>
    </header>
  )
}
