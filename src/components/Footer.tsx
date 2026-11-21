import { ChannelAction } from './ChannelAction'
import { ChannelIcon } from './ChannelIcon'
import { Skeleton } from './Skeleton'
import { useCopy, useSiteContent } from '@/lib/useSiteContent'
import styles from './Footer.module.css'

export function Footer() {
  const { content, ready } = useSiteContent()
  const copy = useCopy()
  const channels = content?.contact ?? []

  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        {ready ? (
          <>
            <div className={styles.copy}>{copy('footer.copy')}</div>
            <div className={styles.links}>
              {channels.map((channel) => (
                <ChannelAction key={channel.id} channel={channel} className={styles.link}>
                  {(copied) => (
                    <>
                      <ChannelIcon kind={channel.kind} size={16} />
                      <span aria-live="polite">
                        {copied ? copy('contact.email.copied') : channel.label}
                      </span>
                    </>
                  )}
                </ChannelAction>
              ))}
            </div>
          </>
        ) : (
          <>
            <Skeleton w={110} h={14} />
            <Skeleton w={220} h={14} />
          </>
        )}
      </div>
    </footer>
  )
}
