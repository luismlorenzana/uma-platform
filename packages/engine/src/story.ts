import type { HeroineId, PieceId, Source } from './ids.js'
import type { PackRef } from './pack.js'
import type { Answers, Ask, Note } from './read.js'
import { refuse, type Module } from './rules.js'
import { TIERS, type Earned, type Tier } from './scene.js'

/** The scene being played. It stays on the piece it started with, whatever is published meanwhile. */
export interface Run {
  scene: PieceId
  heroine?: HeroineId
  source: Source
  pack: PackRef
  /** The hash of the piece itself. The device keeps its words until the scene ends. */
  piece: string
  /** How many beats in, given the answers so far. */
  at: number
  /** The furthest it's been read, which is past `at` when the player's gone back. */
  most?: number
  answers: Answers
}
/** A scene that ended, kept so the Journal can replay the version that was played. */
export interface Played extends Omit<Run, 'at' | 'most'> { earned: Earned[]; asked: Record<string, string>; when: number; /** What the journal says of it. */ note?: Note }

export interface StoryState {
  run?: Run
  played: Played[]
  facts: Record<string, true>
  /** Scenes put down before they ended, and how far they'd been read, so Skip still knows those lines. */
  left?: Record<PieceId, Pick<Run, 'piece' | 'pack' | 'source' | 'answers' | 'heroine'> & { most: number }>
}

export type StoryCommand =
  | { type: 'story/start'; scene: PieceId; heroine?: HeroineId; source: Source; pack: PackRef; piece: string }
  | { type: 'story/go'; at: number }
  | { type: 'story/answer'; choice: string; option: string; at: number }
  | { type: 'story/finish'; earned: Earned[]; asked: Record<string, string>; note?: Note }
  /** Puts the scene down without an ending. It can be started again. */
  | { type: 'story/leave' }

const spot = (at: number) => (Number.isSafeInteger(at) && at >= 0 ? at : refuse('That line is not in this scene.'))

/** Every game's story slice. The words stay in the content; this keeps only ids, answers and what was earned. */
export const story: Module<StoryState, StoryCommand> = {
  id: 'story',
  version: 1,
  start: () => ({ played: [], facts: {} }),
  apply(state, command, world) {
    const { run } = state
    if (command.type === 'story/start') {
      if (run) return refuse('Finish the scene you are in first.', 'busy')
      const { type: _, ...start } = command
      return { state: { ...state, run: { ...start, at: 0, answers: {} } } }
    }
    if (!run) return refuse('No scene is open.', 'closed')
    switch (command.type) {
      case 'story/go': return { state: { ...state, run: { ...run, at: spot(command.at), most: Math.max(run.most ?? run.at, run.at, command.at) } } }
      case 'story/answer':
        if (Object.hasOwn(run.answers, command.choice)) return refuse('You already answered that.', 'answered')
        return { state: { ...state, run: { ...run, at: spot(command.at), most: Math.max(run.most ?? run.at, run.at, command.at), answers: { ...run.answers, [command.choice]: command.option } } } }
      case 'story/leave': {
        const { run: { scene, piece, pack, source, answers, heroine, at, most = at }, ...rest } = { ...state, run }
        return { state: { ...rest, left: { ...state.left, [scene]: { piece, pack, source, answers, ...(heroine && { heroine }), most } } } }
      }
      case 'story/finish': {
        const { run: _, left, ...rest } = state, { [run.scene]: ___, ...others } = left ?? {}
        const { at: __, most: ____, ...kept } = run
        const before = state.played.filter((p) => p.scene === run.scene)
        const again = before.length > 0 && command.earned.every((e) => before.some((p) => p.earned.includes(e)))
        const facts = { ...state.facts }
        for (const e of command.earned) if (e.startsWith('fact/')) facts[e.slice(5)] = true
        return {
          state: { ...rest, ...(Object.keys(others).length && { left: others }), facts, played: [...state.played, { ...kept, earned: command.earned, asked: command.asked, when: world.at, ...(command.note && { note: command.note }) }] },
          events: [{ type: 'story/done', scene: run.scene, ...(run.heroine && { heroine: run.heroine }), source: run.source, earned: command.earned, again }],
        }
      }
      default: return refuse('The story has no such step.', 'unknown')
    }
  },
  squash: (last, next) => (last.type === 'story/go' && next.type === 'story/go' ? next : null),
}

export const hasPlayed = (state: StoryState | undefined, scene: PieceId): boolean => !!state?.played.some((p) => p.scene === scene)
/** The last time a scene was played. */
export const lastPlayed = (state: StoryState | undefined, scene: PieceId): Played | undefined => state?.played.filter((p) => p.scene === scene).at(-1)

/** How far a playthrough has come, for a save's card: the scenes finished, and how many Heroines are at each tier. */
export interface Progress { scenes: number; tiers: Partial<Record<Tier, number>>; last?: PieceId }
export function progressOf(state: StoryState | undefined): Progress {
  const highest = new Map<HeroineId, number>()
  for (const { heroine, earned } of state?.played ?? []) {
    if (!heroine) continue
    for (const e of earned) if (e.startsWith('tier/')) highest.set(heroine, Math.max(highest.get(heroine) ?? 0, TIERS.indexOf(e.slice(5) as Tier)))
  }
  const tiers: Progress['tiers'] = {}
  for (const at of highest.values()) tiers[TIERS[at]!] = (tiers[TIERS[at]!] ?? 0) + 1
  const last = state?.run?.scene ?? state?.played.at(-1)?.scene
  return { scenes: state?.played.length ?? 0, tiers, ...(last && { last }) }
}

/** Answers a scene's `when` from everything played so far. */
export const askStory = (state: StoryState | undefined, heroine?: HeroineId): Ask => (question) => {
  if (question.startsWith('tier/')) {
    const wanted = TIERS.indexOf(question.slice(5) as Tier)
    return heroine && wanted >= 0 && [...tiersEarned(state, heroine)].some((t) => TIERS.indexOf(t) >= wanted) ? 'yes' : undefined
  }
  if (question.startsWith('fact/')) return state?.facts[question.slice(5)] ? 'yes' : undefined
  const [scene, choice] = question.split('#')
  return scene && choice ? lastPlayed(state, scene)?.answers[choice] : undefined
}

/** The tiers her scenes have earned, whoever wrote them. Swapping a stand-in for her real story changes none of it. */
export function tiersEarned(state: StoryState | undefined, heroine: HeroineId): Set<Tier> {
  const tiers = new Set<Tier>()
  for (const p of state?.played ?? []) if (p.heroine === heroine) for (const e of p.earned) if (e.startsWith('tier/')) tiers.add(e.slice(5) as Tier)
  return tiers
}
