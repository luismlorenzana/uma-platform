// Uma Ranker (RK1, P131): the five groups' boards, their relationships and parties, and the enemy roster.
import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import { EnemyAuthoring } from './EnemyAuthoring'

const Boards = lazy(() => import('./preview/RankerPreview'))
const previewMode = import.meta.env.DEV && import.meta.env.VITE_RANKER_PREVIEW === '1'

export default function Ranker() {
  return (
    <Routes>
      <Route index element={<Suspense fallback={<p className="p-8">Loading Ranker…</p>}><Boards key="live" /></Suspense>} />
      {previewMode && <Route path="preview" element={<Suspense fallback={<p className="p-8">Loading Ranker preview…</p>}><Boards key="preview" preview /></Suspense>} />}
      <Route path="enemies" element={<EnemyAuthoring />} />
      {/* The old boss boards and casting pages (retired by UC60): their links open the five boards. */}
      <Route path="*" element={<Navigate to="/ranker" replace />} />
    </Routes>
  )
}
