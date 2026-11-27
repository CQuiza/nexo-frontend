import {
  expect,
  request as playwrightRequest,
  type APIRequestContext,
  type APIResponse,
  type Page,
} from '@playwright/test'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

export const BASE_URL = process.env.E2E_BASE_URL ?? 'http://127.0.0.1:5173'
export const PASSWORD = process.env.E2E_DEMO_PASSWORD ?? 'DemoPass123!'
export const ADMIN_EMAIL = 'admin@acme.example.org'
export const PLATFORM_EMAIL = process.env.E2E_PLATFORM_EMAIL ?? 'platform@nexo.example.org'
export const PLATFORM_PASSWORD = process.env.E2E_PLATFORM_PASSWORD ?? 'PlatformPass123!'
export const REVIEWER_EMAIL = 'reviewer@acme.example.org'
export const EDITOR_EMAIL = 'editor@acme.example.org'
export const VIEWER_EMAIL = 'viewer@acme.example.org'

const STATE_DIR = path.resolve('e2e/.state')
const TOTP_FILE = path.join(STATE_DIR, 'admin-totp.json')
const PLATFORM_TOTP_FILE = path.join(STATE_DIR, 'platform-totp.json')
const ADMIN_SESSION_FILE = path.join(STATE_DIR, 'admin-session.json')

export interface Session {
  context: APIRequestContext
  token: string
  csrf: string
  get: (path: string) => Promise<APIResponse>
  post: (path: string, data?: unknown) => Promise<APIResponse>
  put: (path: string, data?: unknown) => Promise<APIResponse>
  patch: (path: string, data?: unknown) => Promise<APIResponse>
  del: (path: string) => Promise<APIResponse>
  dispose: () => Promise<void>
}

export function unique(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
}

function base32Decode(value: string): Buffer {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
  const clean = value.replace(/=+$/g, '').toUpperCase()
  let bits = 0
  let buffer = 0
  const bytes: number[] = []
  for (const character of clean) {
    const index = alphabet.indexOf(character)
    if (index < 0) throw new Error(`Secreto TOTP inválido: ${character}`)
    buffer = (buffer << 5) | index
    bits += 5
    if (bits >= 8) {
      bytes.push((buffer >>> (bits - 8)) & 0xff)
      bits -= 8
    }
  }
  return Buffer.from(bytes)
}

export function totp(secret: string, offsetSteps = 0): string {
  const counter = Math.floor(Date.now() / 1000 / 30) + offsetSteps
  const message = Buffer.alloc(8)
  message.writeBigUInt64BE(BigInt(counter))
  const digest = crypto.createHmac('sha1', base32Decode(secret)).update(message).digest()
  const offset = digest[digest.length - 1] & 0x0f
  const code = (digest.readUInt32BE(offset) & 0x7fffffff) % 1_000_000
  return code.toString().padStart(6, '0')
}

function readTotpSecret(): string | null {
  try {
    const data = JSON.parse(fs.readFileSync(TOTP_FILE, 'utf8')) as { secret?: string }
    return data.secret ?? null
  } catch {
    return null
  }
}

function writeTotpSecret(secret: string): void {
  fs.mkdirSync(STATE_DIR, { recursive: true })
  fs.writeFileSync(TOTP_FILE, JSON.stringify({ secret }), { mode: 0o600 })
}

async function state(api: APIRequestContext): Promise<{ csrf: string }> {
  const storage = await api.storageState()
  return {
    csrf: storage.cookies.find((cookie) => cookie.name === 'nexo_csrf')?.value ?? '',
  }
}

async function buildSession(api: APIRequestContext, token: string): Promise<Session> {
  const { csrf } = await state(api)
  const headers = (extra: Record<string, string> = {}) => ({
    Authorization: `Bearer ${token}`,
    'X-CSRF-Token': csrf,
    ...extra,
  })
  const fetchWith = async (method: string, url: string, data?: unknown) => {
    const response = await api.fetch(url, {
      method,
      headers: headers(data === undefined ? {} : { 'Content-Type': 'application/json' }),
      data: data === undefined ? undefined : JSON.stringify(data),
    })
    return response
  }
  return {
    context: api,
    token,
    csrf,
    get: (url) => fetchWith('GET', url),
    post: (url, data) => fetchWith('POST', url, data),
    put: (url, data) => fetchWith('PUT', url, data),
    patch: (url, data) => fetchWith('PATCH', url, data),
    del: (url) => fetchWith('DELETE', url),
    dispose: () => api.dispose(),
  }
}

function parse<T>(text: string): T {
  return (text ? JSON.parse(text) : {}) as T
}

async function json<T>(response: APIResponse): Promise<T> {
  const text = await response.text()
  if (!response.ok()) {
    throw new Error(`${response.url()} -> ${response.status()}: ${text.slice(0, 500)}`)
  }
  return parse<T>(text)
}

