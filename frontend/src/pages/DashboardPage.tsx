import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { marked } from 'marked'
import DOMPurify from 'dompurify'
import type { JSONContent } from '@tiptap/core'
import { DocumentCard } from '../components/DocumentCard'
import { useDemoUser } from '../hooks/useDemoUser'
import { createDocument, getDocuments, getErrorMessage, importDocument } from '../services/api'
import type { DocumentItem } from '../types/docsy'

type View = 'recent' | 'owned' | 'shared'
const emptyDocument: JSONContent = { type: 'doc', content: [{ type: 'paragraph' }] }

function nodeContent(node: Node, marks: JSONContent['marks'] = []): JSONContent[] {
  if (node.nodeType === Node.TEXT_NODE) {
    return node.textContent ? [{ type: 'text', text: node.textContent, ...(marks.length ? { marks } : {}) }] : []
  }
  if (!(node instanceof HTMLElement)) return []

  const markName = ({ STRONG: 'bold', B: 'bold', EM: 'italic', I: 'italic', U: 'underline' } as Record<string, string>)[node.tagName]
  if (markName) return Array.from(node.childNodes).flatMap((child) => nodeContent(child, [...marks, { type: markName }]))
  if (node.tagName === 'BR') return [{ type: 'hardBreak' }]
  return Array.from(node.childNodes).flatMap((child) => nodeContent(child, marks))
}

function htmlToDocument(html: string): JSONContent {
  const parsed = new DOMParser().parseFromString(html, 'text/html')
  const blocks: JSONContent[] = []
  for (const element of Array.from(parsed.body.children)) {
    const tag = element.tagName.toLowerCase()
    if (/^h[1-3]$/.test(tag)) {
      blocks.push({ type: 'heading', attrs: { level: Number(tag[1]) }, content: nodeContent(element) })
    } else if (tag === 'ul' || tag === 'ol') {
      const items = Array.from(element.children).filter((child) => child.tagName === 'LI').map((item) => ({
        type: 'listItem',
        content: [{ type: 'paragraph', content: nodeContent(item) }],
      }))
      blocks.push({ type: tag === 'ul' ? 'bulletList' : 'orderedList', content: items })
    } else {
      blocks.push({ type: 'paragraph', content: nodeContent(element) })
    }
  }
  return { type: 'doc', content: blocks.length ? blocks : emptyDocument.content }
}

async function importedContent(file: File): Promise<JSONContent> {
  const result = await importDocument(file)
  const isMarkdown = /\.(md|markdown)$/i.test(result.fileName)
  const html = isMarkdown
    ? await marked.parse(result.sourceText, { gfm: true, breaks: true })
    : result.sourceText.split(/\r?\n\s*\r?\n/).map((part) => `<p>${part.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('\n', '<br>')}</p>`).join('')
  const safeHtml = DOMPurify.sanitize(html, {
    ALLOWED_TAGS: ['p', 'h1', 'h2', 'h3', 'strong', 'b', 'em', 'i', 'u', 'br', 'ul', 'ol', 'li'],
    ALLOWED_ATTR: [],
  })
  return htmlToDocument(safeHtml)
}

