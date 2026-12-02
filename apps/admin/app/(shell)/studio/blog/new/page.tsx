// app/studio/blog/new/page.tsx
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getSession } from '@/lib/supabase/server'
import { BlogForm } from '@/components/blog/blog-form'

export const metadata: Metadata = { title: 'New post · Blog' }

export default async function NewBlogPage() {
  const session = await getSession()
  if (!session) redirect('/auth/login')

  // The form renders its own header (back link, save state, actions).
  return <BlogForm mode="create" />
}