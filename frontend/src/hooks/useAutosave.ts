import { useCallback, useEffect, useRef, useState } from 'react'
import type { JSONContent } from '@tiptap/core'
import axios from 'axios'
import { updateDocument } from '../services/api'

export type SaveState = 'saved' | 'saving' | 'error' | 'conflict'

export function useAutosave(
  documentId: number,
  version: number,
  title: string,
  content: JSONContent,
  enabled: boolean,
  dirty: boolean,
  canRename: boolean,
) {
  const versionRef = useRef(version)
  const latestRef = useRef({ title, content })
  const savingRef = useRef(false)
  const pendingRef = useRef(false)
  const saveRef = useRef<() => Promise<void>>(async () => {})
  const [state, setState] = useState<SaveState>('saved')
  const stateRef = useRef<SaveState>('saved')
  const [error, setError] = useState('')

  const changeState = (next: SaveState) => {
    stateRef.current = next
    setState(next)
  }
  const isConflict = () => stateRef.current === 'conflict'

  const save = useCallback(async () => {
    if (stateRef.current === 'conflict') return
    if (savingRef.current) {
      pendingRef.current = true
      return
    }

    savingRef.current = true
    pendingRef.current = false
    changeState('saving')
    setError('')
    try {
      const current = latestRef.current
      const result = await updateDocument(documentId, {
        ...(canRename ? { title: current.title } : {}),
        content: current.content,
        expectedVersion: versionRef.current,
      })
      versionRef.current = result.version
      changeState('saved')
    } catch (requestError) {
      if (axios.isAxiosError(requestError) && requestError.response?.status === 409) {
        changeState('conflict')
        setError('Este documento se modificó en otra sesión. Copiá tu borrador antes de recargar.')
      } else {
        changeState('error')
        setError('No se pudo guardar. Revisá tu conexión e intentá nuevamente.')
      }
    } finally {
      savingRef.current = false
      if (pendingRef.current && !isConflict()) void saveRef.current()
    }
  }, [documentId, canRename])

  useEffect(() => {
    latestRef.current = { title, content }
  }, [title, content])

  useEffect(() => {
    versionRef.current = version
  }, [version])

  useEffect(() => {
    saveRef.current = save
  }, [save])

  useEffect(() => {
    if (!enabled || !dirty) return
    const timer = window.setTimeout(() => void save(), 800)
    return () => window.clearTimeout(timer)
  }, [title, content, enabled, dirty, save])

  const retry = () => { if (state !== 'conflict') void save() }

  return { state, error, retry, version: versionRef }
}