export async function apiSession(email: string, password = PASSWORD): Promise<Session> {
  const api = await playwrightRequest.newContext({ baseURL: BASE_URL })
  const login = await api.post('/api/v1/auth/login', {
    data: { email, password },
  })
  const body = parse<{ access_token?: string; mfa_required?: boolean; totp_setup_required?: boolean }>(
    await login.text(),
  )
  if (!body.access_token) {
    await api.dispose()
    throw new Error(
      `Login de ${email} requiere segundo factor. Ejecuta "make seed" para reiniciar el demo.`,
    )
  }
  return buildSession(api, body.access_token)
}

interface CachedAdmin {
  token: string
  expiresAt: number
  cookies: Awaited<ReturnType<APIRequestContext['storageState']>>['cookies']
}

function readCachedAdmin(): CachedAdmin | null {
  try {
    const data = JSON.parse(fs.readFileSync(ADMIN_SESSION_FILE, 'utf8')) as CachedAdmin
    return data.token && data.expiresAt > Date.now() + 60_000 ? data : null
  } catch {
    return null
  }
}

async function rememberAdmin(session: Session): Promise<Session> {
  const storage = await session.context.storageState()
  fs.mkdirSync(STATE_DIR, { recursive: true })
  fs.writeFileSync(
    ADMIN_SESSION_FILE,
    JSON.stringify({
      token: session.token,
      expiresAt: Date.now() + 10 * 60 * 1000,
      cookies: storage.cookies,
    }),
    { mode: 0o600 },
  )
  return session
}

export async function adminSession(): Promise<Session> {
  const cached = readCachedAdmin()
  if (cached) {
    const cachedApi = await playwrightRequest.newContext({
      baseURL: BASE_URL,
      storageState: { cookies: cached.cookies, origins: [] },
    })
    return buildSession(cachedApi, cached.token)
  }
  const api = await playwrightRequest.newContext({ baseURL: BASE_URL })
  const login = await api.post('/api/v1/auth/login', {
    data: { email: ADMIN_EMAIL, password: PASSWORD },
  })
  const body = parse<{
    access_token?: string
    mfa_token?: string
    setup_token?: string
  }>(await login.text())
  if (body.access_token) return buildSession(api, body.access_token)

  if (body.mfa_token) {
    const secret = readTotpSecret()
    if (!secret) {
      await api.dispose()
      throw new Error(
        'El admin ya tiene TOTP y no hay secreto E2E. Ejecuta "make seed" y repite la suite.',
      )
    }
    const response = await api.post('/api/v1/auth/login/mfa', {
      data: { mfa_token: body.mfa_token, code: totp(secret, 1) },
    })
    const result = await json<{ access_token?: string }>(response)
    if (!result.access_token) throw new Error('No se obtuvo access token del admin.')
    return rememberAdmin(await buildSession(api, result.access_token))
  }

  if (body.setup_token) {
    const setup = await api.post('/api/v1/auth/totp/setup', {
      data: { setup_token: body.setup_token },
    })
    const { secret } = await json<{ secret: string }>(setup)
    writeTotpSecret(secret)
    const verify = await api.post('/api/v1/auth/totp/verify', {
      data: { setup_token: body.setup_token, code: totp(secret) },
    })
    const result = await json<{ login?: { access_token?: string } }>(verify)
    const token = result.login?.access_token
    if (!token) throw new Error('No se pudo completar el setup TOTP del admin.')
    return rememberAdmin(await buildSession(api, token))
  }

  await api.dispose()
  throw new Error('Respuesta de login inesperada para el admin.')
}

function readPlatformTotpSecret(): string | null {
  try {
    const data = JSON.parse(fs.readFileSync(PLATFORM_TOTP_FILE, 'utf8')) as { secret?: string }
    return data.secret ?? null
  } catch {
    return null
  }
}

function writePlatformTotpSecret(secret: string): void {
  fs.mkdirSync(STATE_DIR, { recursive: true })
  fs.writeFileSync(PLATFORM_TOTP_FILE, JSON.stringify({ secret }), { mode: 0o600 })
}

export async function platformLogin(page: Page): Promise<void> {
  const login = await page.request.post('/api/v1/platform/auth/login', {
    data: { email: PLATFORM_EMAIL, password: PLATFORM_PASSWORD },
  })
  const body = (await login.json()) as {
    setup_token?: string
    mfa_token?: string
    access_token?: string
  }
  if (body.access_token) return
  if (body.setup_token) {
    const setup = await page.request.post('/api/v1/platform/auth/totp/setup', {
      data: { setup_token: body.setup_token },
    })
    const { secret } = (await setup.json()) as { secret: string }
    writePlatformTotpSecret(secret)
    const verify = await page.request.post('/api/v1/platform/auth/totp/verify', {
      data: { setup_token: body.setup_token, code: totp(secret) },
    })
    if (!verify.ok()) throw new Error(await verify.text())
    return
  }
  if (body.mfa_token) {
    const secret = readPlatformTotpSecret()
    if (!secret) throw new Error('TOTP de plataforma sin secreto E2E; ejecuta el reset CLI.')
    const response = await page.request.post('/api/v1/platform/auth/login/mfa', {
      data: { mfa_token: body.mfa_token, code: totp(secret, 1) },
    })
    if (!response.ok()) throw new Error(await response.text())
    return
  }
  throw new Error('Respuesta de login de plataforma inesperada.')
}

