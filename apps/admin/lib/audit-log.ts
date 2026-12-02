/**
 * Audit logging for security-sensitive operations.
 *
 * Writes to the public.audit_logs table using a server-side client.
 * All fields are optional except action — never fail a user action because
 * audit logging failed.
 *
 * Never log passwords, OTPs, access tokens or service-role keys.
 */

import { createServerSupabaseClient } from '@zerocraft/auth-core'

export type AuditEvent = {
  /** Which workspace the action happened in (studio or store). */
  workspaceId?: string | null
  /** Who performed the action. */
  actorId?: string | null
  actorEmail?: string | null
  /** What happened, e.g. 'blog.post.create' or 'member.invite'. */
  action: string
  /** What kind of object was affected, e.g. 'blog_post' or 'member'. */
  targetType?: string | null
  /** ID of the affected object. */
  targetId?: string | null
  /** Extra context — must not contain secrets. */
  metadata?: Record<string, unknown>
}

/** Log an audit event. Safe to call even if the table doesn't exist yet. */
export async function auditLog(event: AuditEvent): Promise<void> {
  try {
    const supabase = await createServerSupabaseClient()
    const { error } = await supabase.from('audit_logs').insert({
      workspace_id: event.workspaceId ?? null,
      actor_id: event.actorId ?? null,
      actor_email: event.actorEmail ?? null,
      action: event.action,
      target_type: event.targetType ?? null,
      target_id: event.targetId ?? null,
      metadata: event.metadata ?? {},
    })
    if (error) {
      // Don't surface audit failures to the user — the primary action succeeded.
      console.error('[audit] failed to write audit log:', error.message)
    }
  } catch (error) {
    // Table may not exist yet on older deployments — don't break the flow.
    console.error('[audit] unexpected error:', error instanceof Error ? error.message : String(error))
  }
}
