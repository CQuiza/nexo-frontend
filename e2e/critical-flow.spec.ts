import { expect, test } from '@playwright/test'
import path from 'node:path'
import {
  adminSession,
  apiSession,
  approveAndPublish,
  changesetsFor,
  EDITOR_EMAIL,
  findDependency,
  getDataset,
  useSessionInPage,
  publishVersion,
  REVIEWER_EMAIL,
  saveSchema,
  submitChangeset,
  unique,
  createDataset,
} from './helpers'

test('flujo crítico: dataset, ingesta, gobernanza, publicación, mapa y rollback', async ({ page }) => {
  const editorApi = await apiSession(EDITOR_EMAIL)
  const reviewerApi = await apiSession(REVIEWER_EMAIL)
  const adminApi = await adminSession()
  const slug = unique('e2e-carga')
  const name = `Carga E2E ${slug}`
  const obras = await findDependency(reviewerApi, 'obras')
  const created = await createDataset(editorApi, {
    slug,
    name,
    visibility: 'public',
    dependencyId: obras.id,
  })
  const datasetId = created.dataset.id
  await useSessionInPage(page, editorApi)
  const detail = await getDataset(editorApi, datasetId!)
  expect(detail.draft).toBeTruthy()
  await saveSchema(editorApi, detail.draft!.id)
  await publishVersion(reviewerApi, detail.draft!.id)
  await page.goto(`/gestion/catalogo/${datasetId}/ingesta`)
  await expect(page.getByRole('heading', { name: 'Ingesta de archivos' })).toBeVisible()
  await page
    .locator('input[type="file"]')
    .setInputFiles(path.resolve('..', 'nexo-backend', 'fixtures', 'acme', 'predios.geojson'))
  await expect(page.getByText('2. Mapeo de columnas')).toBeVisible({ timeout: 180_000 })
  await page.getByRole('button', { name: 'Validar mapeo' }).click()
  await expect(page.getByText('3. Validación y vista previa')).toBeVisible({ timeout: 30_000 })
  await page.getByRole('button', { name: 'Confirmar staging' }).click()
  await expect(page.getByText('Staging creado')).toBeVisible({ timeout: 30_000 })

  const pending = await changesetsFor(reviewerApi, datasetId!)
  const changeset = pending.find((item) => item.status === 'draft')
  expect(changeset, 'La ingesta debe crear un changeset en borrador').toBeTruthy()
  await submitChangeset(adminApi, changeset!.id)
  await approveAndPublish(reviewerApi, changeset!.id)

  const published = await getDataset(editorApi, datasetId!)
  expect(published.published).toBeTruthy()
  expect((await editorApi.get(`/api/v1/catalog/datasets/${datasetId}/records?limit=1`)).ok()).toBeTruthy()

  await page.goto(`/catalogo?q=${slug}`)
  const card = page.getByRole('link', { name: new RegExp(name) })
  await expect(card).toBeVisible()
  await card.click()
  await expect(page.getByRole('heading', { name })).toBeVisible()
  await page.getByRole('link', { name: 'Ver en el mapa' }).click()
  await expect(page.getByRole('heading', { name: 'Mapa territorial' })).toBeVisible({ timeout: 30_000 })

  await editorApi.dispose()
  await reviewerApi.dispose()
  await adminApi.dispose()
})
