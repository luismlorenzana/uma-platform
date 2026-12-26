/// <reference types="node" />
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'
import { playerWords, sayWord, wordProblems } from './words.js'

const read = (source: string) => playerWords(ts, 'Screen.tsx', source).map((w) => w.text)
const wrong = (source: string, rules = {}) => wordProblems(playerWords(ts, 'Screen.tsx', source), rules).map((p) => `${p.rule}: ${p.found}`)

describe('what a player reads', () => {
  it('is what’s between tags, what’s read aloud, and every sentence in the code', () => {
    expect(read(`export const A = ({ n, on }) => <section title="The board" data-kind="big one here" className="wide and tall"><b>Rest</b>{on ? 'Ready' : \`\${n} left\`}<img alt="A map" src="/a b.png" /></section>`)).toEqual(['The board', 'Rest', 'Ready', '{} left', 'A map'])
    expect(read(`const words = { title: 'Night', morning: 'Good morning, all of you.', id: 'good morning you' }; refuse('It’s dark already.')`)).toEqual(['Night', 'Good morning, all of you.', 'It’s dark already.'])
  })
  it('isn’t what’s only for whoever builds it', () => {
    expect(read(`import x from 'a b'; if (kind === 'big bad wolf') throw new Error('The pack is wrong'); console.error('No pack at all'); type A = 'one two'; const css = { transform: 'translate(1px, 2px)', gap: '1em 2em' }; el.closest('.a .b')`)).toEqual([])
  })
})

describe('what a player never reads', () => {
  it('is an id, a code name, something unfinished, or a word of ours', () => {
    expect(wrong(`const a = <p>Stand-in story</p>`)).toEqual(['our words: Stand-in'])
    expect(wrong(`const a = <p>Pick a slot for her</p>`)).toEqual(['our words: slot'])
    expect(wrong(`const a = <p>Go to heroine/mara/met now</p>`)).toEqual(['an id: heroine/mara/met'])
    expect(wrong(`const a = <p>TODO write this</p>`)).toEqual(['unfinished: TODO'])
    expect(wrong(`const a = <p>The API said undefined</p>`)).toEqual(['a code name: API'])
    expect(wrong(`const a = <p>Your visitsLeft is two</p>`)).toEqual(['code: visitsLeft'])
  })
  it('is never a word that only looks like one', () => {
    expect(wrong(`const a = <p>She’s packed for the road, on her iPhone. A well-known, ten-a-penny sort of day. {her}’s late.</p>`)).toEqual([])
  })
  it('can be allowed, by the line, with a reason', () => {
    const line = `const a = <p>A wolf pack, out on the ice</p>`
    expect(wrong(line)).toEqual(['our words: pack'])
    expect(wrong(line, { allow: [{ text: 'A wolf pack, out on the ice', why: 'They’re wolves' }] })).toEqual([])
    expect(wrong(`const a = <p>Off to Lampton</p>`, { never: [{ rule: 'another game’s', is: /Lampton/, instead: '' }] })).toEqual(['another game’s: Lampton'])
  })
})

/** The words every game gets from the shared packages. */
describe('the shared packages', () => {
  const packages = fileURLToPath(new URL('../../../', import.meta.url))
  const sources = (folder: string) => readdirSync(join(packages, folder), { withFileTypes: true, recursive: true }).filter((e) => e.isFile() && /\.tsx?$/.test(e.name) && !/\.test\.|\.d\.ts$/.test(e.name) && !/testing|sim/.test(e.name)).map((e) => join(e.parentPath, e.name))
  it.each([['engine/src', 300], ['life/src', 1000], ['kit/src/game', 2], ['kit/src/places', 5], ['stage/src/place', 2]])('%s says nothing a player shouldn’t see', (folder, least) => {
    expect(existsSync(join(packages, folder))).toBe(true)
    const words = sources(folder).flatMap((file) => playerWords(ts, file.slice(packages.length), readFileSync(file, 'utf8')))
    expect(words.length).toBeGreaterThanOrEqual(least)
    expect(wordProblems(words, { allow: [{ text: /^(?:A (?:part|piece) of this|This) pack/, why: 'What’s wrong with a file, for the console. The scene says it can’t be opened' }] }).map(sayWord)).toEqual([])
  })
})
