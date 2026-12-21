import type { ReactNode } from 'react'

import { GlassCard, type GlassOptics } from '@/components/liquid-glass'

/** The site's own glass: deep blue, with a bright line where the light catches the rim. */
const OPTICS: GlassOptics = {
  borderColor: '#b9c9ff',
  borderAlpha: 0.42,
  borderWidth: 1,
  saturation: 1.7,
  dispersion: 0.5,
  dark: { tintColor: '#0c1547' },
}

type Props = { children?: ReactNode; className?: string; tint?: number; blur?: number }

export default function GlassPanel({ children, className = '', tint = 0.72, blur = 7 }: Props) {
  return (
    <GlassCard tint={tint} blur={blur} optics={OPTICS} className={`panel ${className}`}>
      {children}
    </GlassCard>
  )
}
