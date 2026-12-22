import { defineConfig } from 'vitest/config'

// These tests draw hundreds of figures. On a busy machine that takes longer than the default five seconds.
export default defineConfig({ test: { testTimeout: 60_000 } })
