// app/studio/blog/page.tsx
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getSession } from '@/lib/supabase/server'
import { createPlatformAdminClient } from '@zerocraft/database/platform'
import { BlogList } from '@/components/blog/blog-list'
import type { BlogTableRow } from '@/components/blog/blog-table'
import type { BlogStatus } from '@/lib/blog/schema'

export const metadata: Metadata = { title: 'Blog' }

export default async function BlogPage() {
  const session = await getSession()
  if (!session) redirect('/auth/login')

  const { data: posts } = await createPlatformAdminClient()
    .from('blog_posts')
    .select('id, title, slug, status, tags, created_at, updated_at, published_at')
    .order('created_at', { ascending: false })

  const rows: BlogTableRow[] = (posts ?? []).map((post) => ({
    id: post.id,
    title: post.title,
    slug: post.slug,
    status: post.status as BlogStatus,
    tags: Array.isArray(post.tags) ? post.tags : [],
    created_at: post.created_at,
    updated_at: post.updated_at,
    published_at: post.published_at,
  }))

  return <BlogList initialRows={rows} />
}