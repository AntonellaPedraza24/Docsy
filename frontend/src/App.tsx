import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { DemoUserProvider } from './hooks/DemoUserProvider'

const DashboardPage = lazy(() => import('./pages/DashboardPage').then((module) => ({ default: module.DashboardPage })))
const EditorPage = lazy(() => import('./pages/EditorPage').then((module) => ({ default: module.EditorPage })))

export default function App() {
  return (
    <DemoUserProvider>
      <BrowserRouter>
        <Suspense fallback={<div className="loading-screen">Cargando Docsy…</div>}>
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/documents/:id" element={<EditorPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </DemoUserProvider>
  )
}
