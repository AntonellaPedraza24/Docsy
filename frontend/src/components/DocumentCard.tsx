import { Link } from 'react-router-dom'
import type { DocumentItem } from '../types/docsy'

export function DocumentCard({ document, currentUserId }: { document: DocumentItem; currentUserId: number }) {
  const updated = new Intl.DateTimeFormat('es', { dateStyle: 'medium' }).format(new Date(document.updatedAt))
  const ownerName = document.owner.id === currentUserId ? 'Vos' : document.owner.displayName

  return (
    <Link to={`/documents/${document.id}`} className="document-card">
      <div className="document-preview">
        <div className="preview-lines"><span /><span /><span /><span /></div>
        <span className="preview-badge">D</span>
      </div>
      <div className="document-card-copy">
        <div className="document-card-title">{document.title}</div>
        <div className="document-card-meta">{ownerName} · {updated}</div>
      </div>
      <span className={`permission-pill ${document.permission}`}>{document.permission === 'owner' ? 'Propio' : document.permission === 'edit' ? 'Puede editar' : 'Lectura'}</span>
    </Link>
  )
}
