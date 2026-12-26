# __TITLE__'s app

uma-kit's shell with this game's look, words and parts. `pnpm --filter web dev` runs it on http://127.0.0.1:__WEB_PORT__, and
`pnpm --filter api dev` runs its API beside it. Without the API it says it's offline, and plays on.

| File | What |
|---|---|
| `src/settings.ts` | The game's words, and its parts in order: Life, the battle, pictures drawn by code |
| `src/battle/extension.tsx` | Where the battle plugs in, once it's there |
| `src/Game.tsx` | The shell, dressed |
| `src/firebase.ts`, `.env.production` | Sign-in. The values are the web app's public ones, from `infra/bootstrap.sh` |
| `public/icons/` | The app's icon: `icon-192`, `icon-512`, `maskable-512` and `touch-180`. Stand-ins, until the game's own |
