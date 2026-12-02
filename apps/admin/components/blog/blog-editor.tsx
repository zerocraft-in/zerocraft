'use client'

import { useEffect, useRef, useState } from 'react'
import { EditorContent, useEditor, useEditorState, type Editor } from '@tiptap/react'
import { BubbleMenu, FloatingMenu } from '@tiptap/react/menus'
import StarterKit from '@tiptap/starter-kit'
import { CharacterCount, Placeholder } from '@tiptap/extensions'
import {
  Check,
  Code,
  CodeBlock,
  LinkSimple,
  ListBullets,
  ListNumbers,
  Minus,
  Quotes,
  TextB,
  TextHThree,
  TextHTwo,
  TextItalic,
  TextStrikethrough,
  X,
} from '@phosphor-icons/react'

type BlogEditorProps = {
  value: string
  onChange: (html: string) => void
  onBlur?: () => void
  disabled?: boolean
}

/** Allow http(s)/mailto only. Bare domains get https://. Anything else (javascript:, data:) is rejected. */
function normalizeUrl(raw: string) {
  const v = raw.trim()
  if (!v) return ''
  if (/^(https?:\/\/|mailto:)/i.test(v)) return v
  if (/^[a-z][a-z0-9+.-]*:/i.test(v)) return ''
  return `https://${v}`
}

function MenuButton({
  label,
  active,
  onClick,
  children,
}: {
  label: string
  active?: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      className="zc-menu__btn"
      data-active={active || undefined}
      aria-label={label}
      aria-pressed={active}
      title={label}
      // keep the text selection alive while clicking
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
    >
      {children}
    </button>
  )
}

function useToolbarState(editor: Editor) {
  return useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e?.isActive('bold') ?? false,
      italic: e?.isActive('italic') ?? false,
      strike: e?.isActive('strike') ?? false,
      code: e?.isActive('code') ?? false,
      link: e?.isActive('link') ?? false,
      h2: e?.isActive('heading', { level: 2 }) ?? false,
      h3: e?.isActive('heading', { level: 3 }) ?? false,
      bullet: e?.isActive('bulletList') ?? false,
      ordered: e?.isActive('orderedList') ?? false,
      quote: e?.isActive('blockquote') ?? false,
      codeBlock: e?.isActive('codeBlock') ?? false,
    }),
  })
}

function BubbleToolbar({ editor }: { editor: Editor }) {
  const s = useToolbarState(editor)
  const [linkOpen, setLinkOpen] = useState(false)
  const [href, setHref] = useState('')

  const openLink = () => {
    setHref(editor.getAttributes('link').href ?? '')
    setLinkOpen(true)
  }

  const applyLink = () => {
    const url = normalizeUrl(href)
    const chain = editor.chain().focus().extendMarkRange('link')
    if (url) chain.setLink({ href: url }).run()
    else chain.unsetLink().run()
    setLinkOpen(false)
  }

  if (linkOpen) {
    return (
      <div className="zc-menu zc-menu--bubble">
        <input
          autoFocus
          className="zc-menu__link"
          value={href}
          placeholder="Paste a link…"
          onChange={(e) => setHref(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              applyLink()
            }
            if (e.key === 'Escape') {
              e.preventDefault()
              setLinkOpen(false)
              editor.commands.focus()
            }
          }}
        />
        <MenuButton label="Apply link" onClick={applyLink}>
          <Check size={15} />
        </MenuButton>
        <MenuButton label="Cancel" onClick={() => setLinkOpen(false)}>
          <X size={15} />
        </MenuButton>
      </div>
    )
  }

  return (
    <div className="zc-menu zc-menu--bubble">
      <MenuButton label="Bold" active={s.bold} onClick={() => editor.chain().focus().toggleBold().run()}>
        <TextB size={15} weight="bold" />
      </MenuButton>
      <MenuButton label="Italic" active={s.italic} onClick={() => editor.chain().focus().toggleItalic().run()}>
        <TextItalic size={15} />
      </MenuButton>
      <MenuButton label="Strikethrough" active={s.strike} onClick={() => editor.chain().focus().toggleStrike().run()}>
        <TextStrikethrough size={15} />
      </MenuButton>
      <MenuButton label="Inline code" active={s.code} onClick={() => editor.chain().focus().toggleCode().run()}>
        <Code size={15} />
      </MenuButton>
      <span className="zc-menu__sep" aria-hidden="true" />
      <MenuButton
        label="Heading 2"
        active={s.h2}
        onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
      >
        <TextHTwo size={16} />
      </MenuButton>
      <MenuButton
        label="Heading 3"
        active={s.h3}
        onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
      >
        <TextHThree size={16} />
      </MenuButton>
      <span className="zc-menu__sep" aria-hidden="true" />
      <MenuButton label="Link" active={s.link} onClick={openLink}>
        <LinkSimple size={15} />
      </MenuButton>
    </div>
  )
}

