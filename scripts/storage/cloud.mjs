import { execFileSync } from 'node:child_process'

export function cloudClient() {
  // Fixed arguments only. cmd.exe is needed for the SDK's Windows wrapper; tokens stay in process memory.
  const args = ['--configuration=default', '--project=uma-rpg', 'auth', 'print-access-token', '--quiet']
  const authenticate = () => execFileSync(process.platform === 'win32' ? 'gcloud.cmd' : 'gcloud', args, {
    encoding: 'utf8', shell: process.platform === 'win32', stdio: ['ignore', 'pipe', 'pipe'],
  }).trim()
  return authenticatedStorageRequest(authenticate)
}

const transientTransport = new Set(['ECONNABORTED', 'ECONNRESET', 'EPIPE', 'ETIMEDOUT', 'UND_ERR_SOCKET', 'UND_ERR_CONNECT_TIMEOUT'])
const delay = attempt => new Promise(resolve => setTimeout(resolve, 500 * 2 ** attempt))

export function authenticatedStorageRequest(authenticate, send = fetch) {
  let token = authenticate()
  return async (url, { method = 'GET', body, contentType = 'application/json', binary = false } = {}) => {
    const parameters = new URL(url).searchParams
    const safeToRetry = method === 'GET' || method === 'HEAD' || parameters.has('ifGenerationMatch')
    const payload = body === undefined || typeof body === 'string' || body instanceof Uint8Array ? body : JSON.stringify(body)
    for (let attempt = 0; attempt < 4; attempt++) {
      const attemptToken = token
      let response
      try {
        response = await send(url, { method, headers: { Authorization: 'Bearer ' + attemptToken, ...(body === undefined ? {} : { 'Content-Type': contentType }) },
          body: payload, signal: AbortSignal.timeout(body === undefined ? 45_000 : 180_000) })
        if (response.ok) return response.status === 204 ? null : binary ? new Uint8Array(await response.arrayBuffer()) : await response.json()
        await response.arrayBuffer()
      } catch (error) {
        if (!safeToRetry || attempt === 3 ||
            (error.name !== 'TimeoutError' && !transientTransport.has(error.cause?.code ?? error.code))) throw error
        await delay(attempt)
        continue
      }
      if (response.status === 401 && attempt === 0) {
        if (token === attemptToken) token = authenticate()
        continue
      }
      if ([429, 500, 502, 503, 504].includes(response.status) && attempt < 3) { await delay(attempt); continue }
      const error = new Error(`Cloud request failed (${response.status}) at ${new URL(url).hostname}`)
      error.status = response.status
      throw error
    }
  }
}

export const bucketURL = name => `https://storage.googleapis.com/storage/v1/b/${encodeURIComponent(name)}`
export const query = (url, params) => `${url}?${new URLSearchParams(params)}`

export async function listObjects(cloud, bucket, options = {}) {
  const objects = []; let token
  do {
    const page = await cloud(query(`${bucketURL(bucket)}/o`, { maxResults: '1000',
      fields: 'nextPageToken,items(name,size,generation,timeDeleted,softDeleteTime,updated,md5Hash)', ...options, ...(token ? { pageToken: token } : {}) }))
    objects.push(...(page.items ?? [])); token = page.nextPageToken
  } while (token)
  return objects
}

export async function mapLimit(items, limit, work) {
  const results = new Array(items.length); let next = 0
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) { const index = next++; results[index] = await work(items[index]) }
  }))
  return results
}
