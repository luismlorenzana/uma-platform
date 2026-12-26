// Every word a player can see, found in the source, and what must never be among them: an id, a code name, a word of ours.
// The rule is docs/ux.md's "Words". Pure: the caller reads the files, and hands TypeScript in.
import type ts from 'typescript'

/** One thing a player reads, and where it's written. */
export interface PlayerWord { file: string; line: number; text: string }
export interface WordProblem extends PlayerWord { rule: string; found: string }

/** Attributes that are read, by eye or aloud. */
const READ = new Set(['aria-label', 'aria-description', 'aria-roledescription', 'aria-valuetext', 'title', 'alt', 'placeholder', 'label'])
/** Properties whose value is a word even when it's only one. */
const NAMED = new Set(['title', 'label', 'name', 'text', 'line', 'say', 'tagline', 'ask', 'go', 'then', 'yes', 'no'])
/** Calls whose words are for whoever's building the game. \`refuse\` isn't one: its words are the player's. */
const OURS = /^(?:console\.\w+|\w*Error|invariant|assert\w*|describe|it|test|expect|import|require|matchMedia|querySelector(?:All)?|closest|matches|getElementById|setAttribute|toggleAttribute|addEventListener|RegExp|URL|fetch|createElement(?:NS)?)$/
const SENTENCE = /\p{L}{2,}[^\p{L}]*\s+\S*\p{L}|\p{L}{2,}[.!?…]$/u

