import { GlassActionButton } from '@/components/liquid-glass'

const Copy = (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="9" y="9" width="11" height="11" rx="2.5" />
    <path d="M15 5.5A2.5 2.5 0 0 0 12.5 4h-6A2.5 2.5 0 0 0 4 6.5v6A2.5 2.5 0 0 0 5.5 15" />
  </svg>
)

export default function CopyEmail({ email }: { email: string }) {
  return (
    <GlassActionButton onAction={() => navigator.clipboard.writeText(email)} pendingLabel="Copying" successLabel="Copied" errorLabel="Couldn't copy" icon={Copy} resetAfter={2500} size="lg">
      Copy address
    </GlassActionButton>
  )
}
