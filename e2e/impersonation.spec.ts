import { expect, test } from '@playwright/test'
import { platformLogin } from './helpers'

test('impersonación de plataforma carga datos del tenant', async ({ page }) => {
  await platformLogin(page)

  await page.goto('/admin/tenants')
  await expect(page.getByRole('heading', { name: 'Tenants' })).toBeVisible()
  page.on('dialog', (dialog) => dialog.accept('Soporte E2E'))
  const acme = page.getByRole('button', { name: 'Impersonar' }).first()
  await expect(acme).toBeVisible()
  await acme.click()
  await expect(page).toHaveURL(/\/gestion\/catalogo/, { timeout: 60_000 })
  await expect(page.getByRole('heading', { name: 'Datasets' })).toBeVisible({ timeout: 60_000 })
  await expect(page.getByText('Falta el token de acceso.')).toHaveCount(0)

  await page.getByRole('link', { name: /Catastro/ }).first().click()
  await expect(page.getByRole('heading', { name: 'Catastro' })).toBeVisible({ timeout: 60_000 })
  await page.getByRole('link', { name: 'Registros' }).click()
  await expect(page.getByRole('heading', { name: 'Registros' })).toBeVisible()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Exportar CSV' }).click()
  expect((await download).suggestedFilename()).toContain('catastro')
})