export function DashboardPage() {
  const { user, userId, users, setUserId, error: userError } = useDemoUser()
  const navigate = useNavigate()
  const [view, setView] = useState<View>('recent')
  const [search, setSearch] = useState('')
  const [owned, setOwned] = useState<DocumentItem[]>([])
  const [shared, setShared] = useState<DocumentItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [importError, setImportError] = useState('')

  useEffect(() => {
    if (!userId) return
    const timer = window.setTimeout(() => {
      setLoading(true)
      Promise.all([getDocuments('owned', search), getDocuments('shared', search)])
        .then(([ownItems, sharedItems]) => {
          setOwned(ownItems)
          setShared(sharedItems)
          setError('')
        })
        .catch((reason: unknown) => setError(getErrorMessage(reason)))
        .finally(() => setLoading(false))
    }, 180)
    return () => window.clearTimeout(timer)
  }, [userId, search])

  const recent = useMemo(
    () => [...owned, ...shared].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt)).slice(0, 6),
    [owned, shared],
  )
  const currentItems = view === 'owned' ? owned : view === 'shared' ? shared : recent
  const title = view === 'owned' ? 'Mis documentos' : view === 'shared' ? 'Compartidos conmigo' : 'Documentos recientes'

  const create = async () => {
    setBusy(true)
    setError('')
    try {
      const document = await createDocument('Documento sin título', emptyDocument)
      navigate(`/documents/${document.id}`)
    } catch (reason) {
      setError(getErrorMessage(reason))
    } finally {
      setBusy(false)
    }
  }

  const onImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setBusy(true)
    setImportError('')
    try {
      if (!/\.(txt|md|markdown)$/i.test(file.name)) throw new Error('Elegí un archivo .txt o .md.')
      if (file.size > 1_048_576) throw new Error('El archivo no puede superar 1 MB.')
      const content = await importedContent(file)
      const document = await createDocument(file.name.replace(/\.(txt|md|markdown)$/i, '').slice(0, 120) || 'Documento importado', content)
      navigate(`/documents/${document.id}`)
    } catch (reason) {
      setImportError(reason instanceof Error ? reason.message : getErrorMessage(reason))
    } finally {
      setBusy(false)
    }
  }

  if (userError) return <div className="connection-error"><div className="brand-mark">D</div><h1>Docsy no está disponible</h1><p>{userError}</p><button className="button button-primary" onClick={() => window.location.reload()}>Volver a intentar</button></div>

  return (
    <div className="dashboard-layout">
      <aside className="sidebar">
        <div className="brand"><div className="brand-mark">D</div><span>docsy</span></div>
        <button className="button button-primary create-button" onClick={() => void create()} disabled={busy}>＋ <span>Nuevo documento</span></button>
        <nav className="main-nav" aria-label="Navegación principal">
          <button className={view === 'recent' ? 'nav-item selected' : 'nav-item'} onClick={() => setView('recent')}><span>◷</span> Recientes</button>
          <button className={view === 'owned' ? 'nav-item selected' : 'nav-item'} onClick={() => setView('owned')}><span>▤</span> Mis documentos</button>
          <button className={view === 'shared' ? 'nav-item selected' : 'nav-item'} onClick={() => setView('shared')}><span>♧</span> Compartidos conmigo</button>
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-caption">ESPACIO DE TRABAJO</div>
          <div className="workspace-card"><div className="workspace-icon">D</div><div><strong>Mi espacio</strong><span>Plan gratuito</span></div><span className="workspace-more">···</span></div>
          <label className="sidebar-caption user-label" htmlFor="demo-user">USUARIO DE DEMO</label>
          <select id="demo-user" className="user-select" value={userId ?? ''} onChange={(event) => setUserId(Number(event.target.value))}>
            {users.map((item) => <option key={item.id} value={item.id}>{item.displayName}</option>)}
          </select>
          <div className="profile-row"><div className="avatar">{user?.displayName.slice(0, 1) ?? 'D'}</div><div><strong>{user?.displayName ?? 'Cargando…'}</strong><span>Cuenta de demostración</span></div></div>
        </div>
      </aside>

      <main className="dashboard-main">
        <header className="dashboard-topbar">
          <div className="breadcrumbs"><span>Mi espacio</span><span className="crumb-slash">/</span><strong>Documentos</strong></div>
          <div className="topbar-actions"><span className="secure-label"><span className="green-dot" /> Todos los cambios guardados</span><select className="mobile-user-select" aria-label="Cambiar usuario demo" value={userId ?? ''} onChange={(event) => setUserId(Number(event.target.value))}>{users.map((item) => <option key={item.id} value={item.id}>{item.displayName}</option>)}</select><div className="avatar small">{user?.displayName.slice(0, 1) ?? 'D'}</div></div>
        </header>
        <section className="dashboard-content">
          <div className="welcome-row">
            <div><p className="eyebrow">TU ESPACIO DE TRABAJO</p><h1>Hola, {user?.displayName.split(' ')[0] ?? 'bienvenido'} <span className="wave">✦</span></h1><p className="welcome-subtitle">Todo lo que necesitás para tus ideas, en un solo lugar.</p></div>
            <button className="button button-primary" onClick={() => void create()} disabled={busy}>＋ Crear documento</button>
          </div>

          <div className="quick-start">
            <div className="quick-icon">✎</div><div className="quick-copy"><strong>Empezá con una página en blanco</strong><span>Escribí, organizá y compartí tus ideas.</span></div>
            <button className="button button-outline" onClick={() => void create()} disabled={busy}>Crear documento <span>→</span></button>
            <label className={`button button-quiet import-button ${busy ? 'disabled' : ''}`}>↑ Importar archivo<input type="file" accept=".txt,.md,.markdown,text/plain,text/markdown" onChange={(event) => void onImport(event)} disabled={busy} /></label>
          </div>
          {importError && <p className="inline-error">{importError}</p>}
          {error && <p className="inline-error">{error}</p>}

          <div className="section-heading">
            <div><h2>{title}</h2><p>{view === 'shared' ? 'Documentos que otras personas compartieron con vos.' : 'Retomá donde lo dejaste.'}</p></div>
            <div className="search-box"><span>⌕</span><input aria-label="Buscar documentos" placeholder="Buscar documentos…" value={search} onChange={(event) => setSearch(event.target.value)} /><kbd>⌘ K</kbd></div>
          </div>
          {loading ? <div className="loading-state">Cargando documentos…</div> : currentItems.length ? (
            <div className="document-grid">{currentItems.map((document) => <DocumentCard key={document.id} document={document} currentUserId={userId ?? 0} />)}</div>
          ) : (
            <div className="empty-state"><div className="empty-art">▤</div><strong>{search ? 'No encontramos documentos' : 'Todavía no hay documentos'}</strong><span>{search ? 'Probá con otro título.' : 'Creá tu primer documento o importá un archivo para empezar.'}</span></div>
          )}

          {view === 'recent' && (
            <div className="dashboard-lower">
              <section className="lower-section"><div className="lower-heading"><h3>Mis documentos</h3><button className="text-button" onClick={() => setView('owned')}>Ver todos →</button></div><p>{owned.length} documento{owned.length === 1 ? '' : 's'} en tu espacio</p></section>
              <section className="lower-section shared-lower"><div className="lower-heading"><h3>Compartidos conmigo</h3><button className="text-button" onClick={() => setView('shared')}>Ver todos →</button></div><p>{shared.length} documento{shared.length === 1 ? '' : 's'} compartido{shared.length === 1 ? '' : 's'}</p></section>
            </div>
          )}
          <footer className="dashboard-footer"><span>Docsy · Tu espacio para crear</span><span>Hecho para trabajar mejor <span className="footer-spark">✦</span></span></footer>
        </section>
      </main>
    </div>
  )
}
