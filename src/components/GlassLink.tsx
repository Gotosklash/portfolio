import type { ReactNode } from 'react'

import { GlassButton } from '@/components/liquid-glass'

type Props = { href: string; children?: ReactNode; primary?: boolean; size?: 'md' | 'lg' | 'xl'; newTab?: boolean }

/** A link that is a piece of glass. The primary one glows ember and is used once per view. */
export default function GlassLink({ href, children, primary = false, size = 'lg', newTab = false }: Props) {
  return (
    <GlassButton asChild size={size} material={primary ? 'tinted' : 'clear'} tint={0.45} className={primary ? 'glass-link is-primary' : 'glass-link'}>
      <a href={href} {...(newTab && { target: '_blank', rel: 'noopener' })}>
        {children}
      </a>
    </GlassButton>
  )
}
