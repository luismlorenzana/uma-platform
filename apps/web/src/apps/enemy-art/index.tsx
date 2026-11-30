// Uma Enemy Art (EA1, P183): the approved enemy looks, game by game, apart from Character Art.
import { Route, Routes } from 'react-router'
import { ArtLibrary } from '../../art-library/Library'
import LegacyEnemyArt from './EnemyArtScreen'

export default function EnemyArt() {
  return <Routes>
    <Route index element={import.meta.env.VITE_ART_LAYOUT === '1' ? <ArtLibrary enemies /> : <LegacyEnemyArt />} />
    <Route path="legacy" element={<LegacyEnemyArt />} />
    <Route path="*" element={<ArtLibrary enemies />} />
  </Routes>
}
