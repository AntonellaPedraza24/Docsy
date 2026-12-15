import { useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { getDemoUsers, getErrorMessage } from '../services/api'
import type { DemoUser } from '../types/docsy'
import { DemoUserContext } from './DemoUserContext'

export function DemoUserProvider({ children }: { children: ReactNode }) {
  const [users, setUsers] = useState<DemoUser[]>([])
  const [userId, setCurrentUserId] = useState<number | null>(() => {
    const saved = Number(localStorage.getItem('docsy.userId'))
    return Number.isInteger(saved) && saved > 0 ? saved : null
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    getDemoUsers()
      .then((items) => {
        setUsers(items)
        const saved = Number(localStorage.getItem('docsy.userId'))
        const nextId = items.some((item) => item.id === saved) ? saved : (items[0]?.id ?? null)
        setCurrentUserId(nextId)
        if (nextId) localStorage.setItem('docsy.userId', String(nextId))
      })
      .catch((reason: unknown) => {
        setError(`${getErrorMessage(reason)} Verificá VITE_API_URL y CORS en la configuración del backend.`)
      })
      .finally(() => setLoading(false))
  }, [])

  const setUserId = (id: number) => {
    setCurrentUserId(id)
    localStorage.setItem('docsy.userId', String(id))
  }

  const user = users.find((item) => item.id === userId) ?? null
  const value = useMemo(
    () => ({ users, user, userId, setUserId, loading, error }),
    [users, user, userId, loading, error],
  )

  return <DemoUserContext.Provider value={value}>{children}</DemoUserContext.Provider>
}
