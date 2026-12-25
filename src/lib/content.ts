import { getCollection, getEntry, type CollectionEntry } from 'astro:content'

export type Project = CollectionEntry<'projects'>

const MARK = 'TODO:'
export const isPlaceholder = (text: string) => text.trimStart().startsWith(MARK)
/** What a placeholder asks for, without its mark. */
export const plain = (text: string) => (isPlaceholder(text) ? text.trimStart().slice(MARK.length).trim() : text)

export async function getProfile() {
  const entry = await getEntry('profile', 'main')
  if (!entry) throw new Error('content/profile.yaml is missing or empty')
  return entry.data
}

/** Length of the longest word, so a title can be set as large as its line allows. */
export const longestWord = (text: string, least = 5) => Math.max(least, ...text.split(/\s+/).map((word) => word.length))

export const getProjects = async () => (await getCollection('projects')).sort((a, b) => a.data.order - b.data.order)

/** The home page shows the highlights. Projects marked `more` have a page of their own. */
export const getHighlights = async () => (await getProjects()).filter((project) => !project.data.more)
export const getMore = async () => (await getProjects()).filter((project) => project.data.more)

const LISTS = ['skills', 'education', 'certifications', 'achievements'] as const

/** The lists in content/, in the order they are written. */
export async function getList<Name extends (typeof LISTS)[number]>(name: Name) {
  const entry = await getEntry(name, 'main')
  return (entry?.data.items ?? []) as CollectionEntry<Name>['data']['items']
}

/** "https://www.example.com/" as "example.com". */
export const hostname = (address: string) => new URL(address).hostname.replace(/^www\./, '')

export const STATUS = {
  planned: 'Planned, coming soon',
  'in-progress': 'In progress',
  'on-hold': 'On hold',
  built: 'Built',
} as const

/** "1 in progress and 2 coming soon", counted from the projects themselves. */
export function tally(projects: Project[]) {
  const parts = (['built', 'in-progress', 'on-hold', 'planned'] as const).flatMap((status) => {
    const count = projects.filter((project) => project.data.status === status).length
    return count ? [`${count} ${status === 'planned' ? 'coming soon' : STATUS[status].toLowerCase()}`] : []
  })
  return new Intl.ListFormat('en', { type: 'conjunction' }).format(parts)
}

/** True while any content still says TODO:. Search engines are kept away until then. */
export async function hasPlaceholders() {
  const everything = await Promise.all([
    getProfile(),
    getProjects().then((projects) => projects.map(({ data, body }) => [{ ...data, images: [] }, body])),
    ...LISTS.map((name) => getList(name)),
  ])
  return JSON.stringify(everything).includes(MARK)
}
