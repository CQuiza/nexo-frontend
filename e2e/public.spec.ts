import { expect, request as playwrightRequest, test } from '@playwright/test'
import { adminSession, unique } from './helpers'

test('portal público: catálogo, detalle, mapa, tablero y API', async ({ page }) => {
  await page.goto('/')
  await page.goto('/catalogo?q=catastro')
  await expect(page.getByRole('heading', { name: 'Datos publicados' })).toBeVisible()

  const catastro = page.getByRole('link', { name: /Catastro/ }).first()
  await expect(catastro).toBeVisible()
  await catastro.click()
  await expect(page.getByRole('heading', { name: 'Catastro' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Campos públicos' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'CSV' })).toBeVisible()

  await page.getByRole('link', { name: 'Ver en el mapa' }).click()
  await expect(page.getByRole('heading', { name: 'Mapa territorial' })).toBeVisible({ timeout: 30_000 })

  await page.goto('/tableros')
  await expect(page.getByRole('heading', { name: 'Tableros públicos' })).toBeVisible()
  await page.getByRole('link', { name: /Panel municipal/ }).click()
  await expect(page.getByRole('heading', { name: 'Panel municipal' })).toBeVisible()
  await expect(page.getByText('Datos publicados mediante gobernanza')).toBeVisible()

  await page.goto('/api')
  await expect(page).toHaveURL(/\/desarrolladores$/)
  await expect(page.getByRole('heading', { name: 'API pública' })).toBeVisible()
})

test('API key del admin consulta catálogo y registros públicos', async () => {
  const admin = await adminSession()
  const created = await admin.post('/api/v1/auth/api-keys', {
    name: unique('e2e-key'),
    scopes: ['catalog:read', 'records:read', 'stats:read'],
    rate_limit_per_min: 120,
    daily_quota: 10_000,
    monthly_quota: 100_000,
  })
  const keyBody = (await created.json()) as { token?: string | null }
  expect(created.ok(), await created.text()).toBeTruthy()
  expect(keyBody.token).toBeTruthy()

  const api = await playwrightRequest.newContext({ baseURL: 'http://127.0.0.1:8000' })
  const headers = { 'X-API-Key': keyBody.token! }
  const catalog = await api.get('/api/v1/public-api/datasets?limit=5', { headers })
  expect(catalog.status()).toBe(200)
  const catalogBody = (await catalog.json()) as { total: number; items: { slug: string }[] }
  expect(catalogBody.total).toBeGreaterThan(0)

  const slug = catalogBody.items[0].slug
  const detail = await api.get(`/api/v1/public-api/datasets/${slug}`, { headers })
  expect(detail.status()).toBe(200)
  const detailBody = (await detail.json()) as { fields: { name: string }[] }
  expect(detailBody.fields.some((field) => field.name === 'documento')).toBeFalsy()

  const records = await api.get(`/api/v1/public-api/datasets/${slug}/records?limit=1`, { headers })
  expect(records.status()).toBe(200)
  const recordsBody = (await records.json()) as { items: unknown[] }
  expect(recordsBody.items.length).toBeLessThanOrEqual(1)

  await api.dispose()
  await admin.dispose()
})
