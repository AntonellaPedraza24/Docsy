import { useContext } from 'react'
import { DemoUserContext } from './DemoUserContext'

export function useDemoUser() {
  const context = useContext(DemoUserContext)
  if (!context) throw new Error('useDemoUser debe usarse dentro de DemoUserProvider.')
  return context
}
