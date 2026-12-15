import { createContext } from 'react'
import type { DemoUser } from '../types/docsy'

export interface DemoUserContextValue {
  users: DemoUser[]
  user: DemoUser | null
  userId: number | null
  setUserId: (id: number) => void
  loading: boolean
  error: string
}

export const DemoUserContext = createContext<DemoUserContextValue | null>(null)
