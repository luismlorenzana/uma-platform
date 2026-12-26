import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'

export interface Insets { top: number; right: number; bottom: number; left: number }
/** The same shape as uma-stage's `StageLayout`, so its touch and camera helpers take it as it is. */
export interface FrameLayout { turned: boolean; width: number; height: number; insets: Insets; viewportWidth: number; viewportHeight: number }

const NONE: Insets = { top: 0, right: 0, bottom: 0, left: 0 }
/** The game is drawn wide. A phone held upright turns the frame, so it's never cut or squeezed. */
export function frameLayout(viewportWidth: number, viewportHeight: number, v: Insets = NONE): FrameLayout {
  const turned = viewportHeight > viewportWidth
  return turned
    ? { turned, width: viewportHeight, height: viewportWidth, insets: { top: v.right, right: v.bottom, bottom: v.left, left: v.top }, viewportWidth, viewportHeight }
    : { turned, width: viewportWidth, height: viewportHeight, insets: v, viewportWidth, viewportHeight }
}

const FrameContext = createContext<FrameLayout | null>(null)
export function useFrame(): FrameLayout {
  const frame = useContext(FrameContext)
  if (!frame) throw new Error('useFrame needs the GameApp around it')
  return frame
}

/** Said the right way up for a phone held upright, for a moment, each time it's turned that way. The game plays either way. */
function TurnHint({ theme }: { theme: string }) {
  const [on, setOn] = useState(true)
  useEffect(() => { const t = setTimeout(() => setOn(false), 4200); return () => clearTimeout(t) }, [])
  return on ? <p className="ue-turn-hint" data-game={theme} role="status"><i aria-hidden />Turn your phone sideways</p> : null
}

const px = (s: string) => Number.parseFloat(s) || 0

/** `theme` picks the look, and nothing else here knows one game from another. */
export function Frame({ theme, size = 'normal', className = '', children }: { theme: string; size?: string; className?: string; children: ReactNode }) {
  const probe = useRef<HTMLDivElement>(null)
  const [layout, setLayout] = useState(() => frameLayout(window.innerWidth, window.innerHeight))
  useLayoutEffect(() => {
    const measure = () => {
      const s = probe.current && getComputedStyle(probe.current)
      setLayout(frameLayout(window.innerWidth, window.innerHeight, s ? { top: px(s.paddingTop), right: px(s.paddingRight), bottom: px(s.paddingBottom), left: px(s.paddingLeft) } : NONE))
    }
    measure()
    window.addEventListener('resize', measure)
    window.visualViewport?.addEventListener('resize', measure)
    return () => { window.removeEventListener('resize', measure); window.visualViewport?.removeEventListener('resize', measure) }
  }, [])
  // Nothing scrolls or rubber-bands behind the game.
  useEffect(() => {
    const { overscrollBehavior } = document.documentElement.style, { overflow } = document.body.style
    document.documentElement.style.overscrollBehavior = 'none'
    document.body.style.overflow = 'hidden'
    return () => { document.documentElement.style.overscrollBehavior = overscrollBehavior; document.body.style.overflow = overflow }
  }, [])
  const { insets: i } = layout
  const style = {
    width: layout.width, height: layout.height, transform: layout.turned ? `translate(${layout.viewportWidth}px, 0) rotate(90deg)` : 'none',
    '--inset-top': `${i.top}px`, '--inset-right': `${i.right}px`, '--inset-bottom': `${i.bottom}px`, '--inset-left': `${i.left}px`,
  } as CSSProperties
  return (
    <FrameContext.Provider value={layout}>
      <div ref={probe} aria-hidden className="ue-probe" />
      <div className="ue-frame" data-game={theme} data-size={size} data-turned={layout.turned || undefined} style={style}>
        <div className={`ue-root ${className}`}>{children}</div>
      </div>
      {layout.turned && <TurnHint theme={theme} />}
    </FrameContext.Provider>
  )
}
