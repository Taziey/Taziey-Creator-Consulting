import { ChannelAction } from '@/components/ChannelAction'
import { ChannelIcon } from '@/components/ChannelIcon'
import { channelOfKind } from '@/lib/content'
import { useCopy, useSiteContent } from '@/lib/useSiteContent'
import styles from './ContactCta.module.css'

export function ContactCta() {
  const { content } = useSiteContent()
  const copy = useCopy()
  const channels = content?.contact ?? []

  return (
    <section className={styles.section}>
      <div className={styles.panel}>
        <div>
          <h2 className={styles.title}>{copy('home.cta.title')}</h2>
          <p className={styles.blurb}>{copy('home.cta.blurb')}</p>
        </div>
        <div className={styles.channels}>
          {(['email', 'discord', 'twitter'] as const).map((kind) => {
            const channel = channelOfKind(channels, kind)
            if (!channel) return null
            return (
              <ChannelAction
                key={channel.id}
                channel={channel}
                className={`${styles.row} ${kind === 'email' ? styles['row--primary'] : ''}`.trim()}
              >
                {(copied) => (
                  <>
                    <span className={styles.handle}>
                      <ChannelIcon kind={kind} size={17} />
                      <span className={styles.handleText}>{channel.handle}</span>
                    </span>
                    <span className={styles.kind} aria-live="polite">
                      {copied ? copy('contact.email.copied') : channel.label}
                    </span>
                  </>
                )}
              </ChannelAction>
            )
          })}
        </div>
      </div>
    </section>
  )
}