/** The words in one file: what's between tags, what's read aloud, and every sentence written in the code. */
export function playerWords(typescript: typeof ts, file: string, source: string): PlayerWord[] {
  const t = typescript, tree = t.createSourceFile(file, source, t.ScriptTarget.Latest, true, /x$/.test(file) ? t.ScriptKind.TSX : t.ScriptKind.TS), out: PlayerWord[] = []
  const add = (node: ts.Node, text: string) => { const said = text.replace(/\s+/g, ' ').trim(); if (/\p{L}/u.test(said)) out.push({ file, line: tree.getLineAndCharacterOfPosition(node.getStart(tree)).line + 1, text: said }) }
  const attribute = (node: ts.JsxAttribute) => node.name.getText(tree)
  /** What it's written into: a tag or a read attribute, the game's own words, or something nobody reads. */
  const place = (node: ts.Node): 'read' | 'ours' | 'maybe' => {
    let from: ts.Node = node
    for (let up = node.parent; up; from = up, up = up.parent) {
      if (t.isJsxAttribute(up)) return READ.has(attribute(up)) ? 'read' : 'ours'
      if (t.isJsxExpression(up) && (t.isJsxElement(up.parent) || t.isJsxFragment(up.parent))) return 'read'
      if (t.isImportDeclaration(up) || t.isExportDeclaration(up) || t.isTypeNode(up) || t.isEnumMember(up) || t.isModuleDeclaration(up) || t.isExternalModuleReference(up)) return 'ours'
      if ((t.isCallExpression(up) || t.isNewExpression(up)) && up.expression !== from) {
        const called = up.expression.getText(tree)
        if (OURS.test(called) || OURS.test(called.split('.').pop()!)) return 'ours'
      }
      if (t.isBinaryExpression(up) && /^[!=]==?$/.test(up.operatorToken.getText(tree))) return 'ours'
      // `dev && …` is a mark for whoever's building the game.
      if (t.isBinaryExpression(up) && up.right === from && /^(?:&&)$/.test(up.operatorToken.getText(tree)) && /\bdev\b/.test(up.left.getText(tree))) return 'ours'
      if (t.isCaseClause(up) || (t.isElementAccessExpression(up) && up.argumentExpression === from) || t.isComputedPropertyName(up)) return 'ours'
      if (t.isPropertyAssignment(up) && up.name === from) return 'ours'
      // A style's value, or a class.
      if (t.isPropertyAssignment(up) && /^(?:className|style|id|key|path|kind|type|href|src|d|viewBox|transform|gridTemplateColumns|background|font|boxShadow|transition)$/.test(up.name.getText(tree).replace(/['"]/g, ''))) return 'ours'
      if (t.isPropertyAssignment(up) && NAMED.has(up.name.getText(tree).replace(/['"]/g, '')) && up.initializer === from) return 'read'
      if (t.isFunctionLike(up) || t.isSourceFile(up)) return 'maybe'
    }
    return 'maybe'
  }
  const visit = (node: ts.Node): void => {
    if (t.isJsxText(node)) { if (place(node) !== 'ours') add(node, node.text) }
    else if (t.isStringLiteralLike(node) || t.isTemplateExpression(node)) {
      const text = t.isTemplateExpression(node) ? node.head.text + node.templateSpans.map((s) => `{}${s.literal.text}`).join('') : node.text, where = place(node)
      // On its own a word could be anything. A sentence is somebody talking, unless it's plainly code.
      if (where === 'read' || (where === 'maybe' && SENTENCE.test(text) && !CODE.test(text))) add(node, text)
      if (t.isTemplateExpression(node)) node.templateSpans.forEach((s) => visit(s.expression))
      return
    }
    t.forEachChild(node, visit)
  }
  visit(tree)
  return out
}
/** Styles, paths, selectors, media queries and markup: text, and nobody's words. */
const CODE = /^[.#&@<{[(]|^[\w-]+\s*:\s*[\w#-]|[;{}]\s*$|=>|<\/?\w|\b(?:px|em|rem|vh|cqh|cqw|calc|var|rgba?|url|linear-gradient|translate|rotate|solid|minmax)\(|^\s*[Mm]-?\d|^(?:[\w-]+\s+)*[\w-]*(?:-\w+)+(?:\s+[\w-]+)*$|^\d|\bSELECT\b/

/** What a player never reads, each with the plain thing to say instead. */
export const NEVER: readonly { rule: string; is: RegExp; instead: string }[] = [
  { rule: 'our words', is: /\bstand-?ins?\b|\bplaceholders?\b|\b(?:content |asset |art )?packs?\b|\bslots?\b|\b(?:golden|sample) (?:story|stories|pieces?)\b|\bfixtures?\b|\bmock(?:ed|s)?\b/i, instead: 'what it is to the player, or nothing' },
  { rule: 'unfinished', is: /\bTODO\b|\bFIXME\b|\bTBD\b|\blorem ipsum\b|\bcoming soon\b|\bxxx+\b/i, instead: 'the real words, or leave it out' },
  { rule: 'a code name', is: /\b(?:payload|schema|JSON|API|URL|HTTPS?|boolean|config|checkpoint|runtime|endpoint|localhost|IndexedDB|Firebase|Firestore|service worker|null|NaN|undefined|async|repo|changeset)\b|\[object \w+\]/, instead: 'what happened, in the game’s voice' },
  { rule: 'an id', is: /\b(?:heroine|foe|scene|place|party|pair|chapter|date|talk|actor|soul|person)(?:\/[\w-]+)+|\b(?:actor|soul|foe|scene|heroine|outfit)-\d+\b|\b[a-z]+(?:_[a-z]+)+\b|\b[a-z]+(?:-[a-z0-9]+){2,}\/|\b[a-f0-9]{12,}\b/, instead: 'her name, or the place’s' },
  { rule: 'code', is: /\b(?!iPhone|iPad|iOS|macOS|eBay)[a-z]{2,}[A-Z][a-z]+\b/, instead: 'plain words' },
]
export interface WordRules {
  /** What's allowed after all, each with why: a word that's in this game's world. */
  allow?: readonly { text: string | RegExp; why: string }[]
  /** This game's own banned words, such as another game's name. */
  never?: readonly { rule: string; is: RegExp; instead: string }[]
}
/** Everything a player would read that they shouldn't. */
export function wordProblems(words: readonly PlayerWord[], { allow = [], never = [] }: WordRules = {}): WordProblem[] {
  return words.flatMap((word) => {
    // What's filled in as it's said is a name by then.
    const text = word.text.replace(/\{\w*\}/g, '…')
    if (allow.some((a) => (typeof a.text === 'string' ? word.text === a.text : a.text.test(word.text)))) return []
    return [...NEVER, ...never].flatMap(({ rule, is }) => { const found = is.exec(text)?.[0]; return found ? [{ ...word, rule, found }] : [] })
  })
}
export const sayWord = (p: WordProblem): string => `${p.file}:${p.line} says ${p.rule}, “${p.found}”: ${p.text.slice(0, 100)}`
