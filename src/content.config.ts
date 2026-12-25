import { defineCollection } from 'astro:content'
import { file, glob } from 'astro/loaders'
import { z } from 'astro/zod'
import { parse } from 'yaml'

import { SHAPES } from './lib/shapes'
import { ANIMATIONS } from './skills/list'

/** An empty value or a full web address. */
const link = z.union([z.literal(''), z.url()]).default('')

/** Each YAML file is one entry. A file that holds a list becomes `{ items }`, which may be empty. */
const from = (name: string) =>
  file(`content/${name}.yaml`, {
    parser: (text) => {
      const data = parse(text) ?? []
      return [Array.isArray(data) ? { id: 'main', items: data } : { id: 'main', ...data }]
    },
  })
const list = <Shape extends z.ZodRawShape>(name: string, shape: Shape) => defineCollection({ loader: from(name), schema: z.object({ items: z.array(z.object(shape)) }) })

export const collections = {
  profile: defineCollection({
    loader: from('profile'),
    schema: z.object({
      name: z.string(),
      headline: z.string(),
      bio: z.array(z.string()).min(1),
      location: z.string().default(''),
      availability: z.string().default(''),
      description: z.string(),
      contact: z.object({ email: z.string(), github: link, linkedin: link, resume: z.string().default('') }),
    }),
  }),
  skills: list('skills', { name: z.string(), detail: z.string().default(''), animation: z.enum(ANIMATIONS) }),
  education: list('education', { program: z.string(), school: z.string(), dates: z.string() }),
  certifications: list('certifications', { name: z.string(), issuer: z.string().default(''), date: z.string().default(''), link }),
  achievements: list('achievements', { title: z.string(), detail: z.string().default(''), date: z.string().default(''), link }),
  projects: defineCollection({
    loader: glob({ pattern: '*.md', base: './content/projects' }),
    schema: ({ image }) =>
      z.object({
        title: z.string(),
        /** A few words shown small beside the title, such as "name pending". */
        note: z.string().default(''),
        summary: z.string(),
        status: z.enum(['planned', 'in-progress', 'on-hold', 'built']),
        order: z.number(),
        featured: z.boolean().default(false),
        more: z.boolean().default(false),
        stamp: z.string().default(''),
        role: z.string().default(''),
        dates: z.string().default(''),
        technologies: z.array(z.string()).default([]),
        categories: z.array(z.string()).default([]),
        art: z.enum(SHAPES).default('core'),
        images: z.array(z.object({ src: image(), alt: z.string() })).default([]),
        /** A short, silent clip in public/. The first picture stands in until it plays. */
        video: z.object({ file: z.string(), alt: z.string() }).optional(),
        demo: link,
        /** A related website. Its button shows the address, such as rijalventures.com. */
        website: link,
        repository: link,
      }),
  }),
}
