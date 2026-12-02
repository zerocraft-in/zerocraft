// lib/blog/actions.ts
'use server'

import { revalidatePath } from 'next/cache'
import sanitizeHtml from 'sanitize-html'
import type { ZodError } from 'zod'
import { requirePermission } from '@/lib/permissions/server'
import { auditLog } from '@/lib/audit-log'
import { createPlatformAdminClient } from '@zerocraft/database/platform'
import { getWorkspaceIdBySlug } from '@/lib/settings/data'
import { blogFormSchema, blogStatusValues, type BlogFormValues, type BlogStatus } from './schema'

export type BlogActionState = {
  status: 'idle' | 'success' | 'error'
  message?: string
  fieldErrors?: Partial<Record<keyof BlogFormValues, string>>
  payload?: { id?: string }
}

/** Only allow what the editor can produce. Never trust client HTML. */
const CLEAN: sanitizeHtml.IOptions = {
  allowedTags: ['h2', 'h3', 'p', 'br', 'hr', 'strong', 'em', 's', 'u', 'code', 'pre', 'blockquote', 'ul', 'ol', 'li', 'a'],
  allowedAttributes: { a: ['href', 'target', 'rel'] },
  allowedSchemes: ['http', 'https', 'mailto'],
  transformTags: {
    a: sanitizeHtml.simpleTransform('a', { rel: 'noopener noreferrer nofollow', target: '_blank' }),
  },
}

const fail = (message: string, extra: Partial<BlogActionState> = {}): BlogActionState => ({
  status: 'error',
  message,
  ...extra,
})

function fieldErrors(error: ZodError) {
  const out: Partial<Record<keyof BlogFormValues, string>> = {}
  for (const issue of error.issues) {
    const key = issue.path[0] as keyof BlogFormValues | undefined
    if (key && !out[key]) out[key] = issue.message
  }
  return out
}

function parse(fd: FormData) {
  return blogFormSchema.safeParse({
    title: String(fd.get('title') ?? ''),
    slug: String(fd.get('slug') ?? ''),
    excerpt: String(fd.get('excerpt') ?? ''),
    content: String(fd.get('content') ?? ''),
    cover_image_url: String(fd.get('cover_image_url') ?? ''),
    status: String(fd.get('status') ?? 'draft'),
    tags: fd.getAll('tags').map(String),
  })
}

function toRow(v: BlogFormValues) {
  return {
    title: v.title,
    slug: v.slug,
    excerpt: v.excerpt,
    content: sanitizeHtml(v.content, CLEAN),
    cover_image_url: v.cover_image_url || null,
    status: v.status,
    tags: v.tags,
  }
}

function dbError(error: { code?: string; message: string }): BlogActionState {
  if (error.code === '23505') {
    return fail('That slug is already used by another post.', {
      fieldErrors: { slug: 'Slug already in use' },
    })
  }
  return fail(error.message)
}

function revalidate() {
  revalidatePath('/studio/blog')
}

/** Authorize the caller for studio blog write operations. */
async function authorizeBlogWrite(): Promise<{ status: 'error'; error: string } | null> {
  const result = await requirePermission('studio.blog.write', 'studio')
  if ('error' in result) {
    return { status: 'error', error: result.error }
  }
  return null
}

export async function createBlogAction(_prev: BlogActionState, fd: FormData): Promise<BlogActionState> {
  const auth = await authorizeBlogWrite()
  if (auth) return auth

  const parsed = parse(fd)
  if (!parsed.success) return fail('Fix the highlighted fields.', { fieldErrors: fieldErrors(parsed.error) })

  const v = parsed.data

  const studioWorkspaceId = await getWorkspaceIdBySlug('studio')
  const { data, error } = await createPlatformAdminClient()
    .from('blog_posts')
    .insert({ ...toRow(v), workspace_id: studioWorkspaceId, published_at: v.status === 'published' ? new Date().toISOString() : null })
    .select('id')
    .single()

  if (error) return dbError(error)
  revalidate()
  void auditLog({
    workspaceId: studioWorkspaceId,
    action: 'blog.post.create',
    targetType: 'blog_post',
    targetId: data.id,
    metadata: { title: v.title, status: v.status },
  })
  return { status: 'success', payload: { id: data.id } }
}

