import type { JSONContent } from '@tiptap/core'

export interface DemoUser {
  id: number
  displayName: string
  email: string
}

export interface DocumentItem {
  id: number
  title: string
  content: JSONContent | null
  owner: DemoUser
  permission: 'owner' | 'read' | 'edit'
  updatedAt: string
  version: number
}

export interface DocumentShare {
  user: DemoUser
  permission: 'read' | 'edit'
  createdAt: string
}

export interface ProblemResponse {
  title?: string
  detail?: string
  status?: number
  currentVersion?: number
}
