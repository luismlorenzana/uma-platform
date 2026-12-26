// @luismlorenzana/uma-kit/pwa: how a game installs, plays offline and updates. For `vite-plugin-pwa` in the game's Vite config:
//   VitePWA(gamePwa({ name: 'Uma Farm', … }))
export interface GamePwa {
  name: string
  /** Under the icon on a phone. */
  short: string
  description: string
  /** The theme's `--ue-night`: behind the icon as the game opens, and around it. */
  night: string
}

const icon = (size: number, purpose?: 'maskable') => ({ src: `/icons/${purpose ?? 'icon'}-${size}.png`, sizes: `${size}x${size}`, type: 'image/png', ...(purpose && { purpose }) })

export function gamePwa({ name, short, description, night }: GamePwa) {
  return {
    // A new version waits until the title offers it. It never takes over a game that's being played.
    registerType: 'prompt' as const,
    injectRegister: false as const,
    manifest: {
      id: '/', start_url: '/', scope: '/', name, short_name: short, description, lang: 'en',
      display: 'standalone' as const, orientation: 'landscape' as const, background_color: night, theme_color: night,
      icons: [icon(192), icon(512), icon(512, 'maskable')],
    },
    workbox: {
      globPatterns: ['**/*.{js,css,html,woff2,svg,png,webp,ico}'],
      maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
      navigateFallback: '/index.html',
      // The API and Google's sign-in pages are never the game's own page. What the API serves is kept by uma-engine.
      navigateFallbackDenylist: [/^\/api\//, /^\/__\//],
      cleanupOutdatedCaches: true,
      clientsClaim: false,
      skipWaiting: false,
    },
  }
}
