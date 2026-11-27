import { expect, test } from '@playwright/test'
import { loginUi, logoutUi, PASSWORD, VIEWER_EMAIL } from './helpers'

test('login, refresh de sesión y logout', async ({ page }) => {
  await loginUi(page, VIEWER_EMAIL, PASSWORD)

  await page.reload()
  await expect(page.getByRole('heading', { name: 'Datasets' })).toBeVisible()
  await expect(page.getByText(VIEWER_EMAIL).first()).toBeVisible()

  await logoutUi(page)
})

test('credenciales inválidas muestran error sin revelar detalles', async ({ page }) => {
  await page.goto('/login')
  await page.getByLabel('Correo').fill(VIEWER_EMAIL)
  await page.getByLabel('Contraseña').fill('PasswordIncorrecta123!')
  await page.getByRole('button', { name: 'Entrar' }).click()

  await expect(page.getByText('Credenciales inválidas.')).toBeVisible()
  await expect(page).toHaveURL(/\/login$/)
})
