// The shapes are the engine's (docs/ecosystem/contracts.md, version 1). This file adds only what a road's source needs.
import type { Earned, Line, Mood, Scene, Step } from '@luismlorenzana/uma-engine'

export type { ArtSlot, DateCard, Earned, Game, HeroineId, Line, Mood, Option, Pack, PackRef, PartFile, Person, Piece, Place, PlaceId, Scene, Source, Step } from '@luismlorenzana/uma-engine'
import type { Game } from '@luismlorenzana/uma-engine'

export const GAMES = ['farm', 'quest', 'cyberpunk'] as const satisfies readonly Game[]

/** The engine's own list, written out so the reading page runs without building the engine. A test holds the two together. */
export const MOODS = ['neutral', 'happy', 'laughing', 'surprised', 'thinking', 'sad', 'angry', 'worried', 'determined',
  'pouting', 'shy', 'tender', 'flustered', 'loving', 'tearful-joy', 'sleepy'] as const satisfies readonly Mood[]

/** A piece as its writer wrote it. `compile.ts` turns the source's conditions and tokens into the engine's. */
export type SourceScene = Scene
export type SourceStep = Step
export type { Earned as EarnedWord, Line as SpokenLine }

/** Heroines a road isn't served to, and the pieces they still get. See README, "Who gets the road". */
export interface Hold { heroines: string[]; serves: string[]; why: string }

export const SOUND = /^(?:quiet|(?:music|place|effect|ui)\/[a-z0-9]+(?:[.-][a-z0-9]+)*)$/

// The one kind of piece this pack adds.
declare module '@luismlorenzana/uma-engine' {
  interface PieceKinds { hold: Hold }
}

/** What the Life track calls a date (its definition, "Seven kinds of date"). */
export type DateKind = 'table' | 'walk' | 'contest' | 'dance' | 'quiet' | 'hands' | 'night-out'
