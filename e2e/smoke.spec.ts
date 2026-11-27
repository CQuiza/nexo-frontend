import { expect, test } from '@playwright/test'

test('la portada navega al catálogo', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Datos públicos')
  await page.getByRole('link', { name: 'Catálogo', exact: true }).first().click()
  await expect(page).toHaveURL(/\/catalogo$/)
  await expect(page.getByRole('heading', { name: 'Datos publicados' })).toBeVisible()
})

test('una ruta desconocida muestra 404', async ({ page }) => {
  await page.goto('/ruta-inexistente')
  await expect(page.getByRole('heading', { name: 'Página no encontrada' })).toBeVisible()
})
