'use client'
import { useActionState, useRef, useState } from 'react'
import { uploadAvatarAction } from '../../../lib/settings/account-actions'
import { idleState } from '../../../lib/settings/types'

function UploadIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" y1="3" x2="12" y2="15" />
    </svg>
  )
}

/**
 * The avatar control — a file upload dropzone.
 *
 * Picking a file uploads it straight to the platform's `avatars` bucket and
 * stores the public URL on the user's profile.
 */
export function AvatarUploader({
  avatarUrl,
  initials,
  email,
}: {
  avatarUrl: string | null
  initials: string
  email: string
}) {
  const [state, formAction] = useActionState(uploadAvatarAction, idleState)
  const inputRef = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [fileName, setFileName] = useState<string | null>(null)
  const [dragover, setDragover] = useState(false)

  function handleFile(file: File | undefined) {
    if (!file) return
    setFileName(file.name)
    setPreview((current) => {
      if (current) URL.revokeObjectURL(current)
      return URL.createObjectURL(file)
    })
  }

  const shown = preview ?? avatarUrl
  const hasFile = Boolean(fileName || shown)

  return (
    <div className="zc-avatar-uploader">
      <form
        action={formAction}
        className={`zc-dropzone ${dragover ? 'zc-dropzone--dragover' : ''} ${hasFile ? 'zc-dropzone--has-file' : ''}`}
        onDragOver={(e) => {
          e.preventDefault()
          setDragover(true)
        }} onDragLeave={() => setDragover(false)} onDrop={(e) => {
        e.preventDefault()
        setDragover(false)
        const file = e.dataTransfer.files?.[0]
        handleFile(file)
        if (file) e.currentTarget.form?.requestSubmit()
      }}>
        <input
          ref={inputRef}
          type="file"
          name="avatar"
          accept="image/png,image/jpeg,image/webp,image/gif"
          className="sr-only"
          onChange={(event) => {
            const file = event.target.files?.[0]
            handleFile(file)
            if (file) event.currentTarget.form?.requestSubmit()
          }}
        />

        <div className="zc-dropzone__icon">
          <UploadIcon />
        </div>
        <div className="zc-dropzone__label">
          {hasFile ? fileName : 'Click to upload'}
          <span className="zc-dropzone__sub">or drag and drop</span>
        </div>

        {state.status === 'error' && state.message && (
          <p role="alert" className="zc-avatar-uploader__error">{state.message}</p>
        )}
        {state.status === 'success' && state.message && (
          <p className="zc-avatar-uploader__success">{state.message}</p>
        )}
      </form>

      <span className="sr-only">{email}</span>
    </div>
  )
}
