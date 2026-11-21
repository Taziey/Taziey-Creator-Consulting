import { useEffect, useRef, useState } from 'react'
import { useCopy } from '@/lib/useSiteContent'
import type { ContactChannel } from '@/types'

/** How long the "Copied!" confirmation stays up. */
const COPIED_MS = 1800

/** Tooltip key for the channels that copy rather than link. */
const COPY_HINT: Partial<Record<ContactChannel['kind'], string>> = {
  email: 'contact.email.copy',
  discord: 'contact.discord.copy',
}

/** Email and Discord copy their handle; anything else follows its link. */
export function copiesHandle(kind: ContactChannel['kind']): boolean {
  return kind in COPY_HINT
}

async function writeClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    // Older Safari, or a non-secure context: the textarea + execCommand route
    // still works there.
    const area = document.createElement('textarea')
    area.value = text
    area.setAttribute('readonly', '')
    area.style.position = 'fixed'
    area.style.opacity = '0'
    document.body.appendChild(area)
    area.select()
    try {
      return document.execCommand('copy')
    } catch {
      return false
    } finally {
      area.remove()
    }
  }
}

interface Props {
  channel: ContactChannel
  className?: string
  /** Rendered inside the control; `copied` is true briefly after a copy. */
  children: (copied: boolean) => React.ReactNode
}

/**
 * The one control every contact channel uses, wherever it appears.
 *
 * Email and Discord copy the handle to the clipboard. A mailto link does
 * nothing for anyone on webmail, and a Discord username is something you
 * paste into the app's add-friend box. Twitter (and any other channel with a
 * link) opens that link in a new tab. A linkless channel is plain text.
 */
export function ChannelAction({ channel, className, children }: Props) {
  const copy = useCopy()
  const [copied, setCopied] = useState(false)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const hintKey = COPY_HINT[channel.kind]
  if (hintKey) {
    const onCopy = async () => {
      if (!(await writeClipboard(channel.handle))) return
      setCopied(true)
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setCopied(false), COPIED_MS)
    }
    return (
      <button type="button" className={className} onClick={onCopy} title={copy(hintKey)}>
        {children(copied)}
      </button>
    )
  }

  if (channel.href) {
    return (
      <a
        href={channel.href}
        className={className}
        target={channel.href.startsWith('http') ? '_blank' : undefined}
        rel="noreferrer"
      >
        {children(false)}
      </a>
    )
  }

  return <div className={className}>{children(false)}</div>
}
