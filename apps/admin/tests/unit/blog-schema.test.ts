import { describe, it, expect } from 'vitest'
import { blogFormSchema, type BlogFormValues } from '@/lib/blog/schema'

describe('blogFormSchema', () => {
  it('accepts a valid draft post', () => {
    const result = blogFormSchema.safeParse({
      title: 'My Post',
      slug: 'my-post',
      excerpt: 'A short summary',
      content: '<p>Hello world</p>',
      cover_image_url: '',
      status: 'draft',
      tags: ['design', 'zerocraft'],
    })
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.title).toBe('My Post')
      expect(result.data.status).toBe('draft')
    }
  })

  it('accepts a valid published post with content', () => {
    const result = blogFormSchema.safeParse({
      title: 'Published Post',
      slug: 'published-post',
      excerpt: 'Summary',
      content: '<p>Some content</p>',
      cover_image_url: 'https://cdn.example.com/image.jpg',
      status: 'published',
      tags: [],
    })
    expect(result.success).toBe(true)
  })

  it('rejects empty title', () => {
    const result = blogFormSchema.safeParse({
      title: '',
      slug: 'my-post',
      excerpt: '',
      content: '',
      cover_image_url: '',
      status: 'draft',
      tags: [],
    })
    expect(result.success).toBe(false)
    if (!result.success) {
      const flat = result.error.flatten()
      expect(flat.fieldErrors.title).toBeDefined()
      expect(flat.fieldErrors.title![0]).toContain('Title is required')
    }
  })

  it('rejects invalid slug format', () => {
    const result = blogFormSchema.safeParse({
      title: 'My Post',
      slug: 'My Post!', // uppercase and spaces
      excerpt: '',
      content: '',
      cover_image_url: '',
      status: 'draft',
      tags: [],
    })
    expect(result.success).toBe(false)
    if (!result.success) {
      const flat = result.error.flatten()
      expect(flat.fieldErrors.slug).toBeDefined()
      expect(flat.fieldErrors.slug![0]).toContain(
        'Lowercase letters, numbers and hyphens only'
      )
    }
  })

  it('rejects published post without content', () => {
    const result = blogFormSchema.safeParse({
      title: 'My Post',
      slug: 'my-post',
      excerpt: '',
      content: '',
      cover_image_url: '',
      status: 'published',
      tags: [],
    })
    expect(result.success).toBe(false)
    if (!result.success) {
      const flat = result.error.flatten()
      expect(flat.fieldErrors.content).toBeDefined()
      expect(flat.fieldErrors.content![0]).toContain(
        'Add some content before publishing'
      )
    }
  })

  it('rejects more than 8 tags', () => {
    const result = blogFormSchema.safeParse({
      title: 'My Post',
      slug: 'my-post',
      excerpt: '',
      content: '',
      cover_image_url: '',
      status: 'draft',
      tags: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'],
    })
    expect(result.success).toBe(false)
    if (!result.success) {
      const flat = result.error.flatten()
      expect(flat.fieldErrors.tags).toBeDefined()
      expect(flat.fieldErrors.tags![0]).toContain('Up to 8 tags')
    }
  })

  it('rejects invalid cover image URL', () => {
    const result = blogFormSchema.safeParse({
      title: 'My Post',
      slug: 'my-post',
      excerpt: '',
      content: '',
      cover_image_url: 'not-a-url',
      status: 'draft',
      tags: [],
    })
    expect(result.success).toBe(false)
    if (!result.success) {
      const flat = result.error.flatten()
      expect(flat.fieldErrors.cover_image_url).toBeDefined()
      expect(flat.fieldErrors.cover_image_url![0]).toContain(
        'Enter a valid URL'
      )
    }
  })

  it('trims whitespace from title', () => {
    const result = blogFormSchema.safeParse({
      title: '  My Post  ',
      slug: 'my-post',
      excerpt: '',
      content: '',
      cover_image_url: '',
      status: 'draft',
      tags: [],
    })
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.title).toBe('My Post')
    }
  })
})
