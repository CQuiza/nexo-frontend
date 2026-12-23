import { expect, test } from '@playwright/test'
import {
  adminSession,
  createDataset,
  publishVersion,
  saveSchema,
  unique,
  useSessionInPage,
} from './helpers'

const TARGET_SCHEMA = {
  fields: [
    {
      name: 'codigo',
      label: 'Código',
      type: 'string',
      required: true,
      is_public: true,
    },
    { name: 'habitantes', label: 'Habitantes', type: 'integer', is_public: true },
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

const SOURCE_SCHEMA = {
  fields: [
    {
      name: 'codigo',
      label: 'Código',
      type: 'string',
      required: true,
      is_public: true,
    },
    { name: 'casos', label: 'Casos', type: 'integer', is_public: true },
    { name: 'fecha', label: 'Fecha', type: 'date', is_public: true },
    {
      name: 'geom',
      label: 'Geometría',
      type: 'geo',
      geo_role: 'point',
      is_public: true,
    },
  ],
  unique_key: ['codigo'],
  upsert_mode: 'upsert',
}

function polygon(minx: number, miny: number) {
  return {
    type: 'Polygon',
    coordinates: [
      [
        [minx, miny],
        [minx + 0.05, miny],
        [minx + 0.05, miny + 0.05],
        [minx, miny + 0.05],
        [minx, miny],
      ],
    ],
  }
}

test('explorador: tema agregado, widget público y descarga PNG', async ({ page }) => {
  test.setTimeout(180_000)
  const admin = await adminSession()
  const suffix = unique('e2e-explorador')
  const dashboardTitle = `Tablero explorador ${suffix}`

  try {
    const target = await createDataset(admin, {
      slug: `${suffix}-zonas`,
      name: `Zonas ${suffix}`,
      visibility: 'public',
    })
    await saveSchema(admin, target.draft_version.id, TARGET_SCHEMA)
    await publishVersion(admin, target.draft_version.id)
    for (const [codigo, habitantes, minx, miny] of [
      ['Z-1', 100, -74.1, 4.6],
      ['Z-2', 250, -74.0, 4.6],
    ] as const) {
      const response = await admin.post(
        `/api/v1/catalog/datasets/${target.dataset.id}/records`,
        {
          attributes: { codigo, habitantes },
          geometry: polygon(minx, miny),
        },
      )
      expect(response.ok(), await response.text()).toBeTruthy()
    }

    const source = await createDataset(admin, {
      slug: `${suffix}-puntos`,
      name: `Puntos ${suffix}`,
      visibility: 'public',
    })
    await saveSchema(admin, source.draft_version.id, SOURCE_SCHEMA)
    await publishVersion(admin, source.draft_version.id)
    for (const [codigo, casos, fecha, coordinates] of [
      ['P-1', 10, '2024-02-01', [-74.08, 4.62]],
      ['P-2', 20, '2024-03-01', [-74.06, 4.63]],
      ['P-3', 30, '2024-04-01', [-73.98, 4.62]],
    ] as const) {
      const response = await admin.post(
        `/api/v1/catalog/datasets/${source.dataset.id}/records`,
        {
          attributes: { codigo, casos, fecha },
          geometry: { type: 'Point', coordinates },
        },
      )
      expect(response.ok(), await response.text()).toBeTruthy()
    }

    const dashboardResponse = await admin.post('/api/v1/analytics/dashboards', {
      slug: `${suffix}-tablero`,
      title: dashboardTitle,
      description: 'Mapa temático E2E',
      visibility: 'public',
    })
    expect(dashboardResponse.ok(), await dashboardResponse.text()).toBeTruthy()
    const dashboard = (await dashboardResponse.json()) as {
      id: string
      slug: string
    }

    await useSessionInPage(page, admin)
    await page.goto(
      `/gestion/explorador?datasets=${target.dataset.id},${source.dataset.id}&target=${target.dataset.id}`,
    )
    await expect(
      page.getByRole('heading', { name: 'Exploración temática' }),
    ).toBeVisible()
    await expect(page.getByText('Distribución y estadísticos')).toBeVisible({
      timeout: 30_000,
    })
    await expect(page.locator('.maplibregl-canvas')).toBeVisible({ timeout: 30_000 })
    await expect(page.getByRole('img', { name: 'Norte' })).toBeVisible()
    await expect(page.getByRole('img', { name: 'Escala métrica' })).toBeVisible()
    await expect(page.getByTestId('metric-grid-labels')).toBeVisible({
      timeout: 30_000,
    })
    await page.getByLabel('Distancia de grilla (m)').fill('1000')
    await expect(page).toHaveURL(/grid=1000/)
    await page.getByRole('button', { name: /Invertir gradiente/i }).click()
    await expect(
      page.getByRole('button', { name: /Invertir gradiente/i }),
    ).toHaveAttribute('aria-pressed', 'true')

    await page
      .getByRole('button', { name: 'Agregar puntos de otra capa' })
      .click()
    await expect(
      page.locator('p', { hasText: 'Conteo de puntos' }).first(),
    ).toBeVisible({ timeout: 30_000 })
    await page
      .getByLabel('Operación de agregación')
      .selectOption('sum')
    await expect(page.getByLabel('Campo a agregar')).toBeVisible()
    await expect(
      page.locator('p', { hasText: 'Suma de Casos' }).first(),
    ).toBeVisible({ timeout: 30_000 })
    await page.getByRole('button', { name: 'Crear widget' }).click()
    const dialog = page.getByRole('dialog')
    await expect(
      dialog.getByRole('heading', { name: 'Crear widget estático' }),
    ).toBeVisible()
    await dialog.getByLabel('Tablero destino').selectOption(dashboard.id)
    await dialog.getByLabel('Título del widget').fill('Puntos por zona')
    await dialog
      .getByLabel('Descripción del widget')
      .fill('La concentración de puntos explica la dinámica del fenómeno.')
    await dialog.getByRole('button', { name: 'Crear widget' }).click()
    await expect(dialog.getByText(/creado en el tablero/)).toBeVisible({
      timeout: 30_000,
    })

    const published = await admin.post(
      `/api/v1/analytics/dashboards/${dashboard.id}/publish`,
    )
    expect(published.ok(), await published.text()).toBeTruthy()

    await page.goto(`/tableros/${dashboard.slug}`)
    await expect(page.getByRole('heading', { name: dashboardTitle })).toBeVisible({
      timeout: 30_000,
    })
    await expect(
      page.getByRole('img', { name: 'Mapa temático: Puntos por zona' }),
    ).toBeVisible({ timeout: 60_000 })
    await expect(
      page.locator('p', { hasText: 'Suma de Casos' }).first(),
    ).toBeVisible({ timeout: 30_000 })
    await expect(page.getByTestId('widget-description')).toHaveText(
      'La concentración de puntos explica la dinámica del fenómeno.',
    )
    await expect(page.getByRole('img', { name: 'Norte' })).toBeVisible()
    await expect(page.getByRole('img', { name: 'Escala métrica' })).toBeVisible()
    const pngButton = page.getByRole('button', { name: /PNG/ })
    await expect(pngButton).toBeEnabled({ timeout: 60_000 })
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      pngButton.click(),
    ])
    expect(download.suggestedFilename()).toContain('-mapa.png')
  } finally {
    await admin.dispose()
  }
})
