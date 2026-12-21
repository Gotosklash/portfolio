/** A path inside the site, wherever it is hosted: GitHub Pages may serve it from /<repository>/. */
export const to = (path = '') => `${import.meta.env.BASE_URL.replace(/\/$/, '')}/${path.replace(/^\//, '')}`

export const SECTIONS = [
  { id: 'home', label: 'Home' },
  { id: 'projects', label: 'Projects' },
  { id: 'about', label: 'About' },
  { id: 'skills', label: 'Skills' },
  { id: 'contact', label: 'Contact' },
] as const

export const navLinks = () => SECTIONS.map(({ id, label }) => ({ id, label, href: to(`#${id}`) }))
export type NavLink = ReturnType<typeof navLinks>[number]
