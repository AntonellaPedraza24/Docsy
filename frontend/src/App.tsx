import { Component, lazy, Suspense } from 'react'
import type { ErrorInfo, ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { DemoUserProvider } from './hooks/DemoUserProvider'

const DashboardPage = lazy(() => import('./pages/DashboardPage').then((module) => ({ default: module.DashboardPage })))
const EditorPage = lazy(() => import('./pages/EditorPage').then((module) => ({ default: module.EditorPage })))

class AppErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state: { error: Error | null } = { error: null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Docsy UI failed to render:', error, info.componentStack)
  }

  render() {
    if (this.state.error) {
      return (
        <main className="connection-error" role="alert">
          <div className="brand-mark">D</div>
          <h1>No se pudo cargar Docsy</h1>
          <p>{this.state.error.message || 'Ocurrió un error al iniciar la aplicación.'}</p>
          <button className="button button-primary" onClick={() => window.location.reload()}>
            Volver a intentar
          </button>
        </main>
      )
    }

    return this.props.children
  }
}

export default function App() {
  return (
    <AppErrorBoundary>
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
    </AppErrorBoundary>
  )
}
