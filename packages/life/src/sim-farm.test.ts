import { describe } from 'vitest'
import { checkPlayers } from './sim-check.js'

describe('farm', () => checkPlayers('farm', [10, 18]))
