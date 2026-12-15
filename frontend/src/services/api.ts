import axios from 'axios'
import type { JSONContent } from '@tiptap/core'
import type { DemoUser, DocumentItem, DocumentShare } from '../types/docsy'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? '',
})

api.interceptors.request.use((config) => {
  const userId = localStorage.getItem('docsy.userId')
  if (userId) config.headers.set('X-Demo-User-Id', userId)
  return config
})

export async function getDemoUsers() {
  return (await api.get<DemoUser[]>('/api/demo-users')).data
}

export async function getDocuments(view: 'owned' | 'shared', search = '') {
  return (await api.get<DocumentItem[]>('/api/documents', { params: { view, search } })).data
}

export async function getDocument(id: number) {
  return (await api.get<DocumentItem>(`/api/documents/${id}`)).data
}

export async function createDocument(title: string, content: JSONContent) {
  return (await api.post<DocumentItem>('/api/documents', { title, content })).data
}

export async function updateDocument(
  id: number,
  payload: { title?: string; content?: JSONContent; expectedVersion: number },
) {
  return (await api.put<DocumentItem>(`/api/documents/${id}`, payload)).data
}

export async function importDocument(file: File) {
  const form = new FormData()
  form.append('file', file)
  return (await api.post<{ fileName: string; suggestedTitle: string; sourceText: string }>(
    '/api/documents/import',
    form,
  )).data
}

export async function getShares(documentId: number) {
  return (await api.get<DocumentShare[]>(`/api/documents/${documentId}/shares`)).data
}

export async function putShare(documentId: number, email: string, permission: 'read' | 'edit') {
  return (await api.put<DocumentShare>(`/api/documents/${documentId}/shares`, { email, permission })).data
}

export async function revokeShare(documentId: number, userId: number) {
  await api.delete(`/api/documents/${documentId}/shares/${userId}`)
}

export function getErrorMessage(error: unknown) {
  if (axios.isAxiosError<{ detail?: string; title?: string }>(error)) {
    return error.response?.data?.detail ?? error.response?.data?.title ?? 'No se pudo completar la solicitud.'
  }
  return 'Ocurrió un error inesperado.'
}
