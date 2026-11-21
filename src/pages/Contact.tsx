import { ChannelAction } from '@/components/ChannelAction'
import { ChannelIcon } from '@/components/ChannelIcon'
import { ContactForm } from '@/components/ContactForm'
import { Skeleton, SkeletonScreen } from '@/components/Skeleton'
import { channelOfKind } from '@/lib/content'
import { useCopy, useSiteContent } from '@/lib/useSiteContent'
import { useDocumentTitle } from '@/lib/useDocumentTitle'
import type { ContactChannel } from '@/types'
import styles from './Contact.module.css'

/**
 * A channel card: icon, kicker and handle. Email and Discord copy their
 * handle on click, Twitter opens the profile — see `ChannelAction`.
 */
function Card({ channel, primary = false }: { channel: ContactChannel; primary?: boolean }) {
  const copy = useCopy()
  return (
    <ChannelAction
      channel={channel}
      className={`${styles.card} ${primary ? styles.primary : ''}`.trim()}
    >
      {(copied) => (
        <>
          <div className={styles.cardBody}>
            <span className={styles.icon}>
              <ChannelIcon kind={channel.kind} size={20} />
            </span>
            <div className={styles.cardText}>
              <div className={styles.kicker}>{channel.blurb}</div>
              <div className={primary ? styles.handleLg : styles.handle}>{channel.handle}</div>
            </div>
          </div>
          <span className={styles.copied} aria-live="polite">
            {copied && copy('contact.email.copied')}
          </span>
        </>
      )}
    </ChannelAction>
  )
}

/** Placeholder shaped like the real page. */
function ContactSkeleton() {
  return (
    <SkeletonScreen>
      <section className={styles.intro}>
        <div className={styles.skelCenter}>
          <Skeleton w="min(360px, 70%)" h={64} />
          <Skeleton w="min(520px, 90%)" h={18} />
        </div>
      </section>
      <div className={styles.body}>
        <Skeleton w="100%" h={560} radius="var(--r-xl)" />
        <div className={styles.aside}>
          <Skeleton w={130} h={13} />
          <Skeleton w="80%" h={15} />
          <Skeleton w="100%" h={98} radius="var(--r-lg)" />
          <div className={styles.pair}>
            <Skeleton w="100%" h={98} radius="var(--r-lg)" />
            <Skeleton w="100%" h={98} radius="var(--r-lg)" />
          </div>
        </div>
      </div>
    </SkeletonScreen>
  )
}

export function Contact() {
  const { content, ready } = useSiteContent()
  const copy = useCopy()
  useDocumentTitle('meta.title.contact')

  if (!ready) return <ContactSkeleton />

  const channels = content?.contact ?? []
  const email = channelOfKind(channels, 'email')
  const secondary = channels.filter((channel) => channel.kind !== 'email')

  return (
    <>
      <section className={styles.intro}>
        <div className={styles.glow} aria-hidden="true" />
        <h1 className={styles.title}>{copy('contact.title')}</h1>
        <p className={styles.lede}>{copy('contact.lede')}</p>
      </section>

      <div className={styles.body}>
        <ContactForm niches={content?.niches.map((n) => n.name) ?? []} />

        <aside className={styles.aside}>
          <div className={styles.asideHead}>
            <div className="eyebrow">{copy('contact.aside.eyebrow')}</div>
            <p className={styles.asideNote}>{copy('contact.aside.note')}</p>
          </div>

          {email && <Card channel={email} primary />}

          <div className={styles.pair}>
            {secondary.map((channel) => (
              <Card key={channel.id} channel={channel} />
            ))}
          </div>

          <div className={styles.note}>{copy('contact.aside.footnote')}</div>
        </aside>
      </div>
    </>
  )
}
