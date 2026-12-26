import { useEffect, useState } from 'react'
import { openChats, type Chat } from '../../chats.js'
import type { StoryState } from '../../story.js'
import { useGame } from '../context.js'
import { Picture } from '../picture.js'

/** The talks that are open now, for the menu, or for a place to offer its own. Undefined until they've been looked for. */
export function useChats(): readonly Chat[] | undefined {
  const { library, state } = useGame()
  const story = state<StoryState>('story'), [chats, setChats] = useState<Chat[]>()
  useEffect(() => {
    let live = true
    void openChats(library, story).then((found) => { if (live) setChats(found) }, () => { if (live) setChats([]) })
    return () => { live = false }
  }, [library, story?.played.length]) // eslint-disable-line react-hooks/exhaustive-deps -- only a scene that ended opens one
  return chats
}

/** Every talk there is to have. They're free, and they wait. */
export default function Chats() {
  const { session, person, go, back } = useGame(), chats = useChats(), [trouble, setTrouble] = useState('')
  const names = (cast: readonly string[]) => cast.map((id) => { const p = person(id); return p?.short ?? p?.name }).filter(Boolean)
  const play = async (chat: Chat) => { const said = await session.play(chat.id, chat.cast[0]).catch(() => undefined); if (said?.ok) go('scene'); else setTrouble(said?.reason ?? 'That can’t be opened right now.') }
  return (
    <section className="ue-pick">
      <header><button type="button" className="ue-button" onClick={() => back()}>Back</button><h2>Talks</h2></header>
      {trouble && <p role="alert">{trouble}</p>}
      {chats && !chats.length && <p>Nobody’s got anything to say just now. They will.</p>}
      <ul className="ue-journal">{chats?.map((chat) => {
        const who = names(chat.cast)
        return (
          <li key={chat.id}><button type="button" data-fresh={chat.fresh || undefined} onClick={() => { void play(chat) }}>
            {chat.cast[0] && <Picture slot={{ kind: 'expression', subject: chat.cast[0] }} />}
            <span><b>{chat.title}</b><small>{[who.length > 3 ? `${who[0]} and the others` : [who.slice(0, -1).join(', '), who.at(-1)].filter(Boolean).join(' and '), chat.fresh ? 'New' : 'Heard'].filter(Boolean).join(' · ')}</small></span>
          </button></li>)
      })}</ul>
    </section>
  )
}