export async function updateBlogAction(_prev: BlogActionState, fd: FormData): Promise<BlogActionState> {
  const auth = await authorizeBlogWrite()
  if (auth) return auth

  const id = String(fd.get('id') ?? '')
  if (!id) return fail('Missing post id.')

  const parsed = parse(fd)
  if (!parsed.success) return fail('Fix the highlighted fields.', { fieldErrors: fieldErrors(parsed.error) })

  const v = parsed.data
  const supabase = createPlatformAdminClient()

  // Resolve the studio workspace ID on the server — never trust client input.
  const studioWorkspaceId = await getWorkspaceIdBySlug('studio')
  if (!studioWorkspaceId) return fail('Studio workspace not found.')

  // Fetch the target post by both id and workspace_id to prevent cross-workspace IDOR.
  const { data: existing } = await supabase
    .from('blog_posts')
    .select('published_at, workspace_id')
    .eq('id', id)
    .eq('workspace_id', studioWorkspaceId)
    .maybeSingle()

  if (!existing) {
    return fail('Post not found in the studio workspace.')
  }

  const published_at =
    v.status === 'published' ? existing.published_at ?? new Date().toISOString() : existing.published_at ?? null

  const { error } = await supabase
    .from('blog_posts')
    .update({ ...toRow(v), published_at, updated_at: new Date().toISOString() })
    .eq('id', id)
    .eq('workspace_id', studioWorkspaceId)

  if (error) return dbError(error)
  revalidate()
  void auditLog({
    workspaceId: studioWorkspaceId,
    action: 'blog.post.update',
    targetType: 'blog_post',
    targetId: id,
    metadata: { title: v.title, status: v.status },
  })
  return { status: 'success', payload: { id } }
}

export async function deleteBlogAction(_prev: BlogActionState, fd: FormData): Promise<BlogActionState> {
  const auth = await authorizeBlogWrite()
  if (auth) return auth

  const id = String(fd.get('id') ?? '')
  if (!id) return fail('Missing post id.')

  // Resolve the studio workspace ID on the server — never trust client input.
  const studioWorkspaceId = await getWorkspaceIdBySlug('studio')
  if (!studioWorkspaceId) return fail('Studio workspace not found.')

  const supabase = createPlatformAdminClient()

  // Verify the post exists in the studio workspace before deleting.
  const { data: existing } = await supabase
    .from('blog_posts')
    .select('workspace_id')
    .eq('id', id)
    .eq('workspace_id', studioWorkspaceId)
    .maybeSingle()

  if (!existing) {
    return fail('Post not found in the studio workspace.')
  }

  const { error } = await supabase
    .from('blog_posts')
    .delete()
    .eq('id', id)
    .eq('workspace_id', studioWorkspaceId)

  if (error) return fail(error.message)

  revalidate()
  void auditLog({
    workspaceId: studioWorkspaceId,
    action: 'blog.post.delete',
    targetType: 'blog_post',
    targetId: id,
    metadata: {},
  })
  return { status: 'success' }
}

export async function toggleBlogStatusAction(id: string, status: BlogStatus): Promise<BlogActionState> {
  const auth = await authorizeBlogWrite()
  if (auth) return auth
  if (!id || !blogStatusValues.includes(status)) return fail('Invalid request.')

  // Resolve the studio workspace ID on the server — never trust client input.
  const studioWorkspaceId = await getWorkspaceIdBySlug('studio')
  if (!studioWorkspaceId) return fail('Studio workspace not found.')

  const supabase = createPlatformAdminClient()

  // Verify the post exists in the studio workspace before toggling.
  const { data: existing } = await supabase
    .from('blog_posts')
    .select('workspace_id, published_at')
    .eq('id', id)
    .eq('workspace_id', studioWorkspaceId)
    .maybeSingle()

  if (!existing) {
    return fail('Post not found in the studio workspace.')
  }

  const patch: Record<string, unknown> = { status, updated_at: new Date().toISOString() }

  if (status === 'published') {
    if (!existing.published_at) patch.published_at = new Date().toISOString()
  }

  const { error } = await supabase
    .from('blog_posts')
    .update(patch)
    .eq('id', id)
    .eq('workspace_id', studioWorkspaceId)

  if (error) return fail(error.message)

  revalidate()
  void auditLog({
    workspaceId: studioWorkspaceId,
    action: 'blog.post.toggle',
    targetType: 'blog_post',
    targetId: id,
    metadata: { status },
  })
  return { status: 'success' }
}
