// The shapes are the engine's (docs/ecosystem/contracts.md, version 1). This file adds only what a road's source needs.
import type { Earned, Line, Mood, Scene, Step } from '@luismlorenzana/uma-engine'

export type { ArtSlot, Chapter, ChapterPart, DateCard, Earned, Game, HeroineId, Line, Mood, Option, Pack, PackRef, PartFile, Person, Piece, PieceId, Place, PlaceId, Scene, Source, Step } from '@luismlorenzana/uma-engine'
import type { Game } from '@luismlorenzana/uma-engine'

export const GAMES = ['farm', 'quest', 'cyberpunk'] as const satisfies readonly Game[]

/** The engine's own list, written out so the reading page runs without building the engine. A test holds the two together. */
export const MOODS = ['neutral', 'happy', 'laughing', 'surprised', 'thinking', 'sad', 'angry', 'worried', 'determined',
  'pouting', 'shy', 'tender', 'flustered', 'loving', 'tearful-joy', 'sleepy', 'relieved'] as const satisfies readonly Mood[]

/** A piece as its writer wrote it. `compile.ts` turns the source's conditions and tokens into the engine's. */
export type SourceScene = Scene
export type SourceStep = Step
export type { Earned as EarnedWord, Line as SpokenLine }

/** How you say it, on an answer in a talk: Life reads which of them suits her day. `- lamp [tease] | Say it's crooked.` */
export const WAYS = ['tease', 'flirt', 'dare', 'hand', 'listen', 'quiet'] as const
export type Way = (typeof WAYS)[number]

export const SOUND = /^(?:quiet|(?:music|place|effect|ui)\/[a-z0-9]+(?:[.-][a-z0-9]+)*)$/

/** How she is today: two things you'd notice, why, and how she'd say it herself once you're together. */
export interface Tell { see: [string, string]; why: string; told: string }
/** A small story about two of them, `{a}` and `{b}`: a line a day. */
export interface News { title: string; days: string[] }

/** A festival's stalls, each with a line for whoever you're with (`{her}`) and one for whoever you run into (`{met}`), and its one thing at dusk. */
export interface Fairground {
  stalls: readonly (readonly [name: string, together: string, alone: string])[]
  dusk: { go: string; line: string; ask: string; picks: readonly string[]; then: string }
}

// The kinds of piece this pack adds.
declare module '@luismlorenzana/uma-engine' {
  interface PieceKinds { tell: Tell; news: News; fair: Fairground }
  interface Option { way?: Way }
}

/** What the Life track calls a date (its definition, "Seven kinds of date"). */
export type DateKind = 'table' | 'walk' | 'contest' | 'dance' | 'quiet' | 'hands' | 'night-out'
