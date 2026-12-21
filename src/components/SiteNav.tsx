import { useEffect, useState } from 'react'

import { GlassPopover, GlassPopoverContent, GlassPopoverTrigger } from '@/components/liquid-glass/glass-popover'
import type { NavLink } from '@/lib/paths'

import GlassPanel from './GlassPanel'

/** The section a third of the way down the screen, or the page's own when it isn't the home page. */
function useSection(links: NavLink[], fixed?: string) {
  const [section, setSection] = useState(fixed ?? links[0].id)
  useEffect(() => {
    if (fixed) return
    /** A section without a link of its own counts as part of the last one before it that has one. */
    const owner = (element: Element | null): NavLink['id'] => {
      for (; element; element = element.previousElementSibling) {
        const link = links.find(({ id }) => id === element!.id)
        if (link) return link.id
      }
      return links[0].id
    }
    const seen = new IntersectionObserver(
      (entries) => entries.forEach((entry) => entry.isIntersecting && setSection(owner(entry.target))),
      { rootMargin: '-32% 0px -67% 0px' },
    )
    document.querySelectorAll('main section[id]').forEach((element) => seen.observe(element))
    return () => seen.disconnect()
  }, [links, fixed])
  return section
}

export default function SiteNav({ links, current }: { links: NavLink[]; current?: string }) {
  const section = useSection(links, current)
  const [open, setOpen] = useState(false)
  const items = links.map(({ id, label, href }) => (
    <li key={id}>
      <a href={href} aria-current={id === section ? 'location' : undefined} onClick={() => setOpen(false)}>
        {label}
      </a>
    </li>
  ))
  return (
    <nav className="site-nav" aria-label="Main">
      <GlassPanel className="nav-bar rounded-full" tint={0.46} blur={4}>
        <ul>{items}</ul>
      </GlassPanel>
      <div className="nav-menu">
        <GlassPopover open={open} onOpenChange={setOpen}>
          <GlassPopoverTrigger>Menu</GlassPopoverTrigger>
          <GlassPopoverContent over="edge" side="bottom" aria-label="Menu">
            <ul>{items}</ul>
          </GlassPopoverContent>
        </GlassPopover>
      </div>
    </nav>
  )
}