function FloatingToolbar({ editor }: { editor: Editor }) {
  const s = useToolbarState(editor)
  return (
    <div className="zc-menu zc-menu--float">
      <MenuButton
        label="Heading 2"
        active={s.h2}
        onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
      >
        <TextHTwo size={16} />
      </MenuButton>
      <MenuButton
        label="Heading 3"
        active={s.h3}
        onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
      >
        <TextHThree size={16} />
      </MenuButton>
      <span className="zc-menu__sep" aria-hidden="true" />
      <MenuButton label="Bullet list" active={s.bullet} onClick={() => editor.chain().focus().toggleBulletList().run()}>
        <ListBullets size={16} />
      </MenuButton>
      <MenuButton
        label="Numbered list"
        active={s.ordered}
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
      >
        <ListNumbers size={16} />
      </MenuButton>
      <MenuButton label="Quote" active={s.quote} onClick={() => editor.chain().focus().toggleBlockquote().run()}>
        <Quotes size={16} />
      </MenuButton>
      <MenuButton label="Code block" active={s.codeBlock} onClick={() => editor.chain().focus().toggleCodeBlock().run()}>
        <CodeBlock size={16} />
      </MenuButton>
      <MenuButton label="Divider" onClick={() => editor.chain().focus().setHorizontalRule().run()}>
        <Minus size={16} />
      </MenuButton>
    </div>
  )
}

/**
 * Controlled Tiptap editor (Tiptap v3).
 *
 * Install: npm i @tiptap/react @tiptap/pm @tiptap/starter-kit @tiptap/extensions @floating-ui/dom
 * (v3 StarterKit already includes Link and Underline.)
 */
export function BlogEditor({ value, onChange, onBlur, disabled }: BlogEditorProps) {
  // Latest callbacks live in refs so the editor instance is created once and never rebuilt.
  const onChangeRef = useRef(onChange)
  const onBlurRef = useRef(onBlur)
  useEffect(() => {
    onChangeRef.current = onChange
    onBlurRef.current = onBlur
  })

  // Tracks the last HTML we emitted, so we only push *external* changes (e.g. form reset) back in.
  const lastEmitted = useRef(value)

  const editor = useEditor({
    immediatelyRender: false, // required for Next.js SSR
    content: value || '',
    editable: !disabled,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        dropcursor: { width: 2, color: 'var(--accent-studio)' },
        link: {
          openOnClick: false,
          autolink: true,
          defaultProtocol: 'https',
          HTMLAttributes: { rel: 'noopener noreferrer nofollow' },
        },
      }),
      Placeholder.configure({
        placeholder: ({ node }) => (node.type.name === 'heading' ? 'Heading' : 'Write something worth reading…'),
      }),
      CharacterCount,
    ],
    editorProps: {
      attributes: { class: 'zc-prose', 'aria-label': 'Post content' },
    },
    onUpdate: ({ editor: e }) => {
      const html = e.isEmpty ? '' : e.getHTML()
      lastEmitted.current = html
      onChangeRef.current(html)
    },
    onBlur: () => onBlurRef.current?.(),
  })

  // External value → editor (form.reset, discard).
  useEffect(() => {
    if (!editor || value === lastEmitted.current) return
    lastEmitted.current = value
    editor.commands.setContent(value || '', { emitUpdate: false })
  }, [editor, value])

  useEffect(() => {
    editor?.setEditable(!disabled)
  }, [editor, disabled])

  const wordsRaw = useEditorState({
    editor,
    selector: ({ editor: e }) => e?.storage.characterCount?.words() ?? 0,
  })
  const words = wordsRaw ?? 0

  if (!editor) {
    return (
      <div className="zc-blog-editor" aria-busy="true">
        <div className="zc-blog-editor__skeleton" />
      </div>
    )
  }

  return (
    <div className="zc-blog-editor" data-disabled={disabled || undefined}>
      {!disabled && (
        <>
          <BubbleMenu
            editor={editor}
            className="zc-menu-layer"
            options={{ placement: 'top', offset: 8 }}
            shouldShow={({ editor: e, from, to }) => from !== to && !e.isActive('codeBlock')}
          >
            <BubbleToolbar editor={editor} />
          </BubbleMenu>
          <FloatingMenu editor={editor} className="zc-menu-layer" options={{ placement: 'bottom-start', offset: 6 }}>
            <FloatingToolbar editor={editor} />
          </FloatingMenu>
        </>
      )}
      <EditorContent editor={editor} className="zc-blog-editor__content" />
      <div className="zc-blog-editor__footer">
        <span>
          {words} {words === 1 ? 'word' : 'words'}
        </span>
        <span>{Math.max(1, Math.ceil(words / 200))} min read</span>
      </div>
    </div>
  )
}