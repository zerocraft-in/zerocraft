// lib/blog/schema.ts
import { z } from 'zod'

export const blogStatusValues = ['draft', 'published', 'archived'] as const
export type BlogStatus = (typeof blogStatusValues)[number]

export const blogStatusOptions = [
  { value: 'draft', label: 'Draft' },
  { value: 'published', label: 'Published' },
  { value: 'archived', label: 'Archived' },
] as const

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export function slugify(input: string) {
  return input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 90)
}

const stripHtml = (html: string) => html.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').trim()

export const blogFormSchema = z
  .object({
    title: z.string().trim().min(1, 'Title is required').max(140, 'Max 140 characters'),
    slug: z
      .string()
      .trim()
      .min(1, 'Slug is required')
      .max(90, 'Max 90 characters')
      .regex(SLUG_RE, 'Lowercase letters, numbers and hyphens only'),
    excerpt: z.string().max(300, 'Keep it under 300 characters'),
    content: z.string(),
    cover_image_url: z.union([z.literal(''), z.string().trim().url('Enter a valid URL')]),
    status: z.enum(blogStatusValues),
    tags: z.array(z.string().trim().min(1).max(32)).max(8, 'Up to 8 tags'),
  })
  .refine((v) => v.status !== 'published' || stripHtml(v.content).length > 0, {
    path: ['content'],
    message: 'Add some content before publishing',
  })

export type BlogFormValues = z.infer<typeof blogFormSchema>