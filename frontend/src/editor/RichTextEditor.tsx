import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import type { JSONContent } from '@tiptap/core'

const extensions = [
  StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
]

export function RichTextEditor({
  content,
  editable,
  onChange,
}: {
  content: JSONContent
  editable: boolean
  onChange: (value: JSONContent) => void
}) {
  const editor = useEditor({
    extensions,
    content,
    editable,
    onUpdate: ({ editor: current }) => onChange(current.getJSON()),
    editorProps: { attributes: { class: 'tiptap-document', 'aria-label': 'Contenido del documento' } },
  })

  if (!editor) return <div className="editor-loading">Preparando editor…</div>

  const action = (label: string, run: () => void, active = false, key = label) => (
    <button
      key={key}
      type="button"
      className={`format-button ${active ? 'active' : ''}`}
      onClick={run}
      disabled={!editable}
      aria-label={label}
      title={label}
    >{label}</button>
  )

  return (
    <div className="editor-shell">
      <div className="format-toolbar" role="toolbar" aria-label="Formato">
        {action('B', () => editor.chain().focus().toggleBold().run(), editor.isActive('bold'))}
        {action('I', () => editor.chain().focus().toggleItalic().run(), editor.isActive('italic'))}
        {action('U', () => editor.chain().focus().toggleUnderline().run(), editor.isActive('underline'))}
        <span className="toolbar-divider" />
        {[1, 2, 3].map((level) => action(`H${level}`, () => editor.chain().focus().toggleHeading({ level: level as 1 | 2 | 3 }).run(), editor.isActive('heading', { level }), `heading-${level}`))}
        <span className="toolbar-divider" />
        {action('• Lista', () => editor.chain().focus().toggleBulletList().run(), editor.isActive('bulletList'))}
        {action('1. Lista', () => editor.chain().focus().toggleOrderedList().run(), editor.isActive('orderedList'))}
      </div>
      <EditorContent editor={editor} />
    </div>
  )
}
