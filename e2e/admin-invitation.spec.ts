import { expect, test } from '@playwright/test'
import { adminSession, PASSWORD, unique } from './helpers'

test('admin invita y el usuario acepta desde la SPA', async ({ page }) => {
  const admin = await adminSession()
  const email = `${unique('e2e-invitado')}@acme.example.org`
  const created = await admin.post('/api/v1/auth/invitations', {
    email,
    is_org_admin: false,
  })
  const body = (await created.json()) as { dev_token?: string | null }
  expect(created.ok(), await created.text()).toBeTruthy()
  expect(body.dev_token, 'RETURN_DEV_TOKENS debe estar activo para el E2E').toBeTruthy()

  await page.goto(`/invitaciones/${body.dev_token}`)
  await page.getByLabel('Nombre completo').fill('Invitado E2E')
  await page.getByLabel('Contraseña', { exact: true }).fill(PASSWORD)
  await page.getByLabel('Confirmar contraseña').fill(PASSWORD)
  await page.getByRole('button', { name: 'Aceptar invitación' }).click()
  await expect(page.getByText('Invitación aceptada. Ya puedes iniciar sesión.')).toBeVisible()

  await page.getByRole('link', { name: 'Iniciar sesión' }).click()
  await page.getByLabel('Correo').fill(email)
  await page.getByLabel('Contraseña').fill(PASSWORD)
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page.getByRole('heading', { name: 'Datasets' })).toBeVisible()

  await admin.dispose()
})
