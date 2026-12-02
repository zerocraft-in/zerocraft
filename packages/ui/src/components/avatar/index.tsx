import * as React from 'react'
import { cn } from '../../utils/cn'

interface AvatarProps {
  src?: string
  name?: string
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

const sizes = { sm: 'h-7 w-7 text-xs', md: 'h-9 w-9 text-sm', lg: 'h-12 w-12 text-base' }

export function Avatar({ src, name, size = 'md', className }: AvatarProps) {
  const initials = name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) ?? '?'
  return (
    <div className={cn('rounded-full bg-zinc-200 flex items-center justify-center font-medium text-zinc-700 overflow-hidden shrink-0', sizes[size], className)}>
      {src ? <img src={src} alt={name} className="h-full w-full object-cover" /> : initials}
    </div>
  )
}
