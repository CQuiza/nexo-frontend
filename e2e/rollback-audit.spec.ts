import { expect, test } from '@playwright/test'
import { adminSession, apiSession, approveAndPublish, REVIEWER_EMAIL } from './helpers'

interface Version {
  id: string
  version_number: number
  status: string
  published_at: string | null
}

test('rollback a una versión anterior y auditoría del dataset', async () => {
  const reviewer = await apiSession(REVIEWER_EMAIL)
  const admin = await adminSession()
  const catalog = await reviewer.get('/api/v1/catalog/datasets?q=recaudacion&limit=20')
  expect(catalog.ok(), await catalog.text()).toBeTruthy()
  const body = (await catalog.json()) as {
    items: { dataset: { id: string; slug: string } }[]
  }
  const dataset = body.items.find((item) => item.dataset.slug === 'recaudacion')?.dataset
  expect(dataset).toBeTruthy()

  const detailResponse = await reviewer.get(`/api/v1/catalog/datasets/${dataset!.id}`)
  expect(detailResponse.ok()).toBeTruthy()
  const detail = (await detailResponse.json()) as {
    published: { id: string; version_number: number } | null
  }
  expect(detail.published).toBeTruthy()

  const versionsResponse = await reviewer.get(
    `/api/v1/catalog/datasets/${dataset!.id}/versions`,
  )
  expect(versionsResponse.ok()).toBeTruthy()
  const versions = (await versionsResponse.json()) as Version[]
  const target = versions.find(
    (version) =>
      version.id !== detail.published!.id &&
      version.version_number < detail.published!.version_number &&
      version.published_at !== null,
  )
  expect(target, 'Debe existir una versión anterior publicada').toBeTruthy()

  const rollback = await admin.post(
    `/api/v1/governance/datasets/${dataset!.id}/rollback`,
    {
      target_version_id: target!.id,
      reason: 'Rollback de verificación E2E.',
      emergency: false,
    },
  )
  expect(rollback.ok(), await rollback.text()).toBeTruthy()
  const rollbackBody = (await rollback.json()) as { changeset: { id: string; status: string } }
  await admin.post(`/api/v1/governance/changesets/${rollbackBody.changeset.id}/submit`, {
    summary: 'Rollback E2E listo para revisión.',
  })
  await approveAndPublish(reviewer, rollbackBody.changeset.id)
  const final = await reviewer.get(`/api/v1/governance/changesets/${rollbackBody.changeset.id}`)
  expect(final.ok()).toBeTruthy()
  const finalBody = (await final.json()) as { changeset: { status: string } }
  expect(finalBody.changeset.status).toBe('applied')

  const audit = await reviewer.get(`/api/v1/audit/events?entity_id=${dataset!.id}&limit=50`)
  expect(audit.ok()).toBeTruthy()
  const auditBody = (await audit.json()) as { total: number }
  expect(auditBody.total).toBeGreaterThan(0)

  await reviewer.dispose()
  await admin.dispose()
})
