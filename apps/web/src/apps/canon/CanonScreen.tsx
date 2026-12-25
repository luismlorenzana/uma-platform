import { useEffect, useRef, useState } from 'react'
import { authHeaders } from '../../api/client'

/** What the framed viewer may ask of this page: the owner's token, and to follow its moves in the address bar. */
export interface CanonHost {
  headers: () => Promise<Record<string, string>>
  moved: (hash: string) => void
}
declare global {
  interface Window { umaCanon?: CanonHost }
}

/** The viewer's address for this page's address: its route rides in the hash, as the viewer's own does. */
export const viewerSrc = (hash: string) => `/canon-viewer/index.html${hash.startsWith('#/') ? hash : '#/'}`
/** This page's address for the viewer's hash. */
export const canonPath = (hash: string) => `/canon${hash && hash !== '#/' ? hash : ''}`

export default function CanonScreen() {
  // The first address picks the viewer's first page; after that the viewer leads.
  const [src] = useState(() => viewerSrc(window.location.hash))
  const [host] = useState<CanonHost>(() => ({
    headers: authHeaders,
    moved: (hash) => {
      const next = canonPath(hash)
      if (window.location.pathname + window.location.hash !== next) window.history.replaceState(window.history.state, '', next)
    },
  }))
  // Lent as the page mounts, before the frame's script can ask, and taken back on leaving.
  useEffect(() => {
    window.umaCanon = host
    return () => { if (window.umaCanon === host) delete window.umaCanon }
  }, [host])
  useEffect(() => { document.title = 'Uma canon' }, [])
  // A link to another canon page opened here (/canon#/…) moves the viewer there.
  const frame = useRef<HTMLIFrameElement>(null)
  useEffect(() => {
    const follow = () => {
      const view = frame.current?.contentWindow
      const hash = window.location.hash || '#/'
      if (view && view.location.hash !== hash) view.location.hash = hash
    }
    window.addEventListener('hashchange', follow)
    return () => window.removeEventListener('hashchange', follow)
  }, [])
  return (
    <div className="fixed inset-0 bg-page">
      <iframe ref={frame} title="Uma canon" src={src} className="h-full w-full border-0" />
    </div>
  )
}
