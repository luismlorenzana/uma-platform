# @luismlorenzana/uma-server

## 1.1.0

### Minor Changes

- 585e360: Check the verified Google account before opening a hosted game or a device save. Upgrade the API with GET /api/access first. Only a local check can use a sample. Share the name prompt and first choice across games.

## 1.0.1

### Patch Changes

- The API keeps a save of any format: the game checks that when it opens, so a new format never waits for the API.

## 1.0.0

### Major Changes

- 417ca91: A game's whole API, the same in all three: `serveGame(process.env)` from `/game` answers `/api/save`, `/api/content/…` and
  `/api/health` behind the owner's sign-in. A save is one object in the game's own bucket, and Cloud Storage itself refuses a
  stale write. `/next` and its Firestore saves are gone.

## 0.3.1

### Patch Changes

- A private pack also serves a file named by nothing but its whole SHA-256, such as `art/<64 hex>.png`, when its allowlist names it. Uma Cyberpunk's live book names its pictures that way, and all 186 were answered 404.

## 0.3.0

### Minor Changes

- `/next`: the new edition's save and content routes, the same in all three games. SVG files are served with their type.

## 0.2.0

### Minor Changes

- 5aaeb93: `/content` (SE2): `ReleaseProxyModule.forRoot({ route, bucket, dir })` serves uma-platform's master data release,
  and `PrivatePackModule.forRoot({ route, bucket, dir, allow })` a game's allowlisted, hash-named private files, both
  behind `AuthGuard`, from the bucket in production and a local folder in development. `AuthGuard` no longer checks a
  token twice when the global guard already let the request in.

## 0.1.0

### Minor Changes

- 1824879: New package: the NestJS pieces both Uma game APIs share (SD1). `/auth` has the guard both APIs ran:
  `AuthModule.forRoot({ mode, allowedEmail, projectId? })` or `forRootAsync` guards every route with a Firebase ID token
  and the owner allowlist (401 without a valid token, 403 for anyone else), `mode: 'disabled'` passes as `local-dev`,
  `@Public()` opts a route out, and `CurrentUid` reads the uid. CommonJS, with firebase-admin loaded on the first token.
