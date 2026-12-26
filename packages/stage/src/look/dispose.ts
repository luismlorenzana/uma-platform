// Freeing a look scene.
import type { Mesh, MeshStandardMaterial, Object3D } from 'three'

/** Frees the scene's own geometries, materials and textures (the kit's are freed with the kit). */
export function disposeTree(root: Object3D): void {
  root.traverse((o) => {
    const m = o as Mesh
    if (!m.isMesh && !(o as { isPoints?: boolean }).isPoints) return
    if (m.userData.figure || m.userData.kit) return
    m.geometry?.dispose()
    for (const mat of (Array.isArray(m.material) ? m.material : [m.material]) as MeshStandardMaterial[]) {
      if (!mat || mat.userData.original) continue
      mat.map?.dispose()
      mat.dispose()
    }
  })
}
