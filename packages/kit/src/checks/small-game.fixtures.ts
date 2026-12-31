// A whole game in one page, for the playthrough's own test: a title, a scene, her page and her road, a calendar, two days, a festival,
// an evening and the messages the morning after. It's made by hand from what the check looks for, so it can put things where no real
// game happens to have them. The day is a place you walk, ready after a while that's never the same twice, with her in it once it is,
// and a scene and then a festival open on the way to the evening that was promised.
function play() {
  type State = { name: string; day: number; evening: boolean; fair: boolean; second: boolean; scene: '' | 'first' | 'second'; line: number; picked: boolean; pinned: boolean; slow: number; still: boolean }
  const FRESH: State = { name: '', day: 1, evening: false, fair: false, second: false, scene: '', line: 0, picked: false, pinned: false, slow: 0, still: false }
  const s: State = { ...FRESH, ...JSON.parse(localStorage.getItem('small') ?? '{}') as Partial<State> }, root = document.getElementById('root')!
  const LINES = { first: ['The bridge is dark.', 'Somebody is under it.', '?', 'She laughs at that.', 'The lamps come on.'], second: ['A letter on the mat.', 'It isn’t signed.', '?', 'You put it in a drawer.'] }

  /** The day is read out of the save, as it is in a real one. */
  const keep = () => new Promise<void>((ok) => {
    localStorage.setItem('small', JSON.stringify(s))
    const open = indexedDB.open('uma-small-v1')
    open.onupgradeneeded = () => { open.result.createObjectStore('saves', { keyPath: 'id' }) }
    open.onsuccess = () => { const t = open.result.transaction('saves', 'readwrite'); t.objectStore('saves').put({ id: 1, save: { savedAt: Date.now(), state: { life: { day: s.day } } } }); t.oncomplete = () => { open.result.close(); ok() } }
  })
  const go = async (path: string) => { await keep(); history.pushState({}, '', path); draw() }
  const on = (selector: string, then: () => void) => { root.querySelectorAll<HTMLElement>(selector).forEach((b) => { b.onclick = then }) }
  const scene = (lines: readonly string[], line: number, mode: string) => `<div class="ue-scene" data-mode="${mode}"><div class="ue-back" data-place="bridge"><div class="ue-place"></div></div>
    <div class="ue-figure"><img alt="" width="40" height="40" src="data:image/gif;base64,R0lGODlhAQABAAAAACw="></div><p data-at="${line}">${lines[line] === '?' ? 'What do you do?' : lines[line]}</p>
    ${lines[line] === '?' ? '<div class="ue-choices"><button>Wait.</button><button>Ask.</button></div>' : '<button class="ue-tap" aria-label="Next"></button>'}</div>`

  const draw = () => {
    const path = location.pathname, menu = '<button class="ue-menu-button">Menu</button>'
    if (path === '/new') { root.innerHTML = '<input><button>That’s me</button>'; on('button', () => { Object.assign(s, FRESH, { slow: s.slow, name: root.querySelector('input')!.value, scene: 'first' }); void go('/scene') }) }
    else if (path === '/scene' && s.scene) {
      const lines = LINES[s.scene]
      root.innerHTML = scene(lines, s.line, 'live')
      on('.ue-tap, .ue-choices button', () => {
        if (s.line + 1 < lines.length) { s.line++; void go('/scene'); return }
        const first = s.scene === 'first'
        Object.assign(s, { scene: '', line: 0 }, !first && { second: true, fair: true })
        void go(first ? '/earned' : '/home')
      })
    } else if (path === '/earned') { root.innerHTML = '<button class="ue-earned">You two have <b>met</b></button>'; on('button', () => { void go('/her') }) }
    else if (path === '/her') {
      root.innerHTML = '<div class="ul-page"><h1>Bryn</h1><div class="ul-tabs"><button>How she is</button><button>Her five</button><button class="road">Road</button></div><div class="ul-sheet"></div><button class="shut">Close</button></div>'
      on('.road', () => { root.querySelector('.ul-sheet')!.innerHTML = '<ol class="ul-road-list"><li>The bridge</li></ol>' }); on('.shut', () => { void go('/home') })
    } else if (path === '/life/messages') { root.innerHTML = `<section class="ul-mail"><h2>Messages</h2><ol>${s.day > 1 ? '<li data-kind="chat"><p><b>Bryn</b> The lamps were lovely.</p></li>' : '<li>Nothing yet.</li>'}</ol></section>` }
    else if (path === '/home') {
      root.innerHTML = `${menu}<p>Day ${s.day}</p>${s.fair ? '<section class="ul-fair"><p>Lanterns all along the bridge.</p><button class="ul-main">Stay till dusk</button></section>'
        : s.evening ? '<div class="ul-evening"><p>Bryn brought soup.</p><button class="ul-main">Goodnight</button></div>'
        : `<div data-place="yard"></div><button class="ul-ticket">${s.day === 1 ? 'On to tomorrow' : 'On to the evening'}</button>`}`
      const yard = root.querySelector<HTMLElement>('[data-place]')
      if (yard) setTimeout(() => { yard.innerHTML = '<p>The gate</p><button class="bryn">Talk to Bryn</button>'; yard.dataset.ready = 'true'; on('.bryn', () => { root.querySelector('p')!.textContent = 'Bryn says you’re early.' }) }, 600 + (s.slow++ % 3) * 400)
      on('.ue-menu-button', () => { void go('/menu') })
      on('.ul-main', () => { if (s.fair) Object.assign(s, { fair: false, evening: true }); else Object.assign(s, { day: s.day + 1, evening: false }); void go('/home') })
      on('.ul-ticket', () => {
        if (s.day === 2 && !s.second) { s.scene = 'second'; void go('/scene'); return }
        s.day++; void go('/home')
      })
    } else if (path === '/menu') {
      root.innerHTML = `<p>${s.name}</p><div class="ue-menu"><nav>${['The bench', 'Calendar', 'Journal', 'Settings'].map((t) => `<button><b>${t}</b></button>`).join('')}</nav></div>`
      root.querySelectorAll('nav button').forEach((b, i) => { (b as HTMLElement).onclick = () => { void go(['/home', '/life/calendar', '/journal', '/settings'][i]!) } })
    } else if (path === '/life/calendar') {
      root.innerHTML = `<div class="ul-week"><div class="ul-tray"><button aria-pressed="${s.picked}">Bryn</button></div><button class="ul-note" data-day="2">Tomorrow</button>${s.pinned ? '<p class="ul-slot" data-pinned>Bryn, tomorrow</p>' : ''}</div><button class="ul-back">Back</button>`
      on('.ul-tray button', () => { s.picked = true; void go(path) }); on('.ul-note', () => { s.pinned = true; void go(path) }); on('.ul-back', () => { void go('/home') })
    } else if (path === '/journal') { root.innerHTML = '<div class="ue-journal"><button>The bridge</button></div>'; on('button', () => { root.innerHTML = scene(LINES.first, 0, 'replay') }) }
    else if (path === '/settings') { root.innerHTML = `<div class="ue-settings-page"><button aria-pressed="${!s.still}">Full</button><button aria-pressed="${s.still}">Less</button></div>`; on('[aria-pressed=false]', () => { s.still = !s.still; void go(path) }) }
    else {
      root.innerHTML = `<nav class="ue-title"><h1>A small game</h1>${s.name ? '<button class="more">Continue</button>' : ''}<button class="new">New game</button></nav>`
      on('.more', () => { void go(s.scene ? '/scene' : '/home') }); on('.new', () => { void go('/new') })
    }
  }
  draw()
}

export const SMALL_GAME = `<!doctype html><meta charset="utf-8"><title>A small game</title>
<style>button, input { height: 48px; min-width: 48px } .ue-tap { position: fixed; inset: 0; width: 100%; height: 100%; opacity: 0 } .ue-choices { position: relative } .ue-back { height: 20px }</style>
<div id="root" class="ue-root"></div><script>(${play.toString()})()</script>`
