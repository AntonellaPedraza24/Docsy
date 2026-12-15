import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useDemoUser } from '../hooks/useDemoUser'
import { useAutosave } from '../hooks/useAutosave'
import { getDocument, getErrorMessage } from '../services/api'
import type { DocumentItem } from '../types/docsy'
import type { JSONContent } from '@tiptap/core'
import { RichTextEditor } from '../editor/RichTextEditor'
import { ShareDialog } from '../components/ShareDialog'

function DocumentEditor({ document }: { document: DocumentItem }) {
  const { users, user } = useDemoUser()
  const [title, setTitle] = useState(document.title)
  const [content, setContent] = useState<JSONContent>(document.content ?? { type: 'doc', content: [{ type: 'paragraph' }] })
  const [dirty, setDirty] = useState(false)
  const [showShare, setShowShare] = useState(false)
  const [copied, setCopied] = useState(false)
  const isOwner = document.permission === 'owner'
  const canEdit = document.permission !== 'read'
  const save = useAutosave(document.id, document.version, title, content, canEdit, dirty, isOwner)
  const updateTitle = (value: string) => { setTitle(value); setDirty(true) }

  const copyDraft = async () => {
    await navigator.clipboard.writeText(JSON.stringify({ title, content }, null, 2))
    setCopied(true)
  }

  return (
    <div className="editor-page">
      <header className="editor-topbar">
        <div className="editor-brand"><Link to="/" className="brand-mark">D</Link><span className="editor-breadcrumb">Mis documentos <span>/</span></span></div>
        <div className="editor-title-area">        <input className="title-input" value={title} onChange={(event) => updateTitle(event.target.value)} disabled={!isOwner} aria-label="Título del documento" maxLength={120} /><span className={`save-indicator ${save.state}`}><i />{save.state === 'saving' ? 'Guardando…' : save.state === 'error' ? 'Error al guardar' : save.state === 'conflict' ? 'Conflicto' : 'Guardado'}</span></div>
        <div className="editor-actions"><Link to="/" className="icon-button" title="Volver al inicio" aria-label="Volver al inicio">⌂</Link>{isOwner && <button className="button button-outline share-button" onClick={() => setShowShare(true)}>↗ Compartir</button>}<div className="avatar small" title={user?.displayName}>{user?.displayName.slice(0, 1) ?? 'D'}</div></div>
      </header>
      {!canEdit && <div className="readonly-banner">Tenés acceso de lectura. No podés modificar este documento.</div>}
      {save.error && <div className={`save-alert ${save.state}`}><span>{save.error}</span>{save.state === 'conflict' ? <div><button className="text-button" onClick={() => void copyDraft()}>{copied ? 'Borrador copiado' : 'Copiar borrador'}</button><button className="text-button" onClick={() => window.location.reload()}>Recargar versión actual</button></div> : <button className="text-button" onClick={save.retry}>Reintentar</button>}</div>}
      <main className="editor-workspace">
        <div className="document-page">
          <div className="document-page-top"><span>DOCSY DOCUMENT</span><span>·</span><span>{isOwner ? 'PRIVADO' : 'COMPARTIDO'}</span></div>
          <div className="document-heading">
            <div className="document-mark">D</div>
            <input className="document-title" value={title} onChange={(event) => updateTitle(event.target.value)} disabled={!isOwner} aria-label="Título" />
            <div className="document-subtitle">Un espacio para desarrollar tus ideas con claridad.</div>
          </div>
          <RichTextEditor content={content} editable={canEdit} onChange={(value) => { setContent(value); setDirty(true) }} />
          <div className="page-endnote">Fin del documento <span>✦</span></div>
        </div>
      </main>
      {showShare && <ShareDialog documentId={document.id} users={users.filter((item) => item.id !== user?.id)} onClose={() => setShowShare(false)} />}
    </div>
  )
}

export function EditorPage() {
  const { id } = useParams()
  const [result, setResult] = useState<{ key: string; document: DocumentItem | null; error: string } | null>(null)
  const navigate = useNavigate()
  const { userId } = useDemoUser()
  const requestKey = `${id ?? ''}:${userId ?? ''}`

  useEffect(() => {
    if (!id || !userId) return
    let active = true
    getDocument(Number(id))
      .then((document) => { if (active) setResult({ key: requestKey, document, error: '' }) })
      .catch((reason: unknown) => { if (active) setResult({ key: requestKey, document: null, error: getErrorMessage(reason) }) })
    return () => { active = false }
  }, [id, userId, requestKey])

  const current = result?.key === requestKey ? result : null
  const loading = Boolean(userId && (!current))
  const document = current?.document ?? null
  const error = current?.error ?? ''
  if (loading) return <div className="loading-screen">Abriendo documento…</div>
  if (error || !document) return <div className="connection-error"><div className="brand-mark">D</div><h1>No se pudo abrir</h1><p>{error || 'El documento no está disponible.'}</p><button className="button button-primary" onClick={() => navigate('/')}>Volver a documentos</button></div>
  return <DocumentEditor key={`${document.id}-${document.version}`} document={document} />
}