export async function loginUi(page: Page, email: string, password = PASSWORD): Promise<void> {
  await page.goto('/login')
  await page.getByLabel('Correo').fill(email)
  await page.getByLabel('Contraseña').fill(password)
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page).toHaveURL(/\/gestion\/catalogo/, { timeout: 30_000 })
  await expect(page.getByRole('heading', { name: 'Datasets' })).toBeVisible()
}

export async function useSessionInPage(page: Page, session: Session): Promise<void> {
  const storage = await session.context.storageState()
  await page.context().addCookies(storage.cookies)
  await page.goto('/gestion/catalogo')
  await expect(page.getByRole('heading', { name: 'Datasets' })).toBeVisible()
}

export async function logoutUi(page: Page): Promise<void> {
  await page.getByLabel('Cerrar sesión').click()
  await expect(page).toHaveURL(/\/login/, { timeout: 60_000 })
}

export interface DatasetCreated {
  dataset: { id: string; slug: string; name: string; visibility: string }
  draft_version: { id: string; version_number: number }
}

export async function createDataset(
  session: Session,
  input: { slug: string; name: string; visibility?: string; dependencyId?: string },
): Promise<DatasetCreated> {
  return json<DatasetCreated>(
    await session.post('/api/v1/catalog/datasets', {
      slug: input.slug,
      name: input.name,
      description: `Dataset E2E ${input.name}.`,
      visibility: input.visibility ?? 'public',
      license: 'CC-BY-4.0',
      dependency_id: input.dependencyId ?? null,
    }),
  )
}

export async function findDependency(session: Session, slug: string): Promise<{ id: string; slug: string }> {
  const body = await json<{ id: string; slug: string }[]>(
    await session.get('/api/v1/organization/dependencies'),
  )
  const dependency = body.find((item) => item.slug === slug)
  if (!dependency) throw new Error(`Dependencia ${slug} no encontrada.`)
  return dependency
}

export interface DatasetDetail {
  dataset: { id: string; slug: string; name: string; visibility: string }
  published: { id: string; version_number: number } | null
  draft: { id: string; version_number: number } | null
  fields: { name: string }[]
}

export async function getDataset(session: Session, datasetId: string): Promise<DatasetDetail> {
  return json<DatasetDetail>(await session.get(`/api/v1/catalog/datasets/${datasetId}`))
}

export const E2E_SCHEMA = {
  fields: [
    {
      name: 'codigo',
      label: 'Código',
      type: 'string',
      required: true,
      is_public: true,
      searchable: true,
    },
    { name: 'nombre', label: 'Nombre', type: 'text', is_public: true, searchable: true },
    { name: 'categoria', label: 'Categoría', type: 'string', is_public: true },
    { name: 'valor', label: 'Valor', type: 'number', is_public: true },
    { name: 'documento', label: 'Documento', type: 'string', is_public: false },
    {
      name: 'geom',
      label: 'Geometría',
      type: 'geo',
      geo_role: 'polygon',
      is_public: true,
    },
  ],
  unique_key: ['codigo'],
  upsert_mode: 'upsert',
}

export async function saveSchema(
  session: Session,
  versionId: string,
  schema: Record<string, unknown> = E2E_SCHEMA,
): Promise<void> {
  await json(
    await session.put(`/api/v1/catalog/versions/${versionId}/schema`, {
      schema,
    }),
  )
}

export async function publishVersion(session: Session, versionId: string): Promise<DatasetDetail> {
  return json<DatasetDetail>(await session.post(`/api/v1/catalog/versions/${versionId}/publish`))
}

export interface Changeset {
  id: string
  status: string
  title: string
  dataset_id: string
}

export async function changesetsFor(session: Session, datasetId: string): Promise<Changeset[]> {
  const body = await json<{ items: Changeset[] }>(
    await session.get(`/api/v1/governance/changesets?dataset_id=${datasetId}&limit=50`),
  )
  return body.items
}

export async function submitChangeset(session: Session, changesetId: string): Promise<void> {
  await json(
    await session.post(`/api/v1/governance/changesets/${changesetId}/submit`, {
      summary: 'Cambios E2E listos para revisión.',
    }),
  )
}

export async function approveAndPublish(session: Session, changesetId: string): Promise<void> {
  await json(await session.post(`/api/v1/governance/changesets/${changesetId}/review`))
  await json(await session.post(`/api/v1/governance/changesets/${changesetId}/approve`))
  await json(await session.post(`/api/v1/governance/changesets/${changesetId}/publish`))
}
