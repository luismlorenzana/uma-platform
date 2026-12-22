// The full mirror is a Ranker workspace. Downstream sessions can pull only the neutral feeds.
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { gcloud, mirror, REMOTE } from './lib.js'

const { values } = parseArgs({ options: { neutral: { type: 'boolean' } } })
mkdirSync(mirror, { recursive: true })
if (values.neutral) {
  const destination = resolve(mirror, 'neutral-roster')
  mkdirSync(destination, { recursive: true })
  for (const name of ['v2.json', 'editions-v2.json']) {
    gcloud(['cp', `${REMOTE}/neutral-roster/${name}`, resolve(destination, name)])
  }
  console.log('Mirrored the neutral canon roster into ' + destination)
} else {
  gcloud(['rsync', REMOTE, mirror, '--recursive'])
  const generation = gcloud(['objects', 'describe', `${REMOTE}/profiles.json`, '--format=value(generation)']).trim()
  writeFileSync(resolve(mirror, '.profiles-generation'), `${generation}\n`)
  console.log(`Mirrored Ranker into ${mirror} (profiles generation ${generation}).`)
}
