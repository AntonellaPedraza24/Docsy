import { useCallback, useEffect, useState } from 'react'
import { getErrorMessage, getShares, putShare, revokeShare } from '../services/api'
import type { DemoUser, DocumentShare } from '../types/docsy'

export function ShareDialog({
  documentId,
  users,
  onClose,
}: {
  documentId: number
  users: DemoUser[]
  onClose: () => void
}) {
  const [shares, setShares] = useState<DocumentShare[]>([])
  const [email, setEmail] = useState('')
  const [permission, setPermission] = useState<'read' | 'edit'>('read')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const loadShares = useCallback(
    () => getShares(documentId).then(setShares).catch((reason: unknown) => setError(getErrorMessage(reason))),
    [documentId],
  )
  useEffect(() => { void loadShares() }, [loadShares])

  const save = async (event: React.FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await putShare(documentId, email, permission)
      setEmail('')
      await loadShares()
    } catch (reason) {
      setError(getErrorMessage(reason))
    } finally {
      setBusy(false)
    }
  }

  const remove = async (userId: number) => {
    setError('')
    try {
      await revokeShare(documentId, userId)
      setShares((current) => current.filter((share) => share.user.id !== userId))
    } catch (reason) {
      setError(getErrorMessage(reason))
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="share-modal" role="dialog" aria-modal="true" aria-labelledby="share-title">
        <div className="modal-heading">
          <div><p className="eyebrow">COLABORACIÓN</p><h2 id="share-title">Compartir documento</h2></div>
          <button className="icon-button" onClick={onClose} aria-label="Cerrar">×</button>
        </div>
        <form className="share-form" onSubmit={save}>
          <label htmlFor="share-email">Email del usuario</label>
          <div className="share-form-row">
            <select id="share-email" value={email} onChange={(event) => setEmail(event.target.value)} required>
              <option value="">Elegí un usuario demo</option>
              {users.map((user) => <option key={user.id} value={user.email}>{user.displayName} · {user.email}</option>)}
            </select>
            <select aria-label="Permiso" value={permission} onChange={(event) => setPermission(event.target.value as 'read' | 'edit')}>
              <option value="read">Puede leer</option><option value="edit">Puede editar</option>
            </select>
            <button className="button button-primary" disabled={busy}>{busy ? 'Guardando…' : 'Compartir'}</button>
          </div>
        </form>
        {error && <p className="inline-error">{error}</p>}
        <div className="share-list">
          <h3>Personas con acceso</h3>
          {shares.length === 0 ? <p className="muted">Todavía no compartiste este documento.</p> : shares.map((share) => (
            <div className="share-person" key={share.user.id}>
              <div className="avatar">{share.user.displayName.slice(0, 1)}</div>
              <div className="share-person-name"><strong>{share.user.displayName}</strong><span>{share.user.email}</span></div>
              <span className="muted">{share.permission === 'edit' ? 'Editor' : 'Lector'}</span>
              <button className="text-button danger-text" onClick={() => void remove(share.user.id)}>Quitar</button>
            </div>
          ))}
        </div>
        <p className="modal-note">El acceso se aplica en el servidor. Las cuentas disponibles son usuarios de demostración.</p>
      </section>
    </div>
  )
}
