// app/studio/blog/[id]/page.tsx
import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { getSession } from '@/lib/supabase/server'
import { createPlatformAdminClient } from '@zerocraft/database/platform'
import { BlogForm, type BlogPost } from '@/components/blog/blog-form'

export const metadata: Metadata = { title: 'Edit post · Blog' }

export default async function EditBlogPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) redirect('/auth/login')

  const { id } = await params

  const { data: post } = await createPlatformAdminClient()
    .from('blog_posts')
    .select('id, title, slug, excerpt, content, cover_image_url, status, tags')
    .eq('id', id)
    .maybeSingle()

  if (!post) notFound()

  // key={id} remounts the form when navigating between posts, so no stale state leaks across.
  return <BlogForm key={post.id} mode="edit" post={post as BlogPost} />
}