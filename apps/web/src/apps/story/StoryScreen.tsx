import { useEffect, useRef, useState } from 'react'
import { authHeaders } from '../../api/client'

/** What the framed viewer may ask of this page: the owner's token, and to follow its moves in the address bar. */
export interface StoryHost {
  headers: () => Promise<Record<string, string>>
  moved: (hash: string) => void
}
declare global {
  interface Window { umaStory?: StoryHost }
}

/** The viewer's address for this page's address: its route rides in the hash, as the viewer's own does. */
export const viewerSrc = (hash: string) => `/story-viewer/index.html${hash.startsWith('#/') ? hash : '#/'}`
/** This page's address for the viewer's hash. */
export const storyPath = (hash: string) => `/story${hash && hash !== '#/' ? hash : ''}`

export default function StoryScreen() {
  // The first address picks the viewer's first page; after that the viewer leads.
  const [src] = useState(() => viewerSrc(window.location.hash))
  const [host] = useState<StoryHost>(() => ({
    headers: authHeaders,
    moved: (hash) => {
      const next = storyPath(hash)
      if (window.location.pathname + window.location.hash !== next) window.history.replaceState(window.history.state, '', next)
    },
  }))
  // Lent as the page mounts, before the frame's script can ask, and taken back on leaving.
  useEffect(() => {
    window.umaStory = host
    return () => { if (window.umaStory === host) delete window.umaStory }
  }, [host])
  useEffect(() => { document.title = 'Uma Story' }, [])
  // A link to another story page opened here (/story#/…) moves the viewer there.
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
      <iframe ref={frame} title="Uma Story" src={src} className="h-full w-full border-0" />
    </div>
  )
}
