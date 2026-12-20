
// Uma Ranker (RK1, P131) and Uma Cyberpunk's enemy casting (P193). Its routes live under /ranker.
import './ranker.css'
import { lazy, Suspense } from 'react'
import { Navigate, Outlet, Route, Routes, useParams } from 'react-router'
import { BoardPage } from './BoardPage'
import { CastPage } from './CastPage'
import { RankerProvider, useRanker } from './data'
import { RankerHome } from './RankerHome'
import { QuestPage } from './QuestPage'
import { EnemyAuthoring } from './EnemyAuthoring'

const Boards = lazy(() => import('./preview/RankerPreview'))
const previewMode = import.meta.env.DEV && import.meta.env.VITE_RANKER_PREVIEW === '1'

function LegacyRanker() {
  return <RankerProvider><Outlet /></RankerProvider>
}

function SourceBoard() {
  const { board } = useParams()
  const { data } = useRanker()
  return board === 'umas' && data?.canon ? <Navigate to="/ranker" replace /> : <BoardPage />
}

export default function Ranker() {
  return (
    <Routes>
      <Route index element={<Suspense fallback={<p className="p-8">Loading Ranker…</p>}><Boards key="live" live /></Suspense>} />
      {previewMode && <Route path="preview" element={<Suspense fallback={<p className="p-8">Loading Ranker preview…</p>}><Boards key="preview" /></Suspense>} />}
      <Route path="enemies" element={<EnemyAuthoring />} />
      <Route element={<LegacyRanker />}>
        <Route path="legacy" element={<RankerHome />} />
        <Route path="cyberpunk" element={<CastPage game="cyberpunk" />} />
        <Route path="quest" element={<QuestPage />} />
        <Route path=":board" element={<SourceBoard />} />
      </Route>
    </Routes>
  )
}
